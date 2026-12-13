import { z } from "zod";

export const courseIdParamSchema = z.object({
  courseId: z.string().uuid("Invalid course ID format"),
});

export const sessionIdParamSchema = z.object({
  sessionId: z.string().uuid("Invalid session ID format"),
});

export const chatMessageSchema = z.object({
  message: z
    .string({ error: "Message is required" })
    .trim()
    .min(1, "Message cannot be empty")
    .max(1000, "Message cannot exceed 1000 characters"),
  sessionId: z.string().uuid("Invalid session ID format").optional(),
  language: z.enum(["vi", "en"]).optional(),
});

export type ChatMessageBody = z.infer<typeof chatMessageSchema>;
