import type { ApiResponse } from './api';

export type IndexingStatus = 'pending' | 'processing' | 'ready' | 'failed';

export type KnowledgeSourceType =
  | 'document'
  | 'video_transcript'
  | 'lesson_text';

export type TranscriptSource =
  | 'auto_whisper'
  | 'auto_gemini'
  | 'uploaded_subtitle'
  | 'manual';

export type TranscriptStatusStep =
  | 'downloading_video'
  | 'extracting_audio'
  | 'transcribing'
  | 'indexing'
  | 'ready'
  | 'failed';

export type AiChatRole = 'user' | 'assistant';

// ==========================================
// LESSON RESOURCES (MATERIALS)
// ==========================================

export interface LessonResource {
  id: string;
  lesson_id: string;
  title: string;
  file_name: string;
  file_url: string;
  mime_type: string;
  file_size?: number | null;
  created_at: string;
  // Các trường chỉ trả về cho Giảng viên / Admin
  r2_key?: string;
  include_in_ai?: boolean;
  indexing_status?: IndexingStatus;
  indexing_error?: string | null;
  chunk_count?: number;
  indexed_at?: string | null;
  updated_at?: string;
}

export interface CreateLessonResourceRequest {
  title: string;
  file_name: string;
  file_url: string;
  r2_key: string;
  mime_type: string;
  file_size?: number;
  include_in_ai?: boolean;
}

export interface UpdateLessonResourceRequest {
  title?: string;
  include_in_ai?: boolean;
}

// ==========================================
// LESSON VIDEO TRANSCRIPT
// ==========================================

export interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
}

export interface LessonTranscript {
  id: string;
  lesson_id: string;
  source: TranscriptSource;
  language?: string | null;
  raw_text: string;
  segments?: TranscriptSegment[] | null;
  indexing_status: IndexingStatus;
  indexing_error?: string | null;
  chunk_count: number;
  indexed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface SaveLessonTranscriptRequest {
  source: 'uploaded_subtitle' | 'manual';
  subtitle_content?: string;
  subtitle_format?: 'srt' | 'vtt';
  raw_text?: string;
  segments?: TranscriptSegment[];
  language?: string;
}

// ==========================================
// REALTIME SOCKET.IO EVENTS
// ==========================================

export interface IndexingStatusEvent {
  lessonId: string;
  resourceId: string;
  status: IndexingStatus;
  chunkCount?: number;
  error?: string | null;
}

export interface TranscriptStatusEvent {
  lessonId: string;
  status: IndexingStatus;
  step: TranscriptStatusStep;
  chunkCount?: number;
  completedParts?: number;
  totalParts?: number;
  error?: string | null;
}

// ==========================================
// AI TUTOR CHAT (PHASE 5 & PHASE 6)
// ==========================================

export interface AiCitation {
  index: number;
  chunkId: string;
  lessonId: string;
  lessonTitle: string;
  sourceType: KnowledgeSourceType;
  sourceTitle: string;
  fileUrl?: string | null;
  pageNumber?: number | null;
  startSeconds?: number | null;
  endSeconds?: number | null;
  snippet?: string;
}

export interface AiTutorStatus {
  isReady: boolean;
  totalChunks: number;
  readyDocumentsCount: number;
  readyTranscriptsCount: number;
  readyLessonTextsCount?: number;
  suggestedQuestions: string[];
}

export interface AiChatSession {
  id: string;
  course_id: string;
  user_id: string;
  title?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AiChatMessage {
  id: string;
  session_id: string;
  role: AiChatRole;
  content: string;
  citations?: AiCitation[] | null;
  created_at: string;
}

// ==========================================
// API RESPONSE WRAPPERS
// ==========================================

export type LessonResourcesListResponse = ApiResponse<LessonResource[]>;
export type LessonResourceActionResponse = ApiResponse<LessonResource>;
export type LessonTranscriptResponse = ApiResponse<LessonTranscript | null>;
export type LessonTranscriptActionResponse = ApiResponse<LessonTranscript>;
export type AiTutorStatusResponse = ApiResponse<AiTutorStatus>;
export type AiChatSessionsResponse = ApiResponse<AiChatSession[]>;
export type AiChatMessagesResponse = ApiResponse<AiChatMessage[]>;
