import {
  chat_role,
  enrollment_status,
  indexing_status,
  knowledge_source_type,
  Prisma,
  user_role,
} from "@prisma/client";
import prisma from "../../prisma";
import { ForbiddenError, NotFoundError } from "../../common/errors/app-error";
import { geminiProvider } from "./providers/gemini.provider";
import type { ChatMessageInput } from "./providers/ai-provider.interface";
import { hybridSearchService } from "./retrieval/hybrid-search.service";
import {
  buildCourseTutorSystemPrompt,
  detectQuestionLanguage,
  extractUsedCitations,
  getEmptyCourseKnowledgeMessage,
  getNoContextFallbackMessage,
  type AiCitation,
} from "./prompt/course-tutor.prompt";
import type { ChatMessageBody } from "./ai-tutor.schema";

export type ChatStreamStep = "rewriting" | "searching" | "generating";

export interface StreamCourseChatCallbacks {
  onSession: (sessionId: string) => void;
  onStatus: (step: ChatStreamStep, message: string) => void;
  onToken: (delta: string) => void;
  onCitations: (citations: AiCitation[]) => void;
  signal?: AbortSignal;
  preferredLanguage?: string;
}

export interface StreamCourseChatResult {
  sessionId: string;
  messageId: string | null;
  citations: AiCitation[];
}

const MAX_HISTORY_MESSAGES = 6;

const SUGGESTED_QUESTIONS_BY_LANG = {
  vi: [
    "Tóm tắt các nội dung trọng tâm của khóa học này",
    "Giải thích các khái niệm quan trọng nhất trong khóa học",
    "Cho ví dụ minh họa từ tài liệu hoặc video bài giảng",
  ],
  en: [
    "Summarize the core topics covered in this course",
    "Explain the most important concepts in this course",
    "Give practical examples from the course materials or videos",
  ],
} as const;

const STATUS_LABELS = {
  vi: {
    rewriting: "Đang phân tích ngữ cảnh câu hỏi...",
    searching: "Đang tìm kiếm trong tài liệu và video khóa học...",
    generating: "Đang tổng hợp câu trả lời...",
  },
  en: {
    rewriting: "Understanding question context...",
    searching: "Searching course materials and video transcripts...",
    generating: "Generating answer...",
  },
} as const;

export class AiTutorService {
  /**
   * Kiểm tra người dùng có quyền sử dụng AI Tutor trong khóa học hay không:
   * - Admin hoặc Giảng viên sở hữu khóa học
   * - Hoặc Học viên đã ghi danh trạng thái active (khi khóa học đã published)
   */
  private async verifyCourseAccess(
    courseId: string,
    userId: string,
    userRole: user_role,
  ) {
    const course = await prisma.courses.findUnique({
      where: { id: courseId },
      select: {
        id: true,
        title: true,
        status: true,
        lecturer_id: true,
      },
    });

    if (!course) {
      throw new NotFoundError("Course not found");
    }

    const isAdmin = userRole === user_role.admin;
    const isCourseLecturer = course.lecturer_id === userId;

    if (!isAdmin && !isCourseLecturer) {
      if (course.status !== "published") {
        throw new NotFoundError("Course not found");
      }

      const enrollment = await prisma.enrollments.findUnique({
        where: {
          user_id_course_id: {
            user_id: userId,
            course_id: courseId,
          },
        },
        select: { status: true },
      });

      if (!enrollment || enrollment.status !== enrollment_status.active) {
        throw new ForbiddenError(
          "You must enroll in this course to use AI Tutor",
        );
      }
    }

    return { course, isAdmin, isCourseLecturer };
  }

  /**
   * Chống gian lận Quiz cấp khóa học (Server-side Anti-Cheat):
   * Chặn học viên gọi AI Tutor nếu đang có lượt làm bài kiểm tra (in_progress) trong khóa học này.
   */
  private async assertNotTakingCourseQuiz(
    courseId: string,
    userId: string,
    isAdmin: boolean,
    isCourseLecturer: boolean,
  ): Promise<void> {
    if (isAdmin || isCourseLecturer) return;

    const activeAttempt = await prisma.quiz_attempts.findFirst({
      where: {
        user_id: userId,
        status: "in_progress",
        quizzes: {
          lessons: {
            chapters: {
              course_id: courseId,
            },
          },
        },
      },
      select: { id: true },
    });

    if (activeAttempt) {
      throw new ForbiddenError(
        "AI Tutor is disabled while you have an active quiz in progress",
      );
    }
  }

  /**
   * 1. Lấy trạng thái tri thức AI của khóa học (số tài liệu, transcript, chunks sẵn sàng)
   */
  async getCourseAiStatus(
    courseId: string,
    userId: string,
    userRole: user_role,
    preferredLanguage?: string,
  ) {
    await this.verifyCourseAccess(courseId, userId, userRole);

    const [
      totalChunks,
      readyDocumentsCount,
      readyTranscriptsCount,
      lessonTextGroups,
    ] = await Promise.all([
      prisma.lesson_knowledge_chunks.count({
        where: {
          lessons: {
            chapters: { course_id: courseId },
          },
        },
      }),
      prisma.lesson_resources.count({
        where: {
          include_in_ai: true,
          indexing_status: indexing_status.ready,
          lessons: {
            chapters: { course_id: courseId },
          },
        },
      }),
      prisma.lesson_transcripts.count({
        where: {
          indexing_status: indexing_status.ready,
          lessons: {
            chapters: { course_id: courseId },
          },
        },
      }),
      prisma.lesson_knowledge_chunks.groupBy({
        by: ["lesson_id"],
        where: {
          source_type: knowledge_source_type.lesson_text,
          lessons: {
            chapters: { course_id: courseId },
          },
        },
      }),
    ]);

    const lang = preferredLanguage?.toLowerCase().startsWith("en") ? "en" : "vi";

    return {
      isReady: totalChunks > 0,
      totalChunks,
      readyDocumentsCount,
      readyTranscriptsCount,
      readyLessonTextsCount: lessonTextGroups.length,
      suggestedQuestions: [...SUGGESTED_QUESTIONS_BY_LANG[lang]],
    };
  }

  /**
   * 2. Lấy danh sách phiên chat AI của học viên trong khóa học
   */
  async listCourseSessions(
    courseId: string,
    userId: string,
    userRole: user_role,
  ) {
    await this.verifyCourseAccess(courseId, userId, userRole);

    const sessions = await prisma.ai_chat_sessions.findMany({
      where: {
        course_id: courseId,
        user_id: userId,
      },
      orderBy: { updated_at: "desc" },
      take: 20,
    });

    return sessions;
  }

  /**
   * 3. Lấy lịch sử tin nhắn của một phiên chat (chỉ chủ sở hữu phiên mới xem được)
   */
  async getSessionMessages(
    sessionId: string,
    userId: string,
    userRole: user_role,
  ) {
    const session = await prisma.ai_chat_sessions.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        course_id: true,
        user_id: true,
      },
    });

    if (!session) {
      throw new NotFoundError("Chat session not found");
    }

    if (session.user_id !== userId) {
      throw new ForbiddenError(
        "You do not have permission to access this chat session",
      );
    }

    await this.verifyCourseAccess(session.course_id, userId, userRole);

    const messages = await prisma.ai_chat_messages.findMany({
      where: { session_id: sessionId },
      orderBy: { created_at: "asc" },
      select: {
        id: true,
        session_id: true,
        role: true,
        content: true,
        citations: true,
        created_at: true,
      },
    });

    return messages;
  }

  /**
   * 4. Xóa một phiên chat (dùng khi bấm New Chat / xóa lịch sử)
   */
  async deleteSession(sessionId: string, userId: string) {
    const session = await prisma.ai_chat_sessions.findUnique({
      where: { id: sessionId },
      select: { id: true, user_id: true },
    });

    if (!session) {
      throw new NotFoundError("Chat session not found");
    }

    if (session.user_id !== userId) {
      throw new ForbiddenError(
        "You do not have permission to delete this chat session",
      );
    }

    await prisma.ai_chat_sessions.delete({
      where: { id: sessionId },
    });

    return { success: true };
  }

  /**
   * 5. Luồng RAG hỏi đáp & streaming theo khóa học
   */
  async streamCourseChat(
    courseId: string,
    userId: string,
    userRole: user_role,
    input: ChatMessageBody,
    callbacks: StreamCourseChatCallbacks,
  ): Promise<StreamCourseChatResult> {
    const { course, isAdmin, isCourseLecturer } = await this.verifyCourseAccess(
      courseId,
      userId,
      userRole,
    );

    await this.assertNotTakingCourseQuiz(
      courseId,
      userId,
      isAdmin,
      isCourseLecturer,
    );

    const preferredLang = input.language || callbacks.preferredLanguage;
    const detectedLang = detectQuestionLanguage(input.message, preferredLang);
    const statusText = STATUS_LABELS[detectedLang];

    // 1. Lấy phiên chat hiện có hoặc tạo phiên mới cho (courseId, userId)
    let sessionId = input.sessionId;
    if (sessionId) {
      const existingSession = await prisma.ai_chat_sessions.findUnique({
        where: { id: sessionId },
        select: { id: true, course_id: true, user_id: true },
      });

      if (
        !existingSession ||
        existingSession.user_id !== userId ||
        existingSession.course_id !== courseId
      ) {
        throw new NotFoundError("Chat session not found in this course");
      }
    } else {
      const created = await prisma.ai_chat_sessions.create({
        data: {
          course_id: courseId,
          user_id: userId,
          title: input.message.slice(0, 80),
        },
        select: { id: true },
      });
      sessionId = created.id;
    }

    callbacks.onSession(sessionId);

    // 2. Lấy 6 tin nhắn gần nhất trước khi lưu câu hỏi mới
    const recentMessages = await prisma.ai_chat_messages.findMany({
      where: { session_id: sessionId },
      orderBy: { created_at: "desc" },
      take: MAX_HISTORY_MESSAGES,
      select: { role: true, content: true },
    });

    const history: ChatMessageInput[] = recentMessages
      .reverse()
      .map((m) => ({
        role: m.role === chat_role.assistant ? "assistant" : "user",
        content: m.content,
      }));

    // 3. Lưu câu hỏi của học viên
    await prisma.ai_chat_messages.create({
      data: {
        session_id: sessionId,
        role: chat_role.user,
        content: input.message,
      },
    });

    // 4. Kiểm tra khóa học đã có tri thức nào chưa
    const totalChunks = await prisma.lesson_knowledge_chunks.count({
      where: {
        lessons: {
          chapters: { course_id: courseId },
        },
      },
    });

    if (totalChunks === 0) {
      const fallbackText = getEmptyCourseKnowledgeMessage(
        input.message,
        preferredLang,
      );
      callbacks.onToken(fallbackText);
      callbacks.onCitations([]);

      const assistantMsg = await prisma.ai_chat_messages.create({
        data: {
          session_id: sessionId,
          role: chat_role.assistant,
          content: fallbackText,
          citations: [],
        },
        select: { id: true },
      });

      await prisma.ai_chat_sessions.update({
        where: { id: sessionId },
        data: { updated_at: new Date() },
      });

      return { sessionId, messageId: assistantMsg.id, citations: [] };
    }

    // 5. Query Rewriting cho hội thoại nhiều lượt (khi đã có lịch sử)
    let standaloneQuery = input.message;
    if (history.length > 0) {
      callbacks.onStatus("rewriting", statusText.rewriting);
      try {
        const rewritten = await geminiProvider.rewriteStandaloneQuestion(
          history,
          input.message,
        );
        if (rewritten && rewritten.trim().length > 0) {
          standaloneQuery = rewritten.trim();
        }
      } catch (err) {
        console.warn(
          "[AiTutorService] Query rewrite failed, falling back to raw message:",
          err,
        );
      }
    }

    if (callbacks.signal?.aborted) {
      return { sessionId, messageId: null, citations: [] };
    }

    // 6. Embed câu hỏi + Hybrid Search trong phạm vi khóa học
    callbacks.onStatus("searching", statusText.searching);

    const [queryVector] = await geminiProvider.embedTexts(
      [standaloneQuery],
      "RETRIEVAL_QUERY",
    );

    const chunks = await hybridSearchService.searchCourseChunks(
      courseId,
      queryVector,
      standaloneQuery,
      { limit: 6 },
    );

    if (callbacks.signal?.aborted) {
      return { sessionId, messageId: null, citations: [] };
    }

    // 7. Nếu không có đoạn tài liệu nào đạt ngưỡng liên quan -> từ chối lịch sự
    if (chunks.length === 0) {
      const fallbackText = getNoContextFallbackMessage(
        input.message,
        preferredLang,
      );
      callbacks.onToken(fallbackText);
      callbacks.onCitations([]);

      const assistantMsg = await prisma.ai_chat_messages.create({
        data: {
          session_id: sessionId,
          role: chat_role.assistant,
          content: fallbackText,
          citations: [],
        },
        select: { id: true },
      });

      await prisma.ai_chat_sessions.update({
        where: { id: sessionId },
        data: { updated_at: new Date() },
      });

      return { sessionId, messageId: assistantMsg.id, citations: [] };
    }

    // 8. Stream câu trả lời từ Gemini 2.5 Flash
    callbacks.onStatus("generating", statusText.generating);

    const systemPrompt = buildCourseTutorSystemPrompt(course.title, chunks);
    const streamResult = await geminiProvider.streamChat(
      {
        systemPrompt,
        history,
        userMessage: input.message,
        signal: callbacks.signal,
      },
      callbacks.onToken,
    );

    const finalText = streamResult.fullText.trim();
    if (!finalText) {
      return { sessionId, messageId: null, citations: [] };
    }

    // 9. Trích xuất citations thực sự được dùng & lưu DB
    const citations = extractUsedCitations(finalText, chunks);
    callbacks.onCitations(citations);

    const tokenUsage =
      streamResult.promptTokens !== undefined ||
      streamResult.completionTokens !== undefined
        ? {
            promptTokens: streamResult.promptTokens ?? null,
            completionTokens: streamResult.completionTokens ?? null,
          }
        : undefined;

    const assistantMsg = await prisma.ai_chat_messages.create({
      data: {
        session_id: sessionId,
        role: chat_role.assistant,
        content: finalText,
        citations: citations as unknown as Prisma.InputJsonValue,
        ...(tokenUsage && {
          token_usage: tokenUsage as unknown as Prisma.InputJsonValue,
        }),
      },
      select: { id: true },
    });

    await prisma.ai_chat_sessions.update({
      where: { id: sessionId },
      data: { updated_at: new Date() },
    });

    return {
      sessionId,
      messageId: assistantMsg.id,
      citations,
    };
  }
}

export const aiTutorService = new AiTutorService();
