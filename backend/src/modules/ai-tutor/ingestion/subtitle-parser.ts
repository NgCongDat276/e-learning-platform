export interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
}

export type SubtitleFormat = "srt" | "vtt";

export interface ParsedSubtitleResult {
  segments: TranscriptSegment[];
  rawText: string;
  format: SubtitleFormat;
}

const TIMESTAMP_PATTERN =
  /^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?$/;

/**
 * Chuyển chuỗi mốc thời gian phụ đề (HH:MM:SS,mmm | HH:MM:SS.mmm | MM:SS.mmm)
 * thành số giây (làm tròn 3 chữ số thập phân).
 */
export function parseSubtitleTimestamp(raw: string): number | null {
  const cleaned = raw.trim();
  const match = TIMESTAMP_PATTERN.exec(cleaned);
  if (!match) return null;

  const hours = match[1] ? Number(match[1]) : 0;
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const millisRaw = match[4] ?? "0";
  const millis = Number(millisRaw.padEnd(3, "0"));

  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    Number.isNaN(seconds) ||
    Number.isNaN(millis)
  ) {
    return null;
  }

  const totalSeconds = hours * 3600 + minutes * 60 + seconds + millis / 1000;
  return Math.round(totalSeconds * 1000) / 1000;
}

/**
 * Loại bỏ thẻ HTML/WebVTT (<c>, <i>, <b>, <v ...>, inline timestamp) và chuẩn hóa khoảng trắng.
 */
function cleanCueText(lines: string[]): string {
  const joined = lines
    .map((line) => line.trim())
    .filter(Boolean)
    .join(" ");

  return joined
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Tự động nhận diện định dạng phụ đề nếu không truyền format tường minh.
 */
function detectSubtitleFormat(normalizedContent: string): SubtitleFormat {
  return /^WEBVTT(?:\s|$)/i.test(normalizedContent.trimStart()) ? "vtt" : "srt";
}

/**
 * Parse nội dung file phụ đề .srt hoặc .vtt thành danh sách TranscriptSegment có mốc thời gian
 * và chuỗi rawText đầy đủ để lưu vào lesson_transcripts.
 */
export function parseSubtitleContent(
  content: string,
  format?: SubtitleFormat,
): ParsedSubtitleResult {
  const normalized = content
    .replace(/^\uFEFF/, "")
    .replace(/\u0000/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .trim();

  const resolvedFormat = format ?? detectSubtitleFormat(normalized);

  if (!normalized) {
    return {
      segments: [],
      rawText: "",
      format: resolvedFormat,
    };
  }

  const blocks = normalized.split(/\n\s*\n+/);
  const segments: TranscriptSegment[] = [];

  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    if (lines.length === 0) continue;

    // Bỏ qua các block metadata của WebVTT (WEBVTT header, NOTE, STYLE, REGION)
    if (
      /^WEBVTT(?:\s|$)/i.test(lines[0]) ||
      /^NOTE(?:\s|$)/i.test(lines[0]) ||
      /^STYLE(?:\s|$)/i.test(lines[0]) ||
      /^REGION(?:\s|$)/i.test(lines[0])
    ) {
      continue;
    }

    const timingLineIndex = lines.findIndex((line) => line.includes("-->"));
    if (timingLineIndex === -1) continue;

    const timingLine = lines[timingLineIndex];
    const [rawStart, rawEndWithSettings] = timingLine.split("-->");
    if (!rawStart || !rawEndWithSettings) continue;

    // Cắt bỏ cue settings của WebVTT đứng sau end timestamp (vd: "00:05.000 align:start")
    const rawEnd = rawEndWithSettings.trim().split(/\s+/)[0];

    const start = parseSubtitleTimestamp(rawStart);
    const end = parseSubtitleTimestamp(rawEnd);
    if (start === null || end === null) continue;

    const textLines = lines.slice(timingLineIndex + 1);
    const text = cleanCueText(textLines);
    if (!text) continue;

    segments.push({
      start,
      end: end >= start ? end : start,
      text,
    });
  }

  segments.sort((a, b) => a.start - b.start);

  return {
    segments,
    rawText: segments.map((seg) => seg.text).join("\n"),
    format: resolvedFormat,
  };
}
