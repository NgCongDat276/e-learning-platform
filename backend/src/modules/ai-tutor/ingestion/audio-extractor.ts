import { spawn } from "child_process";
import fs from "fs";
import fsp from "fs/promises";
import os from "os";
import path from "path";
import { Readable } from "stream";
import { pipeline } from "stream/promises";
import type { ReadableStream as NodeWebReadableStream } from "stream/web";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import ffmpegStatic from "ffmpeg-static";
import { envConfig } from "../../../config/env.config";
import { r2Client } from "../../../config/r2.config";
import { uploadService } from "../../upload/upload.service";

export type AudioExtractionStage = "downloading_video" | "extracting_audio";

export interface ExtractedAudioPart {
  filePath: string;
  partIndex: number;
  offsetSeconds: number;
  sizeBytes: number;
}

export interface ExtractedAudioResult {
  parts: ExtractedAudioPart[];
  tempDir: string;
  cleanup: () => Promise<void>;
}

export interface ExtractAudioOptions {
  /** Độ dài tối đa mỗi đoạn audio (giây). Mặc định 480s = 8 phút. */
  segmentDurationSeconds?: number;
  /** Callback báo giai đoạn xử lý để đẩy tiến độ qua Socket.IO. */
  onStage?: (stage: AudioExtractionStage) => void;
}

const DEFAULT_SEGMENT_DURATION_SECONDS = 480;
const ALLOWED_VIDEO_EXTENSIONS = new Set([
  ".mp4",
  ".webm",
  ".mov",
  ".mkv",
  ".m4v",
  ".avi",
]);

/**
 * Xác định đường dẫn binary FFmpeg: ưu tiên ffmpeg-static, fallback về ffmpeg hệ thống (Docker).
 */
function resolveFfmpegBinary(): string {
  if (typeof ffmpegStatic === "string" && ffmpegStatic.trim()) {
    if (fs.existsSync(ffmpegStatic)) {
      return ffmpegStatic;
    }
  }
  return "ffmpeg";
}

/**
 * Lấy đuôi file video từ URL để FFmpeg nhận diện container tốt hơn.
 */
function inferVideoExtension(videoUrl: string): string {
  try {
    const pathname = new URL(videoUrl).pathname;
    const ext = path.extname(pathname).toLowerCase();
    if (ALLOWED_VIDEO_EXTENSIONS.has(ext)) {
      return ext;
    }
  } catch {
    // Bỏ qua nếu URL không chuẩn, dùng mặc định .mp4
  }
  return ".mp4";
}

/**
 * Tải video về file tạm trên đĩa theo dạng stream (không nạp toàn bộ video lớn vào RAM).
 */
async function downloadVideoToFile(
  videoUrl: string,
  destinationPath: string,
): Promise<void> {
  const r2Key = uploadService.extractKeyFromPublicUrl(videoUrl);

  if (r2Key && envConfig.R2.ACCOUNT_ID && envConfig.R2.ACCESS_KEY_ID) {
    const response = await r2Client.send(
      new GetObjectCommand({
        Bucket: envConfig.R2.BUCKET_NAME,
        Key: r2Key,
      }),
    );

    if (!response.Body) {
      throw new Error(`Không đọc được dữ liệu video từ Cloudflare R2 (${r2Key}).`);
    }

    const body = response.Body as unknown;
    if (body instanceof Readable) {
      await pipeline(body, fs.createWriteStream(destinationPath));
      return;
    }

    if (
      typeof body === "object" &&
      body !== null &&
      "transformToWebStream" in body &&
      typeof (body as { transformToWebStream: unknown }).transformToWebStream ===
        "function"
    ) {
      const webStream = (
        body as { transformToWebStream: () => NodeWebReadableStream }
      ).transformToWebStream();
      await pipeline(
        Readable.fromWeb(webStream),
        fs.createWriteStream(destinationPath),
      );
      return;
    }

    const bytes = await response.Body.transformToByteArray();
    await fsp.writeFile(destinationPath, Buffer.from(bytes));
    return;
  }

  // Fallback tải qua HTTP(S) nếu video nằm ngoài R2 bucket hiện tại
  const response = await fetch(videoUrl);
  if (!response.ok || !response.body) {
    throw new Error(
      `Không thể tải video bài giảng (HTTP ${response.status} ${response.statusText}).`,
    );
  }

  const nodeStream = Readable.fromWeb(
    response.body as unknown as NodeWebReadableStream,
  );
  await pipeline(nodeStream, fs.createWriteStream(destinationPath));
}

/**
 * Chạy FFmpeg để tách audio 16kHz mono MP3 32kbps và tự động cắt thành các đoạn nhỏ.
 */
function runFfmpegExtractAndSegment(
  ffmpegBin: string,
  inputVideoPath: string,
  outputPattern: string,
  segmentDurationSeconds: number,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const args = [
      "-y",
      "-i",
      inputVideoPath,
      "-vn",
      "-ac",
      "1",
      "-ar",
      "16000",
      "-b:a",
      "32k",
      "-f",
      "segment",
      "-segment_time",
      String(segmentDurationSeconds),
      "-reset_timestamps",
      "1",
      outputPattern,
    ];

    const child = spawn(ffmpegBin, args, {
      windowsHide: true,
      stdio: ["ignore", "ignore", "pipe"],
    });

    let stderrBuffer = "";

    child.stderr?.on("data", (chunk: Buffer) => {
      stderrBuffer += chunk.toString("utf-8");
      if (stderrBuffer.length > 4000) {
        stderrBuffer = stderrBuffer.slice(-4000);
      }
    });

    child.on("error", (err) => {
      reject(
        new Error(
          `Không thể khởi chạy FFmpeg (${ffmpegBin}): ${err.message}`,
        ),
      );
    });

    child.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      const lowerErr = stderrBuffer.toLowerCase();
      if (
        lowerErr.includes("does not contain any stream") ||
        lowerErr.includes("output file #0 does not contain any stream")
      ) {
        reject(
          new Error("Video bài giảng không có track âm thanh để trích xuất."),
        );
        return;
      }

      const tail = stderrBuffer.trim().slice(-500);
      reject(
        new Error(
          `FFmpeg tách audio thất bại (exit code ${code ?? "unknown"}): ${tail}`,
        ),
      );
    });
  });
}

/**
 * Tải video bài giảng, tách audio MP3 16kHz mono 32kbps và cắt thành các đoạn 8 phút.
 * Người gọi PHẢI luôn gọi `result.cleanup()` trong khối `finally` sau khi transcribe xong.
 */
export async function extractAudioFromVideoUrl(
  videoUrl: string,
  options?: ExtractAudioOptions,
): Promise<ExtractedAudioResult> {
  const segmentDurationSeconds = Math.max(
    60,
    options?.segmentDurationSeconds ?? DEFAULT_SEGMENT_DURATION_SECONDS,
  );

  const tempDir = await fsp.mkdtemp(path.join(os.tmpdir(), "lms-audio-"));

  const cleanup = async (): Promise<void> => {
    try {
      await fsp.rm(tempDir, { recursive: true, force: true });
    } catch (err) {
      console.warn(
        `[AudioExtractor] Failed to clean up temp dir ${tempDir}:`,
        err,
      );
    }
  };

  try {
    const ext = inferVideoExtension(videoUrl);
    const inputVideoPath = path.join(tempDir, `source${ext}`);

    // 1. Tải video stream về đĩa tạm
    options?.onStage?.("downloading_video");
    await downloadVideoToFile(videoUrl, inputVideoPath);

    // 2. Tách audio MP3 siêu nhẹ và cắt đoạn theo segmentDurationSeconds
    options?.onStage?.("extracting_audio");
    const ffmpegBin = resolveFfmpegBinary();
    const outputPattern = path.join(tempDir, "part_%03d.mp3");

    await runFfmpegExtractAndSegment(
      ffmpegBin,
      inputVideoPath,
      outputPattern,
      segmentDurationSeconds,
    );

    // Xóa ngay file video gốc để giải phóng dung lượng đĩa trước khi gọi AI
    await fsp.rm(inputVideoPath, { force: true }).catch(() => undefined);

    // 3. Thu thập danh sách các đoạn audio đã cắt theo thứ tự tăng dần
    const entries = await fsp.readdir(tempDir);
    const partEntries = entries
      .map((name) => {
        const match = /^part_(\d+)\.mp3$/i.exec(name);
        if (!match) return null;
        return {
          name,
          partIndex: Number(match[1]),
        };
      })
      .filter(
        (item): item is { name: string; partIndex: number } => item !== null,
      )
      .sort((a, b) => a.partIndex - b.partIndex);

    if (partEntries.length === 0) {
      throw new Error(
        "Không tạo được file audio từ video (video có thể không có âm thanh).",
      );
    }

    const parts: ExtractedAudioPart[] = [];
    for (let i = 0; i < partEntries.length; i++) {
      const entry = partEntries[i];
      const filePath = path.join(tempDir, entry.name);
      const stat = await fsp.stat(filePath);
      if (stat.size === 0) continue;

      parts.push({
        filePath,
        partIndex: entry.partIndex,
        offsetSeconds: i * segmentDurationSeconds,
        sizeBytes: stat.size,
      });
    }

    if (parts.length === 0) {
      throw new Error("Các đoạn audio tách ra đều rỗng.");
    }

    return {
      parts,
      tempDir,
      cleanup,
    };
  } catch (error) {
    await cleanup();
    throw error;
  }
}
