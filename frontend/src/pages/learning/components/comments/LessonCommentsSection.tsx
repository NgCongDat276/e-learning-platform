import React, { useState, useEffect, useCallback } from 'react';
import { App, Button,Skeleton, Space, Tag, Typography, theme } from 'antd';
import { ChevronDownIcon, MessageCircleIcon } from "../../../../components/icons";
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../../context/useAuth';
import { useSocket } from '../../../../context/useSocket';
import {
  getLessonCommentsApi,
  createLessonCommentApi,
  updateCommentApi,
  deleteCommentApi,
} from '../../../../api/comment.api';
import type { LessonCommentItem } from '../../../../types/comment.types';
import { CommentComposer } from './CommentComposer';
import { CommentItem } from './CommentItem';
import { EmptyState } from "../../../../components/EmptyState";

const { Title, Text } = Typography;

export interface LessonCommentsSectionProps {
  lessonId: string;
}

const PAGE_LIMIT = 15;

export const LessonCommentsSection: React.FC<LessonCommentsSectionProps> = ({
  lessonId,
}) => {
  const { t } = useTranslation('learning');
  const { token } = theme.useToken();
  const { message } = App.useApp();
  const { user } = useAuth();
  const { socket } = useSocket();

  const [comments, setComments] = useState<LessonCommentItem[]>([]);
  const [totalComments, setTotalComments] = useState<number>(0);
  const [courseLecturerId, setCourseLecturerId] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [postingRoot, setPostingRoot] = useState<boolean>(false);

  // 1. Fetch comments for current lesson
  const fetchComments = useCallback(
    async (targetPage: number, append: boolean = false) => {
      if (!lessonId) return;

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      try {
        const res = await getLessonCommentsApi(lessonId, targetPage, PAGE_LIMIT);
        if (res.success && res.data) {
          const { items, total_comments, course_lecturer_id } = res.data;
          setComments((prev) => (append ? [...prev, ...items] : items));
          setTotalComments(total_comments);
          setCourseLecturerId(course_lecturer_id);
          setPage(res.pagination?.page ?? targetPage);
          setTotalPages(res.pagination?.totalPages ?? 1);
        }
      } catch {
        message.error(t('comments.loadError'));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [lessonId, message, t]
  );

  // Reset & reload whenever lessonId changes
  useEffect(() => {
    let ignore = false;

    const run = async () => {
      await Promise.resolve();
      if (!ignore) {
        setComments([]);
        setTotalComments(0);
        setPage(1);
        setTotalPages(1);
        await fetchComments(1, false);
      }
    };
    void run();

    return () => {
      ignore = true;
    };
  }, [fetchComments]);

  const applyCreatedComment = useCallback((incoming: LessonCommentItem) => {
    let added = false;
    setComments((prev) => {
      if (incoming.parent_comment_id) {
        const parentExists = prev.some((r) => r.id === incoming.parent_comment_id);
        if (!parentExists) return prev;
        return prev.map((rootItem) => {
          if (rootItem.id !== incoming.parent_comment_id) return rootItem;
          const replies = rootItem.replies || [];
          if (replies.some((rep) => rep.id === incoming.id)) return rootItem;
          added = true;
          return { ...rootItem, replies: [...replies, incoming] };
        });
      }

      if (prev.some((rootItem) => rootItem.id === incoming.id)) {
        return prev;
      }
      added = true;
      return [incoming, ...prev];
    });
    if (added) {
      setTotalComments((count) => count + 1);
    }
  }, []);

  const applyUpdatedComment = useCallback((updated: LessonCommentItem) => {
    setComments((prev) =>
      prev.map((rootItem) => {
        if (rootItem.id === updated.id) {
          return {
            ...rootItem,
            content: updated.content,
            updated_at: updated.updated_at,
          };
        }
        if (rootItem.replies && rootItem.replies.length > 0) {
          return {
            ...rootItem,
            replies: rootItem.replies.map((reply) =>
              reply.id === updated.id
                ? {
                    ...reply,
                    content: updated.content,
                    updated_at: updated.updated_at,
                  }
                : reply
            ),
          };
        }
        return rootItem;
      })
    );
  }, []);

  const applyDeletedComment = useCallback((commentId: string) => {
    let removedCount = 0;
    setComments((prev) => {
      const targetRoot = prev.find((item) => item.id === commentId);
      if (targetRoot) {
        removedCount = 1 + (targetRoot.replies?.length || 0);
        return prev.filter((item) => item.id !== commentId);
      }

      return prev.map((rootItem) => {
        const replies = rootItem.replies || [];
        if (!replies.some((reply) => reply.id === commentId)) {
          return rootItem;
        }
        removedCount = 1;
        return {
          ...rootItem,
          replies: replies.filter((reply) => reply.id !== commentId),
        };
      });
    });
    if (removedCount > 0) {
      setTotalComments((count) => Math.max(0, count - removedCount));
    }
  }, []);

  // Join lesson room and listen for real-time comment events
  useEffect(() => {
    if (!socket || !lessonId) return;

    socket.emit('lesson:join', lessonId);

    const handleCreated = (incoming: LessonCommentItem) => {
      if (incoming.lesson_id !== lessonId) return;
      applyCreatedComment(incoming);
    };

    const handleUpdated = (updated: LessonCommentItem) => {
      if (updated.lesson_id !== lessonId) return;
      applyUpdatedComment(updated);
    };

    const handleDeleted = (payload: {
      deleted_id: string;
      lesson_id: string;
    }) => {
      if (payload.lesson_id !== lessonId) return;
      applyDeletedComment(payload.deleted_id);
    };

    socket.on('comment:created', handleCreated);
    socket.on('comment:updated', handleUpdated);
    socket.on('comment:deleted', handleDeleted);

    return () => {
      socket.off('comment:created', handleCreated);
      socket.off('comment:updated', handleUpdated);
      socket.off('comment:deleted', handleDeleted);
      socket.emit('lesson:leave', lessonId);
    };
  }, [
    socket,
    lessonId,
    applyCreatedComment,
    applyUpdatedComment,
    applyDeletedComment,
  ]);

  // 2. Post a new root comment
  const handleCreateRootComment = async (content: string): Promise<boolean> => {
    setPostingRoot(true);
    try {
      const res = await createLessonCommentApi(lessonId, { content });
      if (res.success && res.data) {
        applyCreatedComment(res.data);
        message.success(t('comments.posted'));
        return true;
      }
      return false;
    } catch {
      message.error(t('comments.postError'));
      return false;
    } finally {
      setPostingRoot(false);
    }
  };

  // 3. Post a reply to a root comment
  const handleCreateReply = async (
    parentCommentId: string,
    content: string
  ): Promise<boolean> => {
    try {
      const res = await createLessonCommentApi(lessonId, {
        content,
        parent_comment_id: parentCommentId,
      });

      if (res.success && res.data) {
        applyCreatedComment(res.data);
        message.success(t('comments.replyPosted'));
        return true;
      }
      return false;
    } catch {
      message.error(t('comments.replyError'));
      return false;
    }
  };

  // 4. Edit an existing comment (root or reply)
  const handleEditComment = async (
    commentId: string,
    content: string
  ): Promise<boolean> => {
    try {
      const res = await updateCommentApi(commentId, { content });
      if (res.success && res.data) {
        applyUpdatedComment(res.data);
        message.success(t('comments.updated'));
        return true;
      }
      return false;
    } catch {
      message.error(t('comments.updateError'));
      return false;
    }
  };

  // 5. Delete a comment (root or reply)
  const handleDeleteComment = async (commentId: string): Promise<void> => {
    try {
      const res = await deleteCommentApi(commentId);
      if (res.success) {
        applyDeletedComment(commentId);
        message.success(t('comments.deleted'));
      }
    } catch {
      message.error(t('comments.deleteError'));
    }
  };

  return (
    <div
      style={{
        backgroundColor: token.colorBgContainer, // #ffffff (Paper White)
        padding: '28px 32px',
        borderRadius: 8,
        border: `1px solid ${token.colorBorder}`,
        boxShadow: '1px 1px 0px 0px var(--c-shadow)',
        marginTop: 28,
      }}
    >
      {/* Section Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          paddingBottom: 16,
          marginBottom: 20,
          borderBottom: `1px solid ${token.colorBorder}`,
        }}
      >
        <Space size={10} align="center">
          <MessageCircleIcon
            style={{
              fontSize: 20,
              color: token.colorText,
            }}
          />
          <Title
            level={4}
            style={{
              margin: 0,
              fontSize: 18,
              letterSpacing: -0.3,
              color: token.colorText,
            }}
          >
            {t('comments.title')}
          </Title>
          <Tag
            style={{
              margin: 0,
              borderRadius: 9999,
              fontWeight: 700,
              fontSize: 12,
              padding: '1px 10px',
              backgroundColor: 'var(--c-surface-alt)',
              borderColor: token.colorBorder,
              color: token.colorText,
            }}
          >
            {totalComments}
          </Tag>
        </Space>

        <Text type="secondary" style={{ fontSize: 13 }}>
          {t('comments.subtitle')}
        </Text>
      </div>

      {/* Root Comment Composer */}
      <div
        style={{
          paddingBottom: 22,
          borderBottom: `1px solid ${token.colorBorder}`,
        }}
      >
        <CommentComposer
          userAvatar={user?.avatar_url}
          userName={user?.full_name}
          placeholder={t('comments.rootPlaceholder')}
          submitLabel={t('comments.postComment')}
          submitting={postingRoot}
          onSubmit={handleCreateRootComment}
        />
      </div>

      {/* Comments List */}
      {loading ? (
        <div style={{ paddingTop: 24 }}>
          <Skeleton avatar active paragraph={{ rows: 2 }} />
          <Skeleton avatar active paragraph={{ rows: 2 }} style={{ marginTop: 16 }} />
        </div>
      ) : comments.length === 0 ? (
        <div style={{ padding: '36px 16px 20px 16px' }}>
          <EmptyState icon={<MessageCircleIcon />}
            description={
              <Text type="secondary" style={{ fontSize: 14 }}>
                {t('comments.empty')}
              </Text>
            }
          />
        </div>
      ) : (
        <div>
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              currentUserId={user?.id}
              currentUserRole={user?.role}
              currentUserAvatar={user?.avatar_url}
              currentUserName={user?.full_name}
              courseLecturerId={courseLecturerId}
              onReplySubmit={handleCreateReply}
              onEditSubmit={handleEditComment}
              onDelete={handleDeleteComment}
            />
          ))}

          {/* Load More Pagination */}
          {page < totalPages && (
            <div style={{ textAlign: 'center', marginTop: 20 }}>
              <Button
                icon={<ChevronDownIcon />}
                loading={loadingMore}
                onClick={() => void fetchComments(page + 1, true)}
                style={{
                  borderRadius: 4,
                  fontWeight: 600,
                  borderColor: token.colorText,
                  color: token.colorText,
                  boxShadow: '1px 1px 0px 0px var(--c-shadow)',
                }}
              >
                {t('comments.loadMore')}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

