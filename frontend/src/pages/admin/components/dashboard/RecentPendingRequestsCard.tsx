import React from 'react';
import { Button, Card,List, Skeleton, Tag, Typography, theme } from 'antd';
import { ArrowRightIcon, ClipboardListIcon } from "../../../../components/icons";
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import type { AdminOverviewData } from '../../../../types/admin-stats.types';
import { EmptyState } from "../../../../components/EmptyState";

const { Text, Title } = Typography;

interface RecentPendingRequestsCardProps {
  requests?: AdminOverviewData['recentPendingRequests'];
  loading?: boolean;
}

export const RecentPendingRequestsCard: React.FC<RecentPendingRequestsCardProps> = ({
  requests = [],
  loading,
}) => {
  const { t } = useTranslation('adminDashboard');
  const { token } = theme.useToken();
  const navigate = useNavigate();

  return (
    <Card
      style={{
        borderRadius: 8,
        border: '1px solid var(--c-text)',
        boxShadow: '2px 2px 0px 0px var(--c-shadow)',
      }}
      styles={{ body: { padding: 20 } }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12,
        }}
      >
        <Title level={5} style={{ margin: 0 }}>
          <ClipboardListIcon style={{ marginRight: 8 }} />
          {t('pendingRequests.title')}
        </Title>
        <Button
          type="primary"
          size="small"
          icon={<ArrowRightIcon />}
          onClick={() => navigate('/admin/users')}
          style={{
            borderRadius: 4,
            color: 'var(--c-ink-fixed)',
            fontWeight: 600,
            boxShadow: '2px 2px 0px 0px var(--c-shadow)',
          }}
        >
          {t('pendingRequests.reviewNow')}
        </Button>
      </div>

      {loading ? (
        <Skeleton active paragraph={{ rows: 3 }} />
      ) : requests.length === 0 ? (
        <EmptyState icon={<ClipboardListIcon />}
          description={t('pendingRequests.empty')}
        />
      ) : (
        <List
          size="small"
          dataSource={requests}
          renderItem={(item) => (
            <List.Item
              style={{
                padding: '10px 0',
                borderBottomColor: token.colorBorder,
              }}
            >
              <div style={{ width: '100%' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Text strong>{item.fullName}</Text>
                  <Tag
                    style={{
                      borderRadius: 9999,
                      margin: 0,
                      fontSize: 11,
                      border: 'none',
                      backgroundColor: 'var(--c-warning-bg)',
                      color: 'var(--c-warning-text)',
                    }}
                  >
                    {item.createdAt ? dayjs(item.createdAt).format('DD/MM/YYYY') : t('common.notAvailable')}
                  </Tag>
                </div>
                <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>
                  {item.email}
                </Text>
                {item.note && (
                  <Text style={{ fontSize: 12, color: token.colorTextSecondary }}>
                    {item.note}
                  </Text>
                )}
              </div>
            </List.Item>
          )}
        />
      )}
    </Card>
  );
};
