import { z } from "zod";

export const lessonIdParamSchema = z.object({
  lessonId: z.string().uuid("Invalid lesson ID format"),
});

export const resourceIdParamSchema = z.object({
  resourceId: z.string().uuid("Invalid resource ID format"),
});

export const createLessonResourceSchema = z.object({
  title: z
    .string({ error: "Resource title is required" })
    .trim()
    .min(1, "Resource title cannot be empty")
    .max(255, "Resource title cannot exceed 255 characters"),
  file_name: z
    .string({ error: "File name is required" })
    .trim()
    .min(1, "File name cannot be empty")
    .max(255, "File name cannot exceed 255 characters"),
  file_url: z
    .string({ error: "File URL is required" })
    .trim()
    .url("Invalid file URL"),
  r2_key: z
    .string({ error: "R2 object key is required" })
    .trim()
    .min(1, "R2 key cannot be empty")
    .max(500, "R2 key cannot exceed 500 characters"),
  mime_type: z
    .string({ error: "MIME type is required" })
    .trim()
    .min(1, "MIME type cannot be empty")
    .max(120, "MIME type cannot exceed 120 characters"),
  file_size: z.number().int().nonnegative().optional(),
  include_in_ai: z.boolean().default(true),
});

export const updateLessonResourceSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Resource title cannot be empty")
      .max(255, "Resource title cannot exceed 255 characters")
      .optional(),
    include_in_ai: z.boolean().optional(),
  })
  .refine(
    (data) => data.title !== undefined || data.include_in_ai !== undefined,
    {
      message: "At least one field (title or include_in_ai) must be provided",
    },
  );

export const transcriptSegmentSchema = z.object({
  start: z.number().min(0, "Start time must be >= 0"),
  end: z.number().min(0, "End time must be >= 0"),
  text: z.string().trim().min(1, "Segment text cannot be empty"),
});

export const saveLessonTranscriptSchema = z
  .object({
    source: z.enum(["uploaded_subtitle", "manual"]),
    subtitle_content: z.string().optional(),
    subtitle_format: z.enum(["srt", "vtt"]).optional(),
    raw_text: z.string().optional(),
    segments: z.array(transcriptSegmentSchema).optional(),
    language: z.string().trim().min(2).max(20).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.source === "uploaded_subtitle") {
      if (!data.subtitle_content || !data.subtitle_content.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["subtitle_content"],
          message: "Subtitle content (.srt or .vtt) is required",
        });
      }
      return;
    }

    const hasRawText = Boolean(data.raw_text && data.raw_text.trim());
    const hasSegments = Boolean(data.segments && data.segments.length > 0);
    if (!hasRawText && !hasSegments) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["raw_text"],
        message: "Either raw_text or segments must be provided for manual transcript",
      });
    }
  });

export type CreateLessonResourceInput = z.infer<
  typeof createLessonResourceSchema
>;
export type UpdateLessonResourceInput = z.infer<
  typeof updateLessonResourceSchema
>;
export type SaveLessonTranscriptInput = z.infer<
  typeof saveLessonTranscriptSchema
>;
