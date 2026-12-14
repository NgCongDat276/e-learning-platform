import React, { useEffect, useRef, useState, useCallback } from 'react';
import { App, Button, Empty, Input, Skeleton, Space, Typography, theme } from 'antd';
import { useTranslation } from 'react-i18next';
import {
  BanIcon,
  MessageSquareIcon,
  PlusIcon,
  SendIcon,
} from '../../../../components/icons';
import {
  deleteChatSessionApi,
  getCourseAiStatusApi,
  getCourseChatSessionsApi,
  getSessionMessagesApi,
  streamCourseAiChat,
} from '../../../../api/ai-tutor.api';
import type { AiChatMessage, AiTutorStatus } from '../../../../types/ai-tutor.types';
import { AiMessageBubble } from './AiMessageBubble';
import { SuggestedPrompts } from './SuggestedPrompts';

const { Text } = Typography;
const { TextArea } = Input;

interface CourseAiTutorPanelProps {
  courseId: string;
  onJumpToCitation?: (lessonId: string, startSeconds: number | null) => void;
  onStatusLoaded?: (isReady: boolean) => void;
}

export const CourseAiTutorPanel: React.FC<CourseAiTutorPanelProps> = ({
  courseId,
  onJumpToCitation,
  onStatusLoaded,
}) => {
  const { t, i18n } = useTranslation('learning');
  const { token } = theme.useToken();
  const { message: antdMessage } = App.useApp();

  const [loading, setLoading] = useState<boolean>(true);
  const [status, setStatus] = useState<AiTutorStatus | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [inputValue, setInputValue] = useState<string>('');
  const [streaming, setStreaming] = useState<boolean>(false);
  const [streamStatusText, setStreamStatusText] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamStatusText, scrollToBottom]);

  // Load AI status + latest course chat session on courseId change
  useEffect(() => {
    if (!courseId) return;
    let ignore = false;

    const loadCourseTutor = async () => {
      setLoading(true);
      try {
        const [statusRes, sessionsRes] = await Promise.all([
          getCourseAiStatusApi(courseId),
          getCourseChatSessionsApi(courseId),
        ]);

        if (ignore) return;

        if (statusRes.success && statusRes.data) {
          setStatus(statusRes.data);
          onStatusLoaded?.(statusRes.data.isReady);
        }

        const latestSession =
          sessionsRes.success && sessionsRes.data && sessionsRes.data.length > 0
            ? sessionsRes.data[0]
            : null;

        if (latestSession) {
          setSessionId(latestSession.id);
          const msgsRes = await getSessionMessagesApi(latestSession.id);
          if (!ignore && msgsRes.success && msgsRes.data) {
            setMessages(msgsRes.data);
          }
        } else {
          setSessionId(null);
          setMessages([]);
        }
      } catch {
        if (!ignore) {
          antdMessage.error(t('aiTutor.loadError'));
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    void loadCourseTutor();

    return () => {
      ignore = true;
      abortControllerRef.current?.abort();
    };
  }, [courseId, antdMessage, t, onStatusLoaded]);

  const handleStopStreaming = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setStreaming(false);
    setStreamStatusText(null);
  };

  const handleNewChat = async () => {
    handleStopStreaming();

    if (sessionId) {
      try {
        await deleteChatSessionApi(sessionId);
      } catch {
        antdMessage.error(t('aiTutor.deleteSessionError'));
        return;
      }
    }

    setSessionId(null);
    setMessages([]);
    antdMessage.success(t('aiTutor.newChatSuccess'));
  };

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? inputValue).trim();
    if (!text || streaming || !courseId) return;

    if (!overrideText) {
      setInputValue('');
    }

    const userMsgId = `local-user-${Date.now()}`;
    const assistantMsgId = `local-assistant-${Date.now()}`;
    const nowIso = new Date().toISOString();

    setMessages((prev) => [
      ...prev,
      {
        id: userMsgId,
        session_id: sessionId || '',
        role: 'user',
        content: text,
        created_at: nowIso,
      },
      {
        id: assistantMsgId,
        session_id: sessionId || '',
        role: 'assistant',
        content: '',
        citations: null,
        created_at: nowIso,
      },
    ]);

    setStreaming(true);
    setStreamStatusText(t('aiTutor.thinking'));

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const lang: 'vi' | 'en' = i18n.language?.toLowerCase().startsWith('en')
      ? 'en'
      : 'vi';

    try {
      await streamCourseAiChat({
        courseId,
        message: text,
        sessionId: sessionId ?? undefined,
        language: lang,
        signal: controller.signal,
        onSession: (newSessionId) => {
          setSessionId(newSessionId);
        },
        onStatus: (_step, msg) => {
          setStreamStatusText(msg);
        },
        onToken: (delta) => {
          setStreamStatusText(null);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId ? { ...m, content: m.content + delta } : m
            )
          );
        },
        onCitations: (citations) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantMsgId ? { ...m, citations } : m))
          );
        },
        onDone: ({ messageId }) => {
          if (messageId) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, id: messageId } : m
              )
            );
          }
        },
        onError: (errMsg) => {
          antdMessage.error(errMsg);
        },
      });
    } catch (error) {
      if (controller.signal.aborted) {
        return;
      }
      const msg =
        error instanceof Error && error.message ? error.message : t('aiTutor.loadError');
      antdMessage.error(msg);
      setMessages((prev) =>
        prev.filter((m) => !(m.id === assistantMsgId && !m.content))
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setStreaming(false);
      setStreamStatusText(null);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 16 }}>
        <Skeleton active paragraph={{ rows: 6 }} />
      </div>
    );
  }

  if (!status?.isReady) {
    return (
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <Text strong style={{ fontSize: 14 }}>
                {t('aiTutor.emptyKnowledgeTitle')}
              </Text>
              <Text type="secondary" style={{ fontSize: 12.5 }}>
                {t('aiTutor.emptyKnowledgeDesc')}
              </Text>
            </div>
          }
        />
      </div>
    );
  }

  const sourceParts: string[] = [];
  if (status.readyDocumentsCount > 0) {
    sourceParts.push(t('aiTutor.docsCount', { count: status.readyDocumentsCount }));
  }
  if (status.readyTranscriptsCount > 0) {
    sourceParts.push(
      t('aiTutor.transcriptsCount', { count: status.readyTranscriptsCount })
    );
  }
  if ((status.readyLessonTextsCount ?? 0) > 0) {
    sourceParts.push(
      t('aiTutor.notesCount', { count: status.readyLessonTextsCount ?? 0 })
    );
  }

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
        backgroundColor: token.colorBgLayout,
      }}
    >
      {/* Mini Header: Knowledge summary & New Chat */}
      <div
        style={{
          padding: '10px 14px',
          backgroundColor: 'var(--c-surface-alt)',
          borderBottom: `1px solid ${token.colorBorder}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <Text
          type="secondary"
          ellipsis
          style={{ fontSize: 12, flex: 1, minWidth: 0 }}
        >
          {t('aiTutor.sourcesSummary')}{' '}
          <Text strong style={{ fontSize: 12, color: token.colorText }}>
            {sourceParts.join(' · ')}
          </Text>
        </Text>

        <Button
          size="small"
          icon={<PlusIcon />}
          disabled={streaming || messages.length === 0}
          onClick={() => void handleNewChat()}
          style={{
            borderRadius: 4,
            fontSize: 12,
            fontWeight: 600,
            flexShrink: 0,
          }}
        >
          {t('aiTutor.newChat')}
        </Button>
      </div>

      {/* Messages List */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '14px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {messages.length === 0 ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              padding: '8px 4px',
            }}
          >
            <div
              style={{
                padding: '14px',
                borderRadius: 8,
                backgroundColor: token.colorBgContainer,
                border: `1px solid ${token.colorBorder}`,
                boxShadow: '1px 1px 0px 0px var(--c-shadow)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <Space size={6}>
                <MessageSquareIcon style={{ color: 'var(--c-success-text)' }} />
                <Text strong style={{ fontSize: 14 }}>
                  {t('aiTutor.welcomeTitle')}
                </Text>
              </Space>
              <Text type="secondary" style={{ fontSize: 12.5, lineHeight: 1.5 }}>
                {t('aiTutor.welcomeSubtitle')}
              </Text>
            </div>

            <SuggestedPrompts
              questions={status.suggestedQuestions}
              disabled={streaming}
              onSelect={(q) => void handleSend(q)}
            />
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isLastAssistant =
              streaming && idx === messages.length - 1 && msg.role === 'assistant';
            return (
              <AiMessageBubble
                key={msg.id}
                message={msg}
                isStreaming={isLastAssistant}
                statusText={isLastAssistant ? streamStatusText : null}
                onJumpToCitation={onJumpToCitation}
              />
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Composer */}
      <div
        style={{
          padding: '10px 12px',
          backgroundColor: token.colorBgContainer,
          borderTop: `1px solid ${token.colorBorder}`,
          display: 'flex',
          alignItems: 'flex-end',
          gap: 8,
        }}
      >
        <TextArea
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={t('aiTutor.inputPlaceholder')}
          autoSize={{ minRows: 1, maxRows: 4 }}
          maxLength={1000}
          disabled={streaming}
          onPressEnter={(e) => {
            if (!e.shiftKey) {
              e.preventDefault();
              void handleSend();
            }
          }}
          style={{
            borderRadius: 4,
            borderColor: token.colorText,
            backgroundColor: token.colorBgLayout,
            fontSize: 13,
          }}
        />

        {streaming ? (
          <Button
            danger
            icon={<BanIcon />}
            onClick={handleStopStreaming}
            style={{
              borderRadius: 4,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {t('aiTutor.stop')}
          </Button>
        ) : (
          <Button
            type="primary"
            icon={<SendIcon />}
            disabled={!inputValue.trim()}
            onClick={() => void handleSend()}
            style={{
              backgroundColor: token.colorPrimary,
              color: 'var(--c-ink-fixed)',
              border: `1px solid ${token.colorText}`,
              borderRadius: 4,
              fontWeight: 700,
              boxShadow: '2px 2px 0px 0px var(--c-shadow)',
              flexShrink: 0,
            }}
          >
            {t('aiTutor.send')}
          </Button>
        )}
      </div>
    </div>
  );
};
