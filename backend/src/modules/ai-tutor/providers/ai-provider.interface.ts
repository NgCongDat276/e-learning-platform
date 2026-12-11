/**
 * Mục đích nhúng vector (Embedding Task Type):
 * - RETRIEVAL_DOCUMENT: dùng khi index tài liệu / transcript / nội dung bài học vào DB
 * - RETRIEVAL_QUERY: dùng khi nhúng câu hỏi của học viên để tìm kiếm
 */
export type EmbeddingTaskType = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";

/**
 * Một lượt tin nhắn trong lịch sử hội thoại truyền vào LLM
 */
export interface ChatMessageInput {
  role: "user" | "assistant";
  content: string;
}

/**
 * Tham số đầu vào cho phiên sinh câu trả lời dạng streaming
 */
export interface StreamChatOptions {
  systemPrompt: string;
  history: ChatMessageInput[];
  userMessage: string;
  signal?: AbortSignal;
}

/**
 * Kết quả tổng hợp sau khi kết thúc stream từ LLM
 */
export interface StreamChatResult {
  fullText: string;
  promptTokens?: number;
  completionTokens?: number;
}

/**
 * Interface chuẩn cho mọi AI Provider (Gemini, OpenAI, Ollama...)
 * giúp tách biệt hoàn toàn nghiệp vụ RAG khỏi SDK cụ thể.
 */
export interface AIProvider {
  /**
   * Chuyển danh sách đoạn văn bản thành danh sách vector đã chuẩn hóa L2
   */
  embedTexts(
    texts: string[],
    taskType: EmbeddingTaskType,
  ): Promise<number[][]>;

  /**
   * Viết lại câu hỏi nối tiếp (có đại từ như "nó", "cái trên") thành câu hỏi độc lập
   * dựa trên lịch sử hội thoại gần nhất trước khi đem đi tìm kiếm vector.
   */
  rewriteStandaloneQuestion(
    history: ChatMessageInput[],
    latestQuestion: string,
  ): Promise<string>;

  /**
   * Sinh câu trả lời theo luồng (streaming), gọi onToken cho mỗi mảnh văn bản mới
   */
  streamChat(
    options: StreamChatOptions,
    onToken: (delta: string) => void,
  ): Promise<StreamChatResult>;
}
