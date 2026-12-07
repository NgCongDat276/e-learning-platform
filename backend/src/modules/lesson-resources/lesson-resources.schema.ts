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

export type CreateLessonResourceInput = z.infer<
  typeof createLessonResourceSchema
>;
export type UpdateLessonResourceInput = z.infer<
  typeof updateLessonResourceSchema
>;
