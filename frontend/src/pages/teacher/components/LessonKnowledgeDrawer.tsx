import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Drawer,
  Tabs,
  Upload,
  Button,
  Space,
  Typography,
  Tag,
  Switch,
  Popconfirm,
  Tooltip,
  Progress,
  Alert,
  Input,
  Empty,
  Skeleton,
  App,
  theme,
} from 'antd';
import { isAxiosError } from 'axios';
import { useTranslation } from 'react-i18next';
import {
  CircleCheckIcon,
  CircleXIcon,
  ClockIcon,
  CloudUploadIcon,
  ExternalLinkIcon,
  FileTextIcon,
  PencilIcon,
  RefreshCwIcon,
  SaveIcon,
  Trash2Icon,
  TriangleAlertIcon,
  UploadIcon,
  ZapIcon,
} from '../../../components/icons';
import { useSocket } from '../../../context/useSocket';
import { useIsMobile } from '../../../hooks/useIsMobile';
import { getPresignedUrlApi, uploadFileToR2Api } from '../../../api/upload.api';
import {
  getLessonResourcesApi,
  createLessonResourceApi,
  updateLessonResourceApi,
  reindexLessonResourceApi,
  deleteLessonResourceApi,
  getLessonTranscriptApi,
  autoTranscribeLessonApi,
  saveLessonTranscriptApi,
  deleteLessonTranscriptApi,
} from '../../../api/lesson-resource.api';
import type { Lesson } from '../../../types/lesson.types';
import type {
  IndexingStatusEvent,
  LessonResource,
  LessonTranscript,
  TranscriptStatusEvent,
  TranscriptStatusStep,
} from '../../../types/ai-tutor.types';

const { Text, Paragraph } = Typography;
const { TextArea } = Input;

interface LessonKnowledgeDrawerProps {
  open: boolean;
  onClose: () => void;
  lesson: Lesson | null;
}

const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.pptx', '.txt', '.md'];

function inferMimeType(file: File): string {
  if (file.type) return file.type;
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.docx')) {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  if (lower.endsWith('.pptx')) {
    return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  }
  if (lower.endsWith('.md')) return 'text/markdown';
  if (lower.endsWith('.txt')) return 'text/plain';
  return 'application/octet-stream';
}

function isAllowedMaterialFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatTimestamp(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return hrs > 0 ? `${String(hrs).padStart(2, '0')}:${mm}:${ss}` : `${mm}:${ss}`;
}

function getStepPercent(
  step: TranscriptStatusStep | null,
  completedParts?: number,
  totalParts?: number
): number {
  switch (step) {
    case 'downloading_video':
      return 15;
    case 'extracting_audio':
      return 35;
    case 'transcribing':
      if (totalParts && totalParts > 0 && completedParts !== undefined) {
        return Math.min(82, 40 + Math.round((completedParts / totalParts) * 42));
      }
      return 60;
    case 'indexing':
      return 90;
    case 'ready':
      return 100;
    default:
      return 10;
  }
}

function extractApiError(error: unknown, fallback: string): string {
  if (isAxiosError(error) && error.response?.data?.message) {
    return String(error.response.data.message);
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export const LessonKnowledgeDrawer: React.FC<LessonKnowledgeDrawerProps> = ({
  open,
  onClose,
  lesson,
}) => {
  const { t } = useTranslation('courseBuilder');
  const { token } = theme.useToken();
  const { message } = App.useApp();
  const { socket } = useSocket();
  const isMobile = useIsMobile();

  const [activeTab, setActiveTab] = useState<string>('materials');

  // Resources state
  const [resources, setResources] = useState<LessonResource[]>([]);
  const [loadingResources, setLoadingResources] = useState<boolean>(false);
  const [uploadingFiles, setUploadingFiles] = useState<
    Record<string, { name: string; percent: number }>
  >({});
  const [busyResourceIds, setBusyResourceIds] = useState<Record<string, boolean>>({});

  // Transcript state
  const [transcript, setTranscript] = useState<LessonTranscript | null>(null);
  const [loadingTranscript, setLoadingTranscript] = useState<boolean>(false);
  const [liveTranscriptEvent, setLiveTranscriptEvent] =
    useState<TranscriptStatusEvent | null>(null);
  const [triggeringAuto, setTriggeringAuto] = useState<boolean>(false);
  const [savingTranscript, setSavingTranscript] = useState<boolean>(false);
  const [editingTranscript, setEditingTranscript] = useState<boolean>(false);
  const [draftRawText, setDraftRawText] = useState<string>('');

  const isVideoLesson = lesson?.lesson_type === 'video';
  const lessonId = lesson?.id;

  const fetchResources = useCallback(async () => {
    if (!lessonId) return;
    setLoadingResources(true);
    try {
      const res = await getLessonResourcesApi(lessonId);
      if (res.success && res.data) {
        setResources(res.data);
      }
    } catch (error) {
      message.error(extractApiError(error, t('knowledgeDrawer.loadResourcesFailed')));
    } finally {
      setLoadingResources(false);
    }
  }, [lessonId, message, t]);

  const fetchTranscript = useCallback(async () => {
    if (!lessonId || !isVideoLesson) {
      setTranscript(null);
      return;
    }
    setLoadingTranscript(true);
    try {
      const res = await getLessonTranscriptApi(lessonId);
      if (res.success) {
        setTranscript(res.data ?? null);
      }
    } catch (error) {
      message.error(extractApiError(error, t('knowledgeDrawer.transcriptLoadFailed')));
    } finally {
      setLoadingTranscript(false);
    }
  }, [lessonId, isVideoLesson, message, t]);

  // Reset & load when drawer opens or lesson changes
  useEffect(() => {
    if (!open || !lessonId) return;
    let ignore = false;

    const init = async () => {
      await Promise.resolve();
      if (ignore) return;
      setActiveTab('materials');
      setEditingTranscript(false);
      setLiveTranscriptEvent(null);
      void fetchResources();
      if (isVideoLesson) {
        void fetchTranscript();
      } else {
        setTranscript(null);
      }
    };

    void init();
    return () => {
      ignore = true;
    };
  }, [open, lessonId, isVideoLesson, fetchResources, fetchTranscript]);

  // Realtime Socket.IO listeners
  useEffect(() => {
    if (!open || !socket || !lessonId) return;

    const handleIndexingStatus = (payload: IndexingStatusEvent) => {
      if (payload.lessonId !== lessonId) return;
      setResources((prev) =>
        prev.map((item) =>
          item.id === payload.resourceId
            ? {
                ...item,
                indexing_status: payload.status,
                chunk_count:
                  payload.chunkCount !== undefined ? payload.chunkCount : item.chunk_count,
                indexing_error:
                  payload.error !== undefined ? payload.error : item.indexing_error,
              }
            : item
        )
      );
    };

    const handleTranscriptStatus = (payload: TranscriptStatusEvent) => {
      if (payload.lessonId !== lessonId) return;
      setLiveTranscriptEvent(payload);
      setTranscript((prev) =>
        prev
          ? {
              ...prev,
              indexing_status: payload.status,
              chunk_count:
                payload.chunkCount !== undefined ? payload.chunkCount : prev.chunk_count,
              indexing_error:
                payload.error !== undefined ? payload.error : prev.indexing_error,
            }
          : prev
      );

      if (payload.status === 'ready' || payload.status === 'failed') {
        void fetchTranscript();
      }
    };

    socket.on('ai:indexing_status', handleIndexingStatus);
    socket.on('ai:transcript_status', handleTranscriptStatus);

    return () => {
      socket.off('ai:indexing_status', handleIndexingStatus);
      socket.off('ai:transcript_status', handleTranscriptStatus);
    };
  }, [open, socket, lessonId, fetchTranscript]);

  // Total ready chunks across resources + transcript
  const totalReadyChunks = useMemo(() => {
    const resourceChunks = resources.reduce(
      (sum, r) =>
        sum + (r.include_in_ai && r.indexing_status === 'ready' ? r.chunk_count || 0 : 0),
      0
    );
    const transcriptChunks =
      transcript?.indexing_status === 'ready' ? transcript.chunk_count || 0 : 0;
    return resourceChunks + transcriptChunks;
  }, [resources, transcript]);

  // Upload a single material file directly to Cloudflare R2 then register resource
  const handleUploadMaterial = async (file: File) => {
    if (!lessonId) return;

    if (!isAllowedMaterialFile(file)) {
      message.error(t('knowledgeDrawer.unsupportedFormat'));
      return;
    }

    const tempId = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setUploadingFiles((prev) => ({
      ...prev,
      [tempId]: { name: file.name, percent: 0 },
    }));

    try {
      const mimeType = inferMimeType(file);
      const presignedRes = await getPresignedUrlApi({
        fileName: file.name,
        contentType: mimeType,
        folder: 'lessons/documents',
        fileSize: file.size,
      });

      if (!presignedRes.success || !presignedRes.data) {
        throw new Error(t('lessonModal.presignedFailed'));
      }

      const { uploadUrl, fileUrl, key } = presignedRes.data;

      await uploadFileToR2Api(uploadUrl, file, (percent) => {
        setUploadingFiles((prev) =>
          prev[tempId] ? { ...prev, [tempId]: { name: file.name, percent } } : prev
        );
      });

      const baseTitle = file.name.replace(/\.[^/.]+$/, '').trim() || file.name;
      const createRes = await createLessonResourceApi(lessonId, {
        title: baseTitle,
        file_name: file.name,
        file_url: fileUrl,
        r2_key: key,
        mime_type: mimeType,
        file_size: file.size,
        include_in_ai: true,
      });

      if (createRes.success && createRes.data) {
        setResources((prev) => [...prev, createRes.data!]);
        message.success(t('knowledgeDrawer.uploadSuccess', { name: file.name }));
      }
    } catch (error) {
      message.error(
        extractApiError(error, t('knowledgeDrawer.uploadFailed', { name: file.name }))
      );
    } finally {
      setUploadingFiles((prev) => {
        const next = { ...prev };
        delete next[tempId];
        return next;
      });
    }
  };

  const handleToggleIncludeInAi = async (resource: LessonResource, checked: boolean) => {
    setBusyResourceIds((prev) => ({ ...prev, [resource.id]: true }));
    try {
      const res = await updateLessonResourceApi(resource.id, {
        include_in_ai: checked,
      });
      if (res.success && res.data) {
        setResources((prev) =>
          prev.map((item) => (item.id === resource.id ? res.data! : item))
        );
        message.success(
          checked ? t('knowledgeDrawer.aiToggleOn') : t('knowledgeDrawer.aiToggleOff')
        );
      }
    } catch (error) {
      message.error(extractApiError(error, t('knowledgeDrawer.updateResourceFailed')));
    } finally {
      setBusyResourceIds((prev) => ({ ...prev, [resource.id]: false }));
    }
  };

  const handleReindexResource = async (resourceId: string) => {
    setBusyResourceIds((prev) => ({ ...prev, [resourceId]: true }));
    try {
      const res = await reindexLessonResourceApi(resourceId);
      if (res.success && res.data) {
        setResources((prev) =>
          prev.map((item) => (item.id === resourceId ? res.data! : item))
        );
        message.success(t('knowledgeDrawer.reindexStarted'));
      }
    } catch (error) {
      message.error(extractApiError(error, t('knowledgeDrawer.reindexFailed')));
    } finally {
      setBusyResourceIds((prev) => ({ ...prev, [resourceId]: false }));
    }
  };

  const handleDeleteResource = async (resourceId: string) => {
    setBusyResourceIds((prev) => ({ ...prev, [resourceId]: true }));
    try {
      const res = await deleteLessonResourceApi(resourceId);
      if (res.success) {
        setResources((prev) => prev.filter((item) => item.id !== resourceId));
        message.success(t('knowledgeDrawer.deleteResourceSuccess'));
      }
    } catch (error) {
      message.error(extractApiError(error, t('knowledgeDrawer.deleteResourceFailed')));
    } finally {
      setBusyResourceIds((prev) => ({ ...prev, [resourceId]: false }));
    }
  };

  // Transcript handlers
  const handleAutoTranscribe = async () => {
    if (!lessonId) return;
    setTriggeringAuto(true);
    try {
      const res = await autoTranscribeLessonApi(lessonId);
      if (res.success && res.data) {
        setTranscript(res.data);
        setLiveTranscriptEvent({
          lessonId,
          status: 'processing',
          step: 'downloading_video',
        });
        setEditingTranscript(false);
        message.success(t('knowledgeDrawer.autoExtractStarted'));
      }
    } catch (error) {
      message.error(extractApiError(error, t('knowledgeDrawer.autoExtractFailed')));
    } finally {
      setTriggeringAuto(false);
    }
  };

  const handleUploadSubtitleFile = async (file: File) => {
    if (!lessonId) return;
    const lower = file.name.toLowerCase();
    const format: 'srt' | 'vtt' | null = lower.endsWith('.srt')
      ? 'srt'
      : lower.endsWith('.vtt')
        ? 'vtt'
        : null;

    if (!format) {
      message.error(t('knowledgeDrawer.invalidSubtitleFile'));
      return;
    }

    setSavingTranscript(true);
    try {
      const subtitleContent = await file.text();
      const res = await saveLessonTranscriptApi(lessonId, {
        source: 'uploaded_subtitle',
        subtitle_content: subtitleContent,
        subtitle_format: format,
      });
      if (res.success && res.data) {
        setTranscript(res.data);
        setEditingTranscript(false);
        message.success(t('knowledgeDrawer.transcriptSaved'));
      }
    } catch (error) {
      message.error(extractApiError(error, t('knowledgeDrawer.transcriptSaveFailed')));
    } finally {
      setSavingTranscript(false);
    }
  };

  const handleStartManualEdit = () => {
    setDraftRawText(transcript?.raw_text || '');
    setEditingTranscript(true);
  };

  const handleSaveManualTranscript = async () => {
    if (!lessonId) return;
    const trimmed = draftRawText.trim();
    if (!trimmed) {
      message.warning(t('knowledgeDrawer.rawTextRequired'));
      return;
    }

    setSavingTranscript(true);
    try {
      const res = await saveLessonTranscriptApi(lessonId, {
        source: 'manual',
        raw_text: trimmed,
      });
      if (res.success && res.data) {
        setTranscript(res.data);
        setEditingTranscript(false);
        message.success(t('knowledgeDrawer.transcriptSaved'));
      }
    } catch (error) {
      message.error(extractApiError(error, t('knowledgeDrawer.transcriptSaveFailed')));
    } finally {
      setSavingTranscript(false);
    }
  };

  const handleDeleteTranscript = async () => {
    if (!lessonId) return;
    setSavingTranscript(true);
    try {
      const res = await deleteLessonTranscriptApi(lessonId);
      if (res.success) {
        setTranscript(null);
        setLiveTranscriptEvent(null);
        setEditingTranscript(false);
        message.success(t('knowledgeDrawer.deleteTranscriptSuccess'));
      }
    } catch (error) {
      message.error(extractApiError(error, t('knowledgeDrawer.deleteTranscriptFailed')));
    } finally {
      setSavingTranscript(false);
    }
  };

  const renderResourceStatusTag = (resource: LessonResource) => {
    if (resource.include_in_ai === false) {
      return (
        <Tag style={{ borderRadius: 9999, margin: 0, fontSize: 12 }}>
          {t('knowledgeDrawer.status.readyDisabled')}
        </Tag>
      );
    }

    switch (resource.indexing_status) {
      case 'ready':
        return (
          <Tag
            icon={<CircleCheckIcon />}
            style={{
              borderRadius: 9999,
              margin: 0,
              fontSize: 12,
              backgroundColor: 'var(--c-success-bg)',
              color: 'var(--c-success-text)',
              borderColor: 'var(--c-success-border)',
            }}
          >
            {t('knowledgeDrawer.status.ready', { count: resource.chunk_count ?? 0 })}
          </Tag>
        );
      case 'processing':
        return (
          <Tag
            icon={<RefreshCwIcon spin />}
            style={{
              borderRadius: 9999,
              margin: 0,
              fontSize: 12,
              backgroundColor: 'var(--c-info-bg)',
              color: 'var(--c-info-text)',
              borderColor: 'var(--c-info-border)',
            }}
          >
            {t('knowledgeDrawer.status.processing')}
          </Tag>
        );
      case 'failed':
        return (
          <Tooltip title={resource.indexing_error || t('knowledgeDrawer.status.failed')}>
            <Tag
              icon={<CircleXIcon />}
              color="error"
              style={{ borderRadius: 9999, margin: 0, fontSize: 12, cursor: 'help' }}
            >
              {t('knowledgeDrawer.status.failed')}
            </Tag>
          </Tooltip>
        );
      default:
        return (
          <Tag
            icon={<ClockIcon />}
            style={{ borderRadius: 9999, margin: 0, fontSize: 12 }}
          >
            {t('knowledgeDrawer.status.pending')}
          </Tag>
        );
    }
  };

  const isTranscriptProcessing =
    transcript?.indexing_status === 'processing' ||
    liveTranscriptEvent?.status === 'processing';

  const currentTranscriptStep: TranscriptStatusStep | null =
    liveTranscriptEvent?.step ??
    (transcript?.indexing_status === 'processing'
      ? 'transcribing'
      : transcript?.indexing_status === 'ready'
        ? 'ready'
        : transcript?.indexing_status === 'failed'
          ? 'failed'
          : null);

  const uploadingList = Object.entries(uploadingFiles);

  // Tab 1: Materials content
  const materialsTabContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Multi-file R2 Dragger */}
      <Upload.Dragger
        multiple
        showUploadList={false}
        accept={ALLOWED_EXTENSIONS.join(',')}
        beforeUpload={(file) => {
          void handleUploadMaterial(file);
          return false;
        }}
        style={{
          backgroundColor: token.colorBgLayout,
          borderColor: token.colorText,
          borderRadius: 8,
          padding: '12px 16px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <CloudUploadIcon style={{ fontSize: 28, color: token.colorText }} />
          <Text strong style={{ fontSize: 14 }}>
            {t('knowledgeDrawer.uploadTitle')}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('knowledgeDrawer.uploadHint')}
          </Text>
        </div>
      </Upload.Dragger>

      {/* Active upload progress bars */}
      {uploadingList.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {uploadingList.map(([id, item]) => (
            <div
              key={id}
              style={{
                padding: '10px 12px',
                borderRadius: 6,
                border: `1px solid ${token.colorBorder}`,
                backgroundColor: token.colorBgContainer,
              }}
            >
              <Text style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
                {t('knowledgeDrawer.uploadingFile', {
                  name: item.name,
                  percent: item.percent,
                })}
              </Text>
              <Progress percent={item.percent} size="small" strokeColor={token.colorPrimary} />
            </div>
          ))}
        </div>
      )}

      {/* Resources list */}
      {loadingResources ? (
        <Skeleton active paragraph={{ rows: 4 }} />
      ) : resources.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            <Text type="secondary" style={{ fontSize: 13 }}>
              {t('knowledgeDrawer.emptyMaterials')}
            </Text>
          }
          style={{ padding: '24px 0' }}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {resources.map((resource) => {
            const isBusy = !!busyResourceIds[resource.id];
            const isProcessing = resource.indexing_status === 'processing';
            return (
              <div
                key={resource.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: 8,
                  border: `1px solid ${
                    resource.indexing_status === 'failed'
                      ? '#fecaca'
                      : token.colorBorder
                  }`,
                  backgroundColor: token.colorBgContainer,
                  boxShadow: '1px 1px 0px 0px #262626',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, minWidth: 0, flex: 1 }}>
                    <FileTextIcon
                      style={{ fontSize: 18, color: token.colorText, marginTop: 2 }}
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <Text strong style={{ fontSize: 14, display: 'block' }} ellipsis>
                        {resource.file_name}
                      </Text>
                      <Space size={8} wrap style={{ marginTop: 4 }}>
                        {resource.file_size ? (
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {formatFileSize(resource.file_size)}
                          </Text>
                        ) : null}
                        {renderResourceStatusTag(resource)}
                      </Space>
                    </div>
                  </div>

                  <Space size={8} wrap style={{ flexShrink: 0 }}>
                    <Space size={6}>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {t('knowledgeDrawer.aiActive')}
                      </Text>
                      <Switch
                        size="small"
                        checked={resource.include_in_ai !== false}
                        disabled={isBusy || isProcessing}
                        onChange={(checked) =>
                          void handleToggleIncludeInAi(resource, checked)
                        }
                      />
                    </Space>

                    {resource.include_in_ai !== false &&
                      (resource.indexing_status === 'failed' ||
                        resource.indexing_status === 'ready') && (
                        <Tooltip title={t('knowledgeDrawer.reindex')}>
                          <Button
                            size="small"
                            icon={<RefreshCwIcon />}
                            loading={isBusy}
                            onClick={() => void handleReindexResource(resource.id)}
                            style={{ borderRadius: 4 }}
                          />
                        </Tooltip>
                      )}

                    <Tooltip title={t('knowledgeDrawer.openFile')}>
                      <a
                        href={resource.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button
                          size="small"
                          icon={<ExternalLinkIcon />}
                          style={{ borderRadius: 4 }}
                        />
                      </a>
                    </Tooltip>

                    <Popconfirm
                      title={t('knowledgeDrawer.deleteResourceConfirm')}
                      description={t('knowledgeDrawer.deleteResourceDesc')}
                      okText={t('common:actions.delete')}
                      cancelText={t('common:actions.cancel')}
                      okButtonProps={{ danger: true }}
                      onConfirm={() => void handleDeleteResource(resource.id)}
                    >
                      <Button
                        size="small"
                        danger
                        loading={isBusy}
                        icon={<Trash2Icon />}
                        style={{ borderRadius: 4 }}
                      />
                    </Popconfirm>
                  </Space>
                </div>

                {resource.indexing_status === 'failed' && resource.indexing_error && (
                  <Alert
                    type="error"
                    showIcon
                    icon={<TriangleAlertIcon />}
                    message={resource.indexing_error}
                    style={{ borderRadius: 6, padding: '6px 10px', fontSize: 12 }}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // Tab 2: Video Transcript content
  const transcriptTabContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {!lesson?.content_url && (
        <Alert
          type="warning"
          showIcon
          icon={<TriangleAlertIcon />}
          message={t('knowledgeDrawer.noVideoTitle')}
          description={t('knowledgeDrawer.noVideoDesc')}
          style={{ borderRadius: 8 }}
        />
      )}

      {/* Action toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <Space size={8} wrap>
          <Button
            type="primary"
            icon={<ZapIcon />}
            loading={triggeringAuto || isTranscriptProcessing}
            disabled={!lesson?.content_url || savingTranscript}
            onClick={() => void handleAutoTranscribe()}
            style={{
              backgroundColor: token.colorPrimary,
              color: token.colorText,
              border: `1px solid ${token.colorText}`,
              borderRadius: 4,
              fontWeight: 700,
              boxShadow: '2px 2px 0px 0px #262626',
            }}
          >
            {t('knowledgeDrawer.autoExtract')}
          </Button>

          <Upload
            showUploadList={false}
            accept=".srt,.vtt,text/vtt,application/x-subrip"
            disabled={isTranscriptProcessing || savingTranscript}
            beforeUpload={(file) => {
              void handleUploadSubtitleFile(file);
              return false;
            }}
          >
            <Button
              icon={<UploadIcon />}
              disabled={isTranscriptProcessing || savingTranscript}
              style={{
                borderRadius: 4,
                fontWeight: 600,
                borderColor: token.colorText,
                boxShadow: '1px 1px 0px 0px #262626',
              }}
            >
              {t('knowledgeDrawer.uploadSubtitle')}
            </Button>
          </Upload>
        </Space>

        <Space size={8}>
          {!editingTranscript && (
            <Button
              icon={<PencilIcon />}
              disabled={isTranscriptProcessing}
              onClick={handleStartManualEdit}
              style={{ borderRadius: 4 }}
            >
              {transcript
                ? t('knowledgeDrawer.editRawText')
                : t('knowledgeDrawer.writeManual')}
            </Button>
          )}

          {transcript && !editingTranscript && (
            <Popconfirm
              title={t('knowledgeDrawer.deleteTranscriptConfirm')}
              description={t('knowledgeDrawer.deleteTranscriptDesc')}
              okText={t('common:actions.delete')}
              cancelText={t('common:actions.cancel')}
              okButtonProps={{ danger: true }}
              onConfirm={() => void handleDeleteTranscript()}
            >
              <Button
                danger
                icon={<Trash2Icon />}
                disabled={isTranscriptProcessing || savingTranscript}
                style={{ borderRadius: 4 }}
              />
            </Popconfirm>
          )}
        </Space>
      </div>

      {/* Live progress indicator */}
      {isTranscriptProcessing && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 8,
            backgroundColor: 'var(--c-info-bg)',
            border: '1px solid var(--c-info-border)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              marginBottom: 6,
            }}
          >
            <Space size={6}>
              <RefreshCwIcon spin style={{ color: 'var(--c-info-text)' }} />
              <Text strong style={{ fontSize: 13, color: 'var(--c-info-text)' }}>
                {currentTranscriptStep
                  ? t(`knowledgeDrawer.steps.${currentTranscriptStep}`)
                  : t('knowledgeDrawer.status.processing')}
              </Text>
            </Space>
            {liveTranscriptEvent?.totalParts ? (
              <Text strong style={{ fontSize: 12, color: 'var(--c-info-text)' }}>
                {t('knowledgeDrawer.partsProgress', {
                  completed: liveTranscriptEvent.completedParts ?? 0,
                  total: liveTranscriptEvent.totalParts,
                })}
              </Text>
            ) : null}
          </div>
          <Progress
            percent={getStepPercent(
              currentTranscriptStep,
              liveTranscriptEvent?.completedParts,
              liveTranscriptEvent?.totalParts
            )}
            status="active"
            size="small"
            showInfo={false}
          />
        </div>
      )}

      {/* Transcript failure error */}
      {transcript?.indexing_status === 'failed' && !isTranscriptProcessing && (
        <Alert
          type="error"
          showIcon
          icon={<TriangleAlertIcon />}
          message={t('knowledgeDrawer.steps.failed')}
          description={transcript.indexing_error}
          style={{ borderRadius: 8 }}
        />
      )}

      {/* Transcript body: Edit mode vs Read mode */}
      {loadingTranscript ? (
        <Skeleton active paragraph={{ rows: 6 }} />
      ) : editingTranscript ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <TextArea
            rows={12}
            value={draftRawText}
            onChange={(e) => setDraftRawText(e.target.value)}
            placeholder={t('knowledgeDrawer.rawTextPlaceholder')}
            style={{
              borderRadius: 6,
              borderColor: token.colorText,
              backgroundColor: token.colorBgLayout,
              fontSize: 13,
              lineHeight: 1.65,
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button
              onClick={() => setEditingTranscript(false)}
              disabled={savingTranscript}
              style={{ borderRadius: 4 }}
            >
              {t('knowledgeDrawer.cancelEdit')}
            </Button>
            <Button
              type="primary"
              icon={<SaveIcon />}
              loading={savingTranscript}
              onClick={() => void handleSaveManualTranscript()}
              style={{
                backgroundColor: token.colorPrimary,
                color: token.colorText,
                border: `1px solid ${token.colorText}`,
                borderRadius: 4,
                fontWeight: 700,
                boxShadow: '2px 2px 0px 0px #262626',
              }}
            >
              {t('knowledgeDrawer.saveAndReindex')}
            </Button>
          </div>
        </div>
      ) : !transcript ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            <Text type="secondary" style={{ fontSize: 13 }}>
              {t('knowledgeDrawer.emptyTranscript')}
            </Text>
          }
          style={{ padding: '24px 0' }}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Transcript metadata ribbon */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
              padding: '8px 12px',
              borderRadius: 6,
              backgroundColor: token.colorBgLayout,
              border: `1px solid ${token.colorBorder}`,
            }}
          >
            <Text style={{ fontSize: 12 }} type="secondary">
              {t('knowledgeDrawer.sourceLabel', {
                source: t(`knowledgeDrawer.sources.${transcript.source}`, {
                  defaultValue: transcript.source,
                }),
              })}
            </Text>
            {transcript.indexing_status === 'ready' && (
              <Tag
                icon={<CircleCheckIcon />}
                style={{
                  borderRadius: 9999,
                  margin: 0,
                  fontSize: 12,
                  backgroundColor: 'var(--c-success-bg)',
                  color: 'var(--c-success-text)',
                  borderColor: 'var(--c-success-border)',
                }}
              >
                {t('knowledgeDrawer.status.ready', { count: transcript.chunk_count })}
              </Tag>
            )}
          </div>

          {/* Segments with timestamps or fallback raw text */}
          {Array.isArray(transcript.segments) && transcript.segments.length > 0 ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                maxHeight: 420,
                overflowY: 'auto',
                paddingRight: 4,
              }}
            >
              {transcript.segments.map((seg, idx) => (
                <div
                  key={`${seg.start}-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: '8px 10px',
                    borderRadius: 6,
                    backgroundColor: token.colorBgLayout,
                    border: `1px solid ${token.colorBorder}`,
                  }}
                >
                  <Tag
                    style={{
                      margin: 0,
                      borderRadius: 4,
                      fontFamily: 'monospace',
                      fontSize: 12,
                      fontWeight: 600,
                      backgroundColor: 'var(--c-success-bg)',
                      color: 'var(--c-success-text)',
                      borderColor: 'var(--c-success-border)',
                      flexShrink: 0,
                    }}
                  >
                    {formatTimestamp(seg.start)} - {formatTimestamp(seg.end)}
                  </Tag>
                  <Text style={{ fontSize: 13, lineHeight: 1.55 }}>{seg.text}</Text>
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 8,
                backgroundColor: token.colorBgLayout,
                border: `1px solid ${token.colorBorder}`,
                maxHeight: 420,
                overflowY: 'auto',
              }}
            >
              <Paragraph
                style={{
                  margin: 0,
                  whiteSpace: 'pre-wrap',
                  fontSize: 13,
                  lineHeight: 1.65,
                }}
              >
                {transcript.raw_text}
              </Paragraph>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const tabItems = [
    {
      key: 'materials',
      label: (
        <Space size={6}>
          <FileTextIcon />
          <span>{t('knowledgeDrawer.tabMaterials', { count: resources.length })}</span>
        </Space>
      ),
      children: materialsTabContent,
    },
    ...(isVideoLesson
      ? [
          {
            key: 'transcript',
            label: (
              <Space size={6}>
                <ZapIcon />
                <span>{t('knowledgeDrawer.tabTranscript')}</span>
              </Space>
            ),
            children: transcriptTabContent,
          },
        ]
      : []),
  ];

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width={isMobile ? '100%' : 680}
      destroyOnClose
      title={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>
            {t('knowledgeDrawer.subtitle')}
          </Text>
          <Text strong style={{ fontSize: 16 }} ellipsis>
            {lesson?.title || ''}
          </Text>
        </div>
      }
      extra={
        totalReadyChunks > 0 ? (
          <Tag
            icon={<CircleCheckIcon />}
            style={{
              borderRadius: 9999,
              margin: 0,
              fontSize: 12,
              fontWeight: 600,
              backgroundColor: 'var(--c-success-bg)',
              color: 'var(--c-success-text)',
              borderColor: 'var(--c-success-border)',
            }}
          >
            {t('knowledgeDrawer.aiReadyChunks', { count: totalReadyChunks })}
          </Tag>
        ) : null
      }
    >
      <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} />
    </Drawer>
  );
};
