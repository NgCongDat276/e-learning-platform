import type { TranscriptSegment } from "./subtitle-parser";
import { chunkDocumentSections } from "./text-chunker";

export interface TranscriptChunk {
  chunkIndex: number;
  content: string;
  startSeconds: number | null;
  endSeconds: number | null;
  tokenCount: number;
}

export interface TranscriptChunkerOptions {
  /** Độ dài cửa sổ thời gian tối đa mỗi chunk (giây). Mặc định 55s (khoảng 45-60s). */
  windowSeconds?: number;
  /** Giới hạn ký tự tối đa mỗi chunk để tránh chunk quá dài khi giảng viên nói nhanh. */
  maxChars?: number;
  /** Số segment cuối được giữ lại làm overlap sang chunk tiếp theo. */
  overlapSegments?: number;
  /** Bỏ qua chunk quá ngắn nếu có nhiều chunk. */
  minChunkLength?: number;
}

const DEFAULT_WINDOW_SECONDS = 55;
const DEFAULT_MAX_CHARS = 800;
const DEFAULT_OVERLAP_SEGMENTS = 2;
const DEFAULT_MIN_CHUNK_LENGTH = 20;

function estimateTokenCount(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

/**
 * Gom danh sách TranscriptSegment (có mốc thời gian) thành từng chunk theo cửa sổ 45-60 giây,
 * giữ overlap 1-2 segment cuối để không đứt ngữ cảnh và bảo toàn start_seconds / end_seconds.
 */
export function chunkTranscriptSegments(
  segments: TranscriptSegment[],
  options?: TranscriptChunkerOptions,
): TranscriptChunk[] {
  const windowSeconds = options?.windowSeconds ?? DEFAULT_WINDOW_SECONDS;
  const maxChars = options?.maxChars ?? DEFAULT_MAX_CHARS;
  const overlapSegments = Math.max(
    0,
    options?.overlapSegments ?? DEFAULT_OVERLAP_SEGMENTS,
  );
  const minChunkLength = options?.minChunkLength ?? DEFAULT_MIN_CHUNK_LENGTH;

  const cleaned = segments
    .map((seg) => ({
      start: Math.max(0, Number(seg.start) || 0),
      end: Math.max(0, Number(seg.end) || Number(seg.start) || 0),
      text: seg.text.replace(/\s+/g, " ").trim(),
    }))
    .filter((seg) => seg.text.length > 0)
    .map((seg) => ({
      ...seg,
      end: seg.end >= seg.start ? seg.end : seg.start,
    }))
    .sort((a, b) => a.start - b.start);

  if (cleaned.length === 0) return [];

  const chunks: TranscriptChunk[] = [];
  let i = 0;

  while (i < cleaned.length) {
    const windowStart = cleaned[i].start;
    const windowItems: TranscriptSegment[] = [cleaned[i]];
    let currentLength = cleaned[i].text.length;
    let j = i + 1;

    while (j < cleaned.length) {
      const nextSeg = cleaned[j];
      const nextDuration = nextSeg.end - windowStart;
      const nextLength = currentLength + 1 + nextSeg.text.length;

      if (nextDuration > windowSeconds || nextLength > maxChars) {
        break;
      }

      windowItems.push(nextSeg);
      currentLength = nextLength;
      j++;
    }

    const content = windowItems.map((item) => item.text).join(" ").trim();
    const firstSeg = windowItems[0];
    const lastSeg = windowItems[windowItems.length - 1];

    if (
      content.length >= minChunkLength ||
      (chunks.length === 0 && j >= cleaned.length && content.length > 0)
    ) {
      chunks.push({
        chunkIndex: chunks.length,
        content,
        startSeconds: Math.floor(firstSeg.start),
        endSeconds: Math.ceil(lastSeg.end),
        tokenCount: estimateTokenCount(content),
      });
    }

    if (j >= cleaned.length) {
      break;
    }

    // Luôn tiến ít nhất 1 phần tử để tránh vòng lặp vô hạn khi 1 segment dài vượt ngưỡng
    const nextStartIndex = j - overlapSegments;
    i = Math.max(i + 1, nextStartIndex);
  }

  return chunks;
}

/**
 * Entry point thống nhất cho IndexingService:
 * - Nếu có segments có timestamp -> chia chunk theo cửa sổ thời gian.
 * - Nếu chỉ có rawText nhập tay (không có timestamp) -> fallback sang Recursive Text Chunker.
 */
export function chunkTranscript(
  params: {
    segments?: TranscriptSegment[] | null;
    rawText?: string | null;
  },
  options?: TranscriptChunkerOptions,
): TranscriptChunk[] {
  if (Array.isArray(params.segments) && params.segments.length > 0) {
    const segmentChunks = chunkTranscriptSegments(params.segments, options);
    if (segmentChunks.length > 0) {
      return segmentChunks;
    }
  }

  const rawText = params.rawText?.trim();
  if (!rawText) return [];

  const textChunks = chunkDocumentSections([{ text: rawText }], {
    chunkSize: options?.maxChars ?? 750,
    minChunkLength: options?.minChunkLength,
  });

  return textChunks.map((chunk) => ({
    chunkIndex: chunk.chunkIndex,
    content: chunk.content,
    startSeconds: null,
    endSeconds: null,
    tokenCount: chunk.tokenCount,
  }));
}
