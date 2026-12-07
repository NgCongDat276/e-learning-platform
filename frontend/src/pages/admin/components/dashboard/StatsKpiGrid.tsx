import React from 'react';
import { Card, Col, Row, Skeleton, Tag, Typography, theme } from 'antd';
import {
  BookOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  RiseOutlined,
  TeamOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { AdminOverviewData } from '../../../../types/admin-stats.types';
import { formatGrowthLabel, formatNumber, formatVnd } from './formatters';

const { Text } = Typography;

interface StatsKpiGridProps {
  kpis?: AdminOverviewData['kpis'];
  loading?: boolean;
}

export const StatsKpiGrid: React.FC<StatsKpiGridProps> = ({ kpis, loading }) => {
  const { t } = useTranslation('adminDashboard');
  const { token } = theme.useToken();
  const navigate = useNavigate();

  const cardStyle: React.CSSProperties = {
    borderRadius: 8,
    border: `1px solid var(--c-text)`,
    boxShadow: '2px 2px 0px 0px var(--c-shadow)',
    backgroundColor: token.colorBgContainer,
    height: '100%',
  };

  if (loading || !kpis) {
    return (
      <Row gutter={[16, 16]}>
        {Array.from({ length: 5 }).map((_, idx) => (
          <Col key={idx} xs={24} sm={12} lg={8} xl={idx === 4 ? 24 : 6}>
            <Card style={cardStyle}>
              <Skeleton active paragraph={{ rows: 2 }} />
            </Card>
          </Col>
        ))}
      </Row>
    );
  }

  const renderGrowthTag = (growth: number | null) => {
    const isPositive = growth === null || growth >= 0;
    return (
      <Tag
        style={{
          borderRadius: 9999,
          margin: 0,
          fontWeight: 600,
          border: 'none',
          backgroundColor: isPositive ? 'var(--c-success-bg)' : 'var(--c-danger-bg)',
          color: isPositive ? token.colorSuccess : token.colorError,
        }}
      >
        <RiseOutlined style={{ marginRight: 4 }} />
        {formatGrowthLabel(growth)}
      </Tag>
    );
  };

  return (
    <Row gutter={[16, 16]}>
      {/* 1. Users */}
      <Col xs={24} sm={12} lg={8} xl={5}>
        <Card style={cardStyle} styles={{ body: { padding: 18 } }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
              <TeamOutlined style={{ marginRight: 6 }} />
              {t('kpi.users.title')}
            </Text>
            {renderGrowthTag(kpis.users.growthPercent)}
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, marginTop: 8, color: token.colorText }}>
            {formatNumber(kpis.users.total)}
          </div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('kpi.users.detail', {
              newInPeriod: formatNumber(kpis.users.newInPeriod),
              students: kpis.users.byRole.student,
              lecturers: kpis.users.byRole.lecturer,
            })}
          </Text>
        </Card>
      </Col>

      {/* 2. Courses */}
      <Col xs={24} sm={12} lg={8} xl={5}>
        <Card style={cardStyle} styles={{ body: { padding: 18 } }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
              <BookOutlined style={{ marginRight: 6 }} />
              {t('kpi.courses.title')}
            </Text>
            <Tag
              style={{
                borderRadius: 9999,
                margin: 0,
                fontWeight: 600,
                border: 'none',
                backgroundColor: 'var(--c-success-bg)',
                color: token.colorSuccess,
              }}
            >
              {t('kpi.courses.newBadge', { newInPeriod: kpis.courses.newInPeriod })}
            </Tag>
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, marginTop: 8, color: token.colorText }}>
            {formatNumber(kpis.courses.total)}
          </div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('kpi.courses.detail', {
              published: kpis.courses.byStatus.published,
              draft: kpis.courses.byStatus.draft,
              hidden: kpis.courses.byStatus.hidden,
            })}
          </Text>
        </Card>
      </Col>

      {/* 3. Enrollments */}
      <Col xs={24} sm={12} lg={8} xl={5}>
        <Card style={cardStyle} styles={{ body: { padding: 18 } }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
              <UserAddOutlined style={{ marginRight: 6 }} />
              {t('kpi.enrollments.title')}
            </Text>
            {renderGrowthTag(kpis.enrollments.growthPercent)}
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, marginTop: 8, color: token.colorText }}>
            {formatNumber(kpis.enrollments.totalInPeriod)}
          </div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('kpi.enrollments.detail', { total: formatNumber(kpis.enrollments.totalAllTime) })}{' '}
            <strong>{kpis.enrollments.completionRate}%</strong>
          </Text>
        </Card>
      </Col>

      {/* 4. Estimated Revenue */}
      <Col xs={24} sm={12} lg={12} xl={5}>
        <Card style={cardStyle} styles={{ body: { padding: 18 } }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
              <DollarOutlined style={{ marginRight: 6 }} />
              {t('kpi.revenue.title')}
            </Text>
            {renderGrowthTag(kpis.estimatedRevenue.growthPercent)}
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, marginTop: 8, color: token.colorText }}>
            {formatVnd(kpis.estimatedRevenue.inPeriod)}
          </div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('kpi.revenue.detail', {
              count: kpis.estimatedRevenue.paidEnrollmentsInPeriod,
              formatted: formatNumber(kpis.estimatedRevenue.paidEnrollmentsInPeriod),
            })}
          </Text>
        </Card>
      </Col>

      {/* 5. Pending Actions */}
      <Col xs={24} sm={24} lg={12} xl={4}>
        <Card
          hoverable
          onClick={() => navigate('/admin/users')}
          style={{
            ...cardStyle,
            backgroundColor: kpis.pendingActions.total > 0 ? 'var(--c-warning-bg)' : token.colorBgContainer,
            cursor: 'pointer',
          }}
          styles={{ body: { padding: 18 } }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
              <ClockCircleOutlined style={{ marginRight: 6 }} />
              {t('kpi.pending.title')}
            </Text>
            <Tag
              style={{
                borderRadius: 9999,
                margin: 0,
                fontWeight: 600,
                border: 'none',
                backgroundColor: kpis.pendingActions.total > 0 ? token.colorWarning : 'var(--c-border)',
                color: kpis.pendingActions.total > 0 ? '#ffffff' : 'var(--c-text)',
              }}
            >
              {t('kpi.pending.badge')}
            </Tag>
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, marginTop: 8, color: token.colorText }}>
            {formatNumber(kpis.pendingActions.total)}
          </div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('kpi.pending.detail', {
              requests: kpis.pendingActions.lecturerRequests,
              comments: kpis.pendingActions.comments,
            })}
          </Text>
        </Card>
      </Col>
    </Row>
  );
};
