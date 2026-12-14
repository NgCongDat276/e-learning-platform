import axiosClient from './axios-client';
import type { ApiResponse } from '../types/api';
import type {
  AiChatMessagesResponse,
  AiChatSessionsResponse,
  AiCitation,
  AiTutorStatusResponse,
} from '../types/ai-tutor.types';

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') ||
  'http://localhost:5000';

export type AiChatStreamStep = 'rewriting' | 'searching' | 'generating';

export interface StreamCourseAiChatParams {
  courseId: string;
  message: string;
  sessionId?: string;
  language?: 'vi' | 'en';
  signal?: AbortSignal;
  onSession?: (sessionId: string) => void;
  onStatus?: (step: AiChatStreamStep, message: string) => void;
  onToken?: (delta: string) => void;
  onCitations?: (citations: AiCitation[]) => void;
  onDone?: (payload: { sessionId: string; messageId: string | null }) => void;
  onError?: (errorMessage: string) => void;
}

/**
 * 1. Kiểm tra trạng thái tri thức AI của khóa học
 */
export const getCourseAiStatusApi = async (
  courseId: string
): Promise<AiTutorStatusResponse> => {
  const response = (await axiosClient.get(
    `/ai-tutor/courses/${courseId}/status`
  )) as unknown as AiTutorStatusResponse;
  return response;
};

/**
 * 2. Lấy danh sách phiên chat AI của học viên trong khóa học
 */
export const getCourseChatSessionsApi = async (
  courseId: string
): Promise<AiChatSessionsResponse> => {
  const response = (await axiosClient.get(
    `/ai-tutor/courses/${courseId}/sessions`
  )) as unknown as AiChatSessionsResponse;
  return response;
};

/**
 * 3. Lấy lịch sử tin nhắn của một phiên chat
 */
export const getSessionMessagesApi = async (
  sessionId: string
): Promise<AiChatMessagesResponse> => {
  const response = (await axiosClient.get(
    `/ai-tutor/sessions/${sessionId}/messages`
  )) as unknown as AiChatMessagesResponse;
  return response;
};

/**
 * 4. Xóa một phiên chat (dùng khi bấm New Chat)
 */
export const deleteChatSessionApi = async (
  sessionId: string
): Promise<ApiResponse<null>> => {
  const response = (await axiosClient.delete(
    `/ai-tutor/sessions/${sessionId}`
  )) as unknown as ApiResponse<null>;
  return response;
};

interface ParsedSseEvent {
  event: string;
  data: string;
}

function parseSseFrame(rawFrame: string): ParsedSseEvent | null {
  const lines = rawFrame.split(/\r?\n/);
  let eventName = 'message';
  const dataLines: string[] = [];

  for (const line of lines) {
    if (!line || line.startsWith(':')) continue;
    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart());
    }
  }

  if (dataLines.length === 0) return null;
  return { event: eventName, data: dataLines.join('\n') };
}

/**
 * 5. Hỏi đáp AI Tutor theo khóa học với SSE Streaming (fetch + ReadableStream)
 */
export const streamCourseAiChat = async (
  params: StreamCourseAiChatParams
): Promise<void> => {
  const {
    courseId,
    message,
    sessionId,
    language,
    signal,
    onSession,
    onStatus,
    onToken,
    onCitations,
    onDone,
    onError,
  } = params;

  const token = localStorage.getItem('accessToken');
  const response = await fetch(`${API_BASE_URL}/ai-tutor/courses/${courseId}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(language ? { 'Accept-Language': language } : {}),
    },
    body: JSON.stringify({
      message,
      ...(sessionId ? { sessionId } : {}),
      ...(language ? { language } : {}),
    }),
    signal,
  });

  if (!response.ok) {
    let errorMessage = `Request failed (${response.status})`;
    try {
      const errJson = (await response.json()) as { message?: string };
      if (errJson?.message) {
        errorMessage = errJson.message;
      }
    } catch {
      // Bỏ qua nếu response không phải JSON
    }
    throw new Error(errorMessage);
  }

  if (!response.body) {
    throw new Error('Streaming response body is not available');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  const dispatchFrame = (rawFrame: string) => {
    const parsed = parseSseFrame(rawFrame);
    if (!parsed) return;

    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(parsed.data) as Record<string, unknown>;
    } catch {
      return;
    }

    switch (parsed.event) {
      case 'session':
        if (typeof payload.sessionId === 'string') {
          onSession?.(payload.sessionId);
        }
        break;
      case 'status':
        if (typeof payload.step === 'string' && typeof payload.message === 'string') {
          onStatus?.(payload.step as AiChatStreamStep, payload.message);
        }
        break;
      case 'token':
        if (typeof payload.delta === 'string') {
          onToken?.(payload.delta);
        }
        break;
      case 'citations':
        if (Array.isArray(payload.citations)) {
          onCitations?.(payload.citations as AiCitation[]);
        }
        break;
      case 'done':
        onDone?.({
          sessionId: typeof payload.sessionId === 'string' ? payload.sessionId : '',
          messageId: typeof payload.messageId === 'string' ? payload.messageId : null,
        });
        break;
      case 'error':
        onError?.(
          typeof payload.message === 'string'
            ? payload.message
            : 'An error occurred during streaming'
        );
        break;
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() ?? '';

      for (const frame of frames) {
        if (frame.trim()) {
          dispatchFrame(frame);
        }
      }
    }

    if (buffer.trim()) {
      dispatchFrame(buffer);
    }
  } finally {
    reader.releaseLock();
  }
};
