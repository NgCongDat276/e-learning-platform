import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Popover,
  Spin,
  Typography,
  theme,
} from 'antd';
import { BellIcon, BookIcon, CheckIcon, DollarSignIcon, MessageSquareIcon, ShieldCheckIcon, ShoppingCartIcon, UserPlusIcon, WalletIcon } from "./icons";
import {
  getNotificationsApi,
  markAllNotificationsReadApi,
  markNotificationReadApi,
} from '../api/notification.api';
import { useSocket } from '../context/useSocket';
import type {
  NotificationItem,
  NotificationsListData,
  NotificationType,
} from '../types/notification.types';
import i18n, { getNumberLocale } from '../i18n';
import { EmptyState } from "../components/EmptyState";

const { Text } = Typography;

const NOTIFICATIONS_QUERY_KEY = ['notifications'] as const;

function formatRelativeTime(isoDate: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000));
  if (diffSec < 60) return i18n.t('common:time.justNow');
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return i18n.t('common:time.minutesAgo', { count: diffMin });
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return i18n.t('common:time.hoursAgo', { count: diffHours });
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return i18n.t('common:time.daysAgo', { count: diffDays });
  return new Date(isoDate).toLocaleDateString(getNumberLocale());
}

function getNotificationIcon(type: NotificationType): React.ReactNode {
  switch (type) {
    case 'order_paid':
      return <ShoppingCartIcon style={{ color: 'var(--c-success-text)' }} />;
    case 'course_sale':
      return <DollarSignIcon style={{ color: 'var(--c-success-text)' }} />;
    case 'course_enrolled':
      return <BookIcon style={{ color: 'var(--c-success-text)' }} />;
    case 'payout_requested':
    case 'payout_reviewed':
      return <WalletIcon style={{ color: 'var(--c-info-text)' }} />;
    case 'lecturer_request_submitted':
      return <UserPlusIcon style={{ color: 'var(--c-warning-text)' }} />;
    case 'lecturer_request_reviewed':
      return <ShieldCheckIcon style={{ color: 'var(--c-success-text)' }} />;
    case 'lesson_comment':
      return <MessageSquareIcon style={{ color: 'var(--c-info-text)' }} />;
    default:
      return <BellIcon />;
  }
}

export const NotificationBell: React.FC = () => {
  const { t } = useTranslation('layout');
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { socket } = useSocket();
  const [open, setOpen] = useState(false);

  const { data, isLoading } = useQuery<NotificationsListData>({
    queryKey: NOTIFICATIONS_QUERY_KEY,
    queryFn: async () => {
      const res = await getNotificationsApi({ page: 1, limit: 20 });
      return res.data ?? { items: [], unreadCount: 0 };
    },
  });

  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (incoming: NotificationItem) => {
      queryClient.setQueryData<NotificationsListData>(
        NOTIFICATIONS_QUERY_KEY,
        (prev) => {
          const current = prev ?? { items: [], unreadCount: 0 };
          if (current.items.some((item) => item.id === incoming.id)) {
            return current;
          }
          return {
            items: [incoming, ...current.items].slice(0, 30),
            unreadCount: current.unreadCount + (incoming.is_read ? 0 : 1),
          };
        }
      );
    };

    socket.on('notification:new', handleNewNotification);
    return () => {
      socket.off('notification:new', handleNewNotification);
    };
  }, [socket, queryClient]);

  const items = data?.items ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  const handleItemClick = async (item: NotificationItem) => {
    setOpen(false);

    if (!item.is_read) {
      queryClient.setQueryData<NotificationsListData>(
        NOTIFICATIONS_QUERY_KEY,
        (prev) => {
          if (!prev) return prev;
          return {
            items: prev.items.map((n) =>
              n.id === item.id ? { ...n, is_read: true } : n
            ),
            unreadCount: Math.max(0, prev.unreadCount - 1),
          };
        }
      );
      void markNotificationReadApi(item.id).catch(() => {
        void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
      });
    }

    if (item.link) {
      navigate(item.link);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;

    queryClient.setQueryData<NotificationsListData>(
      NOTIFICATIONS_QUERY_KEY,
      (prev) => {
        if (!prev) return prev;
        return {
          items: prev.items.map((n) => ({ ...n, is_read: true })),
          unreadCount: 0,
        };
      }
    );

    try {
      await markAllNotificationsReadApi();
    } catch {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
    }
  };

  const popoverContent = (
    <div style={{ width: 360, maxWidth: '90vw' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          borderBottom: `1px solid ${token.colorBorderSecondary}`,
        }}
      >
        <Text strong style={{ fontSize: 14 }}>
          {t('notifications.title')} {unreadCount > 0 ? `(${unreadCount})` : ''}
        </Text>
        <Button
          type="text"
          size="small"
          icon={<CheckIcon />}
          disabled={unreadCount === 0}
          onClick={handleMarkAllRead}
          style={{ fontSize: 12 }}
        >
          {t('notifications.markAllRead')}
        </Button>
      </div>

      <div style={{ maxHeight: 380, overflowY: 'auto' }}>
        {isLoading ? (
          <div style={{ padding: 32, textAlign: 'center' }}>
            <Spin size="small" />
          </div>
        ) : items.length === 0 ? (
          <div style={{ padding: '28px 16px' }}>
            <EmptyState icon={<BellIcon />}
              description={t('notifications.empty')}
            />
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              onClick={() => void handleItemClick(item)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  void handleItemClick(item);
                }
              }}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '10px 14px',
                cursor: 'pointer',
                backgroundColor: item.is_read
                  ? token.colorBgContainer
                  : 'var(--c-success-bg)',
                borderBottom: `1px solid ${token.colorBorderSecondary}`,
                transition: 'background-color 0.15s ease',
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 6,
                  border: `1px solid ${token.colorBorder}`,
                  backgroundColor: token.colorBgContainer,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  marginTop: 2,
                }}
              >
                {getNotificationIcon(item.type)}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <Text
                    strong={!item.is_read}
                    style={{ fontSize: 13, color: token.colorText }}
                    ellipsis
                  >
                    {item.title}
                  </Text>
                  {!item.is_read && (
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        backgroundColor: '#dc2626',
                        flexShrink: 0,
                      }}
                    />
                  )}
                </div>
                <Text
                  type="secondary"
                  style={{
                    fontSize: 12,
                    display: 'block',
                    marginTop: 2,
                    lineHeight: 1.4,
                  }}
                >
                  {item.message}
                </Text>
                <Text
                  type="secondary"
                  style={{ fontSize: 11, display: 'block', marginTop: 4 }}
                >
                  {formatRelativeTime(item.created_at)}
                </Text>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  return (
    <Popover
      content={popoverContent}
      trigger="click"
      placement="bottomRight"
      open={open}
      onOpenChange={setOpen}
      styles={{
        container: {
          padding: 0,
          borderRadius: 8,
          border: `1.5px solid ${token.colorBorder}`,
          boxShadow: 'var(--shadow-hard)',
          overflow: 'hidden',
        },
      }}
    >
      <Badge count={unreadCount} overflowCount={99} size="small" offset={[-2, 2]}>
        <div
          role="button"
          tabIndex={0}
          aria-label={t('notifications.title')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setOpen((prev) => !prev);
            }
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 34,
            height: 34,
            cursor: 'pointer',
            borderRadius: token.borderRadius,
            backgroundColor: 'transparent',
          }}
        >
          <BellIcon style={{ fontSize: 18, color: token.colorText }} />
        </div>
      </Badge>
    </Popover>
  );
};
