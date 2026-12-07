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
import type { AdminOverviewData } from '../../../../types/admin-stats.types';
import { formatGrowthLabel, formatNumber, formatVnd } from './formatters';

const { Text } = Typography;

interface StatsKpiGridProps {
  kpis?: AdminOverviewData['kpis'];
  loading?: boolean;
}

export const StatsKpiGrid: React.FC<StatsKpiGridProps> = ({ kpis, loading }) => {
  const { token } = theme.useToken();
  const navigate = useNavigate();

  const cardStyle: React.CSSProperties = {
    borderRadius: 8,
    border: `1px solid #262626`,
    boxShadow: '2px 2px 0px 0px #262626',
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
          backgroundColor: isPositive ? '#ecfdf5' : '#fef2f2',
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
              Người dùng
            </Text>
            {renderGrowthTag(kpis.users.growthPercent)}
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, marginTop: 8, color: token.colorText }}>
            {formatNumber(kpis.users.total)}
          </div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            +{formatNumber(kpis.users.newInPeriod)} mới trong kỳ · {kpis.users.byRole.student} học viên /{' '}
            {kpis.users.byRole.lecturer} giảng viên
          </Text>
        </Card>
      </Col>

      {/* 2. Courses */}
      <Col xs={24} sm={12} lg={8} xl={5}>
        <Card style={cardStyle} styles={{ body: { padding: 18 } }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
              <BookOutlined style={{ marginRight: 6 }} />
              Khóa học
            </Text>
            <Tag
              style={{
                borderRadius: 9999,
                margin: 0,
                fontWeight: 600,
                border: 'none',
                backgroundColor: '#f0fdf4',
                color: token.colorSuccess,
              }}
            >
              +{kpis.courses.newInPeriod} mới
            </Tag>
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, marginTop: 8, color: token.colorText }}>
            {formatNumber(kpis.courses.total)}
          </div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {kpis.courses.byStatus.published} đã xuất bản · {kpis.courses.byStatus.draft} bản nháp ·{' '}
            {kpis.courses.byStatus.hidden} đã ẩn
          </Text>
        </Card>
      </Col>

      {/* 3. Enrollments */}
      <Col xs={24} sm={12} lg={8} xl={5}>
        <Card style={cardStyle} styles={{ body: { padding: 18 } }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
              <UserAddOutlined style={{ marginRight: 6 }} />
              Lượt đăng ký học
            </Text>
            {renderGrowthTag(kpis.enrollments.growthPercent)}
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, marginTop: 8, color: token.colorText }}>
            {formatNumber(kpis.enrollments.totalInPeriod)}
          </div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Tổng {formatNumber(kpis.enrollments.totalAllTime)} · Hoàn thành:{' '}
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
              Doanh thu ước tính
            </Text>
            {renderGrowthTag(kpis.estimatedRevenue.growthPercent)}
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, marginTop: 8, color: token.colorText }}>
            {formatVnd(kpis.estimatedRevenue.inPeriod)}
          </div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Từ {formatNumber(kpis.estimatedRevenue.paidEnrollmentsInPeriod)} lượt đăng ký học có phí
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
            backgroundColor: kpis.pendingActions.total > 0 ? '#fffbeb' : token.colorBgContainer,
            cursor: 'pointer',
          }}
          styles={{ body: { padding: 18 } }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
              <ClockCircleOutlined style={{ marginRight: 6 }} />
              Việc cần xử lý
            </Text>
            <Tag
              style={{
                borderRadius: 9999,
                margin: 0,
                fontWeight: 600,
                border: 'none',
                backgroundColor: kpis.pendingActions.total > 0 ? token.colorWarning : '#e5e5e5',
                color: kpis.pendingActions.total > 0 ? '#ffffff' : '#262626',
              }}
            >
              Chờ xử lý
            </Tag>
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, marginTop: 8, color: token.colorText }}>
            {formatNumber(kpis.pendingActions.total)}
          </div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {kpis.pendingActions.lecturerRequests} đơn đăng ký giảng viên · {kpis.pendingActions.comments} bình luận
          </Text>
        </Card>
      </Col>
    </Row>
  );
};
