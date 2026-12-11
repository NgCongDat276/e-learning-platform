import type { ParsedDocumentSection } from "./document-parser";

export interface TextChunk {
  chunkIndex: number;
  content: string;
  pageNumber?: number;
  tokenCount: number;
}

export interface TextChunkerOptions {
  chunkSize?: number;
  chunkOverlap?: number;
  minChunkLength?: number;
}

const DEFAULT_CHUNK_SIZE = 750;
const DEFAULT_CHUNK_OVERLAP = 120;
const DEFAULT_MIN_CHUNK_LENGTH = 20;

const SEPARATORS = ["\n\n", "\n", ". ", "? ", "! ", " ", ""];

/**
 * Tách văn bản đệ quy theo thứ tự ưu tiên dấu phân cách (đoạn -> dòng -> câu -> từ)
 * để mỗi mảnh con không vượt quá chunkSize và hạn chế cắt ngang câu.
 */
function splitRecursively(
  text: string,
  chunkSize: number,
  separatorIndex = 0,
): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.length <= chunkSize) return [trimmed];

  if (separatorIndex >= SEPARATORS.length - 1) {
    // Fallback cuối: cắt cứng theo độ dài nếu 1 từ dài quá chunkSize (vd URL dài)
    const slices: string[] = [];
    for (let i = 0; i < trimmed.length; i += chunkSize) {
      slices.push(trimmed.slice(i, i + chunkSize));
    }
    return slices;
  }

  const sep = SEPARATORS[separatorIndex];
  if (!trimmed.includes(sep)) {
    return splitRecursively(trimmed, chunkSize, separatorIndex + 1);
  }

  const parts = trimmed.split(sep);
  const results: string[] = [];
  let buffer = "";

  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part) continue;

    // Giữ lại dấu câu khi tách theo ". ", "? ", "! "
    const restoredPart =
      sep === ". " || sep === "? " || sep === "! "
        ? `${part}${sep.trim()}`
        : part;

    const candidate = buffer ? `${buffer}${sep === "\n\n" || sep === "\n" ? sep : " "}${restoredPart}` : restoredPart;

    if (candidate.length <= chunkSize) {
      buffer = candidate;
    } else {
      if (buffer) {
        results.push(buffer);
      }
      if (restoredPart.length > chunkSize) {
        results.push(...splitRecursively(restoredPart, chunkSize, separatorIndex + 1));
        buffer = "";
      } else {
        buffer = restoredPart;
      }
    }
  }

  if (buffer) {
    results.push(buffer);
  }

  return results;
}

/**
 * Trích phần đuôi dài tối đa `overlapSize` ký tự của đoạn trước tại ranh giới từ
 * để nối làm ngữ cảnh gối đầu cho đoạn kế tiếp.
 */
function extractOverlapTail(text: string, overlapSize: number): string {
  if (overlapSize <= 0 || text.length <= overlapSize) {
    return overlapSize <= 0 ? "" : text;
  }

  const slice = text.slice(-overlapSize);
  const firstSpace = slice.indexOf(" ");
  if (firstSpace > 0 && firstSpace < slice.length - 1) {
    return slice.slice(firstSpace + 1).trim();
  }
  return slice.trim();
}

/**
 * Chia danh sách các section tài liệu (từng trang PDF hoặc toàn văn bản)
 * thành các chunks có gối đầu (overlap) và giữ nguyên metadata pageNumber.
 */
export function chunkDocumentSections(
  sections: ParsedDocumentSection[],
  options: TextChunkerOptions = {},
): TextChunk[] {
  const chunkSize = options.chunkSize ?? DEFAULT_CHUNK_SIZE;
  const chunkOverlap = Math.min(
    options.chunkOverlap ?? DEFAULT_CHUNK_OVERLAP,
    Math.floor(chunkSize / 2),
  );
  const minChunkLength = options.minChunkLength ?? DEFAULT_MIN_CHUNK_LENGTH;

  const chunks: TextChunk[] = [];
  let chunkIndex = 0;

  for (const section of sections) {
    const rawPieces = splitRecursively(section.text, chunkSize);
    if (rawPieces.length === 0) continue;

    let previousPiece = "";
    for (let i = 0; i < rawPieces.length; i++) {
      const piece = rawPieces[i];
      let content = piece;

      if (i > 0 && chunkOverlap > 0 && previousPiece) {
        const tail = extractOverlapTail(previousPiece, chunkOverlap);
        if (tail && !piece.startsWith(tail)) {
          const combined = `${tail}\n${piece}`;
          // Chỉ ghép overlap nếu không làm phình chunk quá mức
          content = combined.length <= chunkSize + chunkOverlap ? combined : piece;
        }
      }

      previousPiece = piece;

      // Bỏ qua mảnh rác quá ngắn (trừ khi cả section chỉ có 1 mảnh ngắn nhưng có nghĩa)
      if (content.length < minChunkLength && rawPieces.length > 1) {
        continue;
      }

      chunks.push({
        chunkIndex: chunkIndex++,
        content,
        ...(section.pageNumber !== undefined && {
          pageNumber: section.pageNumber,
        }),
        tokenCount: Math.ceil(content.length / 4),
      });
    }
  }

  return chunks;
}
