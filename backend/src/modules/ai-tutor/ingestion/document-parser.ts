import { extractText } from "unpdf";
import mammoth from "mammoth";
import { OfficeParser } from "officeparser";

export interface ParsedDocumentSection {
  text: string;
  pageNumber?: number;
}

/**
 * Chuẩn hóa văn bản trích xuất:
 * - Xóa ký tự null (\u0000) vì PostgreSQL từ chối chuỗi UTF-8 chứa null byte
 * - Chuẩn hóa xuống dòng & gom các dòng trống thừa
 */
export function cleanExtractedText(raw: string): string {
  return raw
    .replace(/\u0000/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function detectFormat(
  mimeType: string,
  fileName: string,
): "pdf" | "docx" | "pptx" | "text" | "unknown" {
  const mime = mimeType.trim().toLowerCase();
  const name = fileName.trim().toLowerCase();

  if (mime === "application/pdf" || name.endsWith(".pdf")) {
    return "pdf";
  }
  if (
    mime ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    name.endsWith(".docx")
  ) {
    return "docx";
  }
  if (
    mime ===
      "application/vnd.openxmlformats-officedocument.presentationml.presentation" ||
    name.endsWith(".pptx")
  ) {
    return "pptx";
  }
  if (
    mime === "text/plain" ||
    mime === "text/markdown" ||
    mime === "text/x-markdown" ||
    name.endsWith(".txt") ||
    name.endsWith(".md")
  ) {
    return "text";
  }

  return "unknown";
}

/**
 * Trích xuất nội dung văn bản từ Buffer file tài liệu (PDF giữ nguyên số trang).
 */
export async function parseDocumentBuffer(
  buffer: Buffer,
  mimeType: string,
  fileName: string,
): Promise<ParsedDocumentSection[]> {
  const format = detectFormat(mimeType, fileName);

  if (format === "pdf") {
    const result = await extractText(new Uint8Array(buffer), {
      mergePages: false,
    });

    const pages = Array.isArray(result.text) ? result.text : [result.text];
    const sections: ParsedDocumentSection[] = [];

    for (let i = 0; i < pages.length; i++) {
      const cleaned = cleanExtractedText(pages[i] || "");
      if (cleaned.length > 0) {
        sections.push({
          text: cleaned,
          pageNumber: i + 1,
        });
      }
    }

    if (sections.length === 0) {
      throw new Error(
        "PDF không chứa lớp văn bản (có thể là file ảnh scan). Vui lòng dùng PDF có thể chọn/bôi đen chữ.",
      );
    }

    return sections;
  }

  if (format === "docx") {
    const result = await mammoth.extractRawText({ buffer });
    const cleaned = cleanExtractedText(result.value || "");
    if (!cleaned) {
      throw new Error("File DOCX không có nội dung văn bản.");
    }
    return [{ text: cleaned }];
  }

  if (format === "pptx") {
    const ast = await OfficeParser.parseOffice(buffer);
    const converted = await ast.to("text");
    const cleaned = cleanExtractedText(converted?.value || "");
    if (!cleaned) {
      throw new Error("File PPTX không có nội dung văn bản.");
    }
    return [{ text: cleaned }];
  }

  if (format === "text") {
    const cleaned = cleanExtractedText(buffer.toString("utf-8"));
    if (!cleaned) {
      throw new Error("File văn bản trống.");
    }
    return [{ text: cleaned }];
  }

  throw new Error(
    `Định dạng tài liệu chưa được hỗ trợ để AI học (${mimeType || fileName}).`,
  );
}
