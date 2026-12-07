import React from 'react';
import { Row, Col, Typography, theme } from 'antd';
import { useTranslation } from 'react-i18next';
import { getNumberLocale } from '../../../i18n';
import type { PublicMetrics } from '../../../types/course.types';

const { Title, Text } = Typography;

interface MetricsRibbonProps {
  metrics?: PublicMetrics | null;
}

export const MetricsRibbon: React.FC<MetricsRibbonProps> = ({ metrics }) => {
  const { token } = theme.useToken();
  const { t } = useTranslation('home');

  const format = (value: number | undefined) =>
    value === undefined ? '–' : value.toLocaleString(getNumberLocale());

  const items = [
    { value: metrics?.publishedCourses, label: t('metrics.publishedCourses') },
    { value: metrics?.totalLessons, label: t('metrics.lessons') },
    { value: metrics?.totalUsers, label: t('metrics.registeredUsers') },
    { value: metrics?.approvedLecturers, label: t('metrics.approvedInstructors') },
  ];

  return (
    <section style={{ maxWidth: 1200, margin: '0 auto 64px', padding: '0 24px' }}>
      <div
        style={{
          backgroundColor: token.colorBgContainer,
          border: `1px solid ${token.colorBorder}`,
          borderRadius: token.borderRadiusLG,
          boxShadow: 'var(--shadow-hard)',
          padding: '28px 32px',
        }}
      >
        <Row gutter={[24, 24]} align="middle">
          {items.map((item, index) => (
            <Col xs={12} md={6} key={item.label}>
              <div
                style={{
                  textAlign: 'center',
                  borderRight: index < items.length - 1 ? '1px solid var(--c-border-soft)' : undefined,
                }}
              >
                <Title level={2} style={{ margin: 0, fontSize: 36, letterSpacing: -1 }}>
                  {format(item.value)}
                </Title>
                <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                  {item.label}
                </Text>
              </div>
            </Col>
          ))}
        </Row>
      </div>
    </section>
  );
};
