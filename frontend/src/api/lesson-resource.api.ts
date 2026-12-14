import axiosClient from './axios-client';
import type { ApiResponse } from '../types/api';
import type {
  CreateLessonResourceRequest,
  UpdateLessonResourceRequest,
  SaveLessonTranscriptRequest,
  LessonResourcesListResponse,
  LessonResourceActionResponse,
  LessonTranscriptResponse,
  LessonTranscriptActionResponse,
} from '../types/ai-tutor.types';

// ==========================================
// LESSON RESOURCES (MATERIALS)
// ==========================================

/**
 * 1. Lấy danh sách tài liệu đính kèm của một bài học
 */
export const getLessonResourcesApi = async (
  lessonId: string
): Promise<LessonResourcesListResponse> => {
  const response = (await axiosClient.get(
    `/lesson-resources/lessons/${lessonId}`
  )) as unknown as LessonResourcesListResponse;
  return response;
};

/**
 * 2. Gắn tài liệu đã upload lên Cloudflare R2 vào bài học (Giảng viên / Admin)
 */
export const createLessonResourceApi = async (
  lessonId: string,
  data: CreateLessonResourceRequest
): Promise<LessonResourceActionResponse> => {
  const response = (await axiosClient.post(
    `/lesson-resources/lessons/${lessonId}`,
    data
  )) as unknown as LessonResourceActionResponse;
  return response;
};

/**
 * 3. Cập nhật tiêu đề hoặc bật/tắt include_in_ai của tài liệu (Giảng viên / Admin)
 */
export const updateLessonResourceApi = async (
  resourceId: string,
  data: UpdateLessonResourceRequest
): Promise<LessonResourceActionResponse> => {
  const response = (await axiosClient.patch(
    `/lesson-resources/${resourceId}`,
    data
  )) as unknown as LessonResourceActionResponse;
  return response;
};

/**
 * 4. Kích hoạt chạy lại indexing vector cho một tài liệu (Giảng viên / Admin)
 */
export const reindexLessonResourceApi = async (
  resourceId: string
): Promise<LessonResourceActionResponse> => {
  const response = (await axiosClient.post(
    `/lesson-resources/${resourceId}/reindex`
  )) as unknown as LessonResourceActionResponse;
  return response;
};

/**
 * 5. Xóa tài liệu khỏi bài học (xóa DB cascade chunks + xóa file R2)
 */
export const deleteLessonResourceApi = async (
  resourceId: string
): Promise<ApiResponse<null>> => {
  const response = (await axiosClient.delete(
    `/lesson-resources/${resourceId}`
  )) as unknown as ApiResponse<null>;
  return response;
};

// ==========================================
// LESSON VIDEO TRANSCRIPT
// ==========================================

/**
 * 6. Lấy transcript hiện tại của bài học (nếu có)
 */
export const getLessonTranscriptApi = async (
  lessonId: string
): Promise<LessonTranscriptResponse> => {
  const response = (await axiosClient.get(
    `/lesson-resources/lessons/${lessonId}/transcript`
  )) as unknown as LessonTranscriptResponse;
  return response;
};

/**
 * 7. Kích hoạt trích xuất transcript tự động từ video R2 bằng Gemini Audio
 */
export const autoTranscribeLessonApi = async (
  lessonId: string
): Promise<LessonTranscriptActionResponse> => {
  const response = (await axiosClient.post(
    `/lesson-resources/lessons/${lessonId}/transcript/auto`
  )) as unknown as LessonTranscriptActionResponse;
  return response;
};

/**
 * 8. Lưu transcript từ file phụ đề (.srt/.vtt) hoặc chỉnh sửa thủ công
 */
export const saveLessonTranscriptApi = async (
  lessonId: string,
  data: SaveLessonTranscriptRequest
): Promise<LessonTranscriptActionResponse> => {
  const response = (await axiosClient.put(
    `/lesson-resources/lessons/${lessonId}/transcript`,
    data
  )) as unknown as LessonTranscriptActionResponse;
  return response;
};

/**
 * 9. Xóa transcript và toàn bộ chunks video_transcript của bài học
 */
export const deleteLessonTranscriptApi = async (
  lessonId: string
): Promise<ApiResponse<null>> => {
  const response = (await axiosClient.delete(
    `/lesson-resources/lessons/${lessonId}/transcript`
  )) as unknown as ApiResponse<null>;
  return response;
};
