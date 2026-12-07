import { z } from "zod";

export const uploadFolderEnum = z.enum([
  "courses/thumbnails",
  "lessons/videos",
  "lessons/documents",
  "lessons/subtitles",
  "users/avatars",
]);

export type UploadFolder = z.infer<typeof uploadFolderEnum>;

const ALLOWED_DOCUMENT_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/markdown",
  "text/x-markdown",
  "text/vtt",
  "text/srt",
  "application/x-subrip",
]);

const ALLOWED_DOCUMENT_EXTENSIONS = new Set([
  ".pdf",
  ".docx",
  ".pptx",
  ".txt",
  ".md",
  ".srt",
  ".vtt",
]);

function hasAllowedDocumentExtension(fileName: string): boolean {
  const lower = fileName.trim().toLowerCase();
  return Array.from(ALLOWED_DOCUMENT_EXTENSIONS).some((ext) =>
    lower.endsWith(ext),
  );
}

export const getPresignedUrlSchema = z
  .object({
    fileName: z
      .string({
        error: "File name is required",
      })
      .trim()
      .min(1, "File name cannot be empty")
      .max(255, "File name cannot exceed 255 characters"),
    contentType: z
      .string({
        error: "Content type (MIME type) is required",
      })
      .trim()
      .min(1, "Content type cannot be empty"),
    folder: uploadFolderEnum.default("lessons/videos"),
    fileSize: z.number().positive("File size must be greater than 0").optional(),
  })
  .superRefine((data, ctx) => {
    const type = data.contentType.toLowerCase();
    const isMediaOrKnownDoc =
      type.startsWith("image/") ||
      type.startsWith("video/") ||
      ALLOWED_DOCUMENT_MIME_TYPES.has(type);

    const isGenericWithValidExt =
      (type === "application/octet-stream" || type === "binary/octet-stream") &&
      hasAllowedDocumentExtension(data.fileName);

    if (!isMediaOrKnownDoc && !isGenericWithValidExt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["contentType"],
        message:
          "Unsupported file format. Allowed: images, videos, PDF, DOCX, PPTX, TXT, MD, SRT, VTT.",
      });
    }
  });

export type GetPresignedUrlInput = z.infer<typeof getPresignedUrlSchema>;
