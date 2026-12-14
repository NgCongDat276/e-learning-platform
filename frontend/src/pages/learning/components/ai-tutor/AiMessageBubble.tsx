import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Tooltip, Typography, theme } from 'antd';
import { useTranslation } from 'react-i18next';
import {
  CirclePlayIcon,
  FileTextIcon,
  ZapIcon,
} from '../../../../components/icons';
import type { AiChatMessage, AiCitation } from '../../../../types/ai-tutor.types';

const { Text } = Typography;

interface AiMessageBubbleProps {
  message: AiChatMessage;
  isStreaming?: boolean;
  statusText?: string | null;
  onJumpToCitation?: (lessonId: string, startSeconds: number | null) => void;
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

export const AiMessageBubble: React.FC<AiMessageBubbleProps> = ({
  message,
  isStreaming = false,
  statusText,
  onJumpToCitation,
}) => {
  const { t } = useTranslation('learning');
  const { token } = theme.useToken();

  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <div
          style={{
            maxWidth: '88%',
            padding: '10px 14px',
            borderRadius: 8,
            backgroundColor: token.colorBgLayout,
            border: `1px solid ${token.colorText}`,
            color: token.colorText,
            fontSize: 13.5,
            lineHeight: 1.55,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            fontWeight: 500,
          }}
        >
          {message.content}
        </div>
      </div>
    );
  }

  const citations = Array.isArray(message.citations) ? message.citations : [];

  const renderCitationChip = (citation: AiCitation) => {
    if (citation.sourceType === 'video_transcript') {
      const timeText =
        citation.startSeconds !== null && citation.startSeconds !== undefined
          ? formatTimestamp(citation.startSeconds)
          : '00:00';

      return (
        <Tooltip
          key={`${citation.chunkId}-${citation.index}`}
          title={t('aiTutor.jumpToVideoTooltip', {
            lesson: citation.lessonTitle,
            time: timeText,
          })}
        >
          <button
            type="button"
            onClick={() =>
              onJumpToCitation?.(citation.lessonId, citation.startSeconds ?? 0)
            }
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '3px 9px',
              borderRadius: 9999,
              border: `1px solid ${token.colorText}`,
              backgroundColor: token.colorPrimary,
              color: 'var(--c-ink-fixed)',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '1px 1px 0px 0px var(--c-shadow)',
              maxWidth: '100%',
            }}
          >
            <CirclePlayIcon />
            <span
              style={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 160,
              }}
            >
              {citation.lessonTitle} · {timeText}
            </span>
            <span>[{citation.index}]</span>
          </button>
        </Tooltip>
      );
    }

    if (citation.sourceType === 'document' && citation.fileUrl) {
      const pageLabel =
        citation.pageNumber !== null && citation.pageNumber !== undefined
          ? ` · ${t('aiTutor.pageShort', { page: citation.pageNumber })}`
          : '';

      return (
        <Tooltip
          key={`${citation.chunkId}-${citation.index}`}
          title={t('aiTutor.openDocTooltip', { title: citation.sourceTitle })}
        >
          <a
            href={citation.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '3px 9px',
              borderRadius: 9999,
              border: `1px solid ${token.colorText}`,
              backgroundColor: token.colorBgLayout,
              color: token.colorText,
              fontSize: 12,
              fontWeight: 600,
              textDecoration: 'none',
              maxWidth: '100%',
            }}
          >
            <FileTextIcon />
            <span
              style={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 170,
              }}
            >
              {citation.sourceTitle}
              {pageLabel}
            </span>
            <span>[{citation.index}]</span>
          </a>
        </Tooltip>
      );
    }

    return (
      <Tooltip
        key={`${citation.chunkId}-${citation.index}`}
        title={t('aiTutor.jumpToLessonTooltip', { lesson: citation.lessonTitle })}
      >
        <button
          type="button"
          onClick={() => onJumpToCitation?.(citation.lessonId, null)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '3px 9px',
            borderRadius: 9999,
            border: `1px solid ${token.colorBorder}`,
            backgroundColor: token.colorBgLayout,
            color: token.colorText,
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
            maxWidth: '100%',
          }}
        >
          <FileTextIcon />
          <span
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              maxWidth: 160,
            }}
          >
            {citation.lessonTitle} · {t('aiTutor.lessonNotes')}
          </span>
          <span>[{citation.index}]</span>
        </button>
      </Tooltip>
    );
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
      <div
        style={{
          width: '100%',
          padding: '12px 14px',
          borderRadius: 8,
          backgroundColor: token.colorBgContainer,
          border: `1px solid ${token.colorText}`,
          boxShadow: '2px 2px 0px 0px var(--c-shadow)',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 12,
            fontWeight: 700,
            color: 'var(--c-success-text)',
          }}
        >
          <ZapIcon />
          <span>{t('aiTutor.assistantName')}</span>
        </div>

        {message.content ? (
          <div
            className="ai-tutor-markdown"
            style={{
              fontSize: 13.5,
              lineHeight: 1.6,
              color: token.colorText,
              wordBreak: 'break-word',
            }}
          >
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                p: ({ children }) => (
                  <p style={{ margin: '0 0 8px 0' }}>{children}</p>
                ),
                ul: ({ children }) => (
                  <ul style={{ margin: '0 0 8px 0', paddingLeft: 18 }}>{children}</ul>
                ),
                ol: ({ children }) => (
                  <ol style={{ margin: '0 0 8px 0', paddingLeft: 18 }}>{children}</ol>
                ),
                code: ({ children, className }) => {
                  const isBlock = Boolean(className);
                  return isBlock ? (
                    <code
                      style={{
                        display: 'block',
                        padding: '8px 10px',
                        borderRadius: 6,
                        backgroundColor: 'var(--c-surface-alt)',
                        border: `1px solid ${token.colorBorder}`,
                        fontSize: 12,
                        overflowX: 'auto',
                        margin: '6px 0',
                      }}
                    >
                      {children}
                    </code>
                  ) : (
                    <code
                      style={{
                        padding: '1px 5px',
                        borderRadius: 4,
                        backgroundColor: 'var(--c-surface-alt)',
                        fontSize: 12,
                      }}
                    >
                      {children}
                    </code>
                  );
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        ) : (
          <Text type="secondary" style={{ fontSize: 12.5, fontStyle: 'italic' }}>
            {statusText || t('aiTutor.thinking')}
          </Text>
        )}

        {isStreaming && message.content && statusText ? (
          <Text type="secondary" style={{ fontSize: 11.5 }}>
            {statusText}
          </Text>
        ) : null}

        {citations.length > 0 && (
          <div
            style={{
              paddingTop: 8,
              borderTop: `1px solid ${token.colorBorder}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <Text type="secondary" style={{ fontSize: 11.5, fontWeight: 600 }}>
              {t('aiTutor.sourcesLabel')}
            </Text>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {citations.map(renderCitationChip)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
