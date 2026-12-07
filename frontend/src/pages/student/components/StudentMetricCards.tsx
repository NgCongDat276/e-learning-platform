import React from 'react';
import { Row, Col, Card, Typography, Skeleton, theme } from 'antd';
import {
  FireFilled,
  ClockCircleOutlined,
  CheckCircleFilled,
  TrophyOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import i18n from '../../../i18n';
import type { StudentLearningMetrics } from '../../../types/enrollment.types';

const { Text, Title } = Typography;

interface StudentMetricCardsProps {
  metrics?: StudentLearningMetrics;
  loading?: boolean;
}

const formatWatchTime = (totalSeconds: number): string => {
  if (!totalSeconds || totalSeconds <= 0) return i18n.t('student:metricCards.watchTimeZero');
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  if (hours === 0) {
    return i18n.t('student:metricCards.watchTimeMinutes', { minutes });
  }
  if (minutes === 0) {
    return i18n.t('student:metricCards.watchTimeHours', { hours });
  }
  return i18n.t('student:metricCards.watchTimeHoursMinutes', { hours, minutes });
};

export const StudentMetricCards: React.FC<StudentMetricCardsProps> = ({
  metrics,
  loading = false,
}) => {
  const { t } = useTranslation('student');
  const { token } = theme.useToken();

  const cardStyle: React.CSSProperties = {
    borderRadius: 8,
    borderColor: token.colorBorder,
    boxShadow: '1px 1px 0px 0px var(--c-shadow)',
    backgroundColor: token.colorBgContainer,
    height: '100%',
  };

  if (loading || !metrics) {
    return (
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        {[1, 2, 3, 4].map((i) => (
          <Col xs={24} sm={12} md={6} key={i}>
            <Card bordered style={cardStyle} styles={{ body: { padding: '16px 20px' } }}>
              <Skeleton active paragraph={{ rows: 1 }} />
            </Card>
          </Col>
        ))}
      </Row>
    );
  }

  const streakDays = metrics.streakDays || 0;

  return (
    <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
      {/* 1. Learning Streak */}
      <Col xs={24} sm={12} md={6}>
        <Card bordered style={cardStyle} styles={{ body: { padding: '16px 20px' } }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 8,
                backgroundColor: 'var(--c-warning-bg)',
                border: '1px solid var(--c-warning-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ea580c',
                fontSize: 22,
                flexShrink: 0,
              }}
            >
              <FireFilled />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <Text
                type="secondary"
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                  display: 'block',
                }}
              >
                {t('metricCards.streak')}
              </Text>
              <Title
                level={3}
                style={{
                  margin: '2px 0 0 0',
                  fontSize: 22,
                  fontWeight: 700,
                  lineHeight: 1.2,
                  color: token.colorText,
                }}
              >
                {streakDays}{' '}
                <span style={{ fontSize: 13, fontWeight: 500 }}>
                  {t('metricCards.streakUnit', { count: streakDays })}
                </span>
              </Title>
              <Text
                type="secondary"
                style={{ fontSize: 11, display: 'block', marginTop: 2 }}
                ellipsis
              >
                {streakDays > 0 ? t('metricCards.streakKeepGoing') : t('metricCards.streakStartToday')}
              </Text>
            </div>
          </div>
        </Card>
      </Col>

      {/* 2. Total Study Time */}
      <Col xs={24} sm={12} md={6}>
        <Card bordered style={cardStyle} styles={{ body: { padding: '16px 20px' } }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 8,
                backgroundColor: 'var(--c-success-bg)',
                border: '1px solid var(--c-success-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#16a34a',
                fontSize: 22,
                flexShrink: 0,
              }}
            >
              <ClockCircleOutlined />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <Text
                type="secondary"
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                  display: 'block',
                }}
              >
                {t('metricCards.studyTime')}
              </Text>
              <Title
                level={3}
                style={{
                  margin: '2px 0 0 0',
                  fontSize: 22,
                  fontWeight: 700,
                  lineHeight: 1.2,
                  color: token.colorText,
                }}
              >
                {formatWatchTime(metrics.totalWatchTimeSeconds)}
              </Title>
              <Text
                type="secondary"
                style={{ fontSize: 11, display: 'block', marginTop: 2 }}
                ellipsis
              >
                {t('metricCards.studyTimeHint')}
              </Text>
            </div>
          </div>
        </Card>
      </Col>

      {/* 3. Lessons Completed */}
      <Col xs={24} sm={12} md={6}>
        <Card bordered style={cardStyle} styles={{ body: { padding: '16px 20px' } }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 8,
                backgroundColor: 'var(--c-info-bg)',
                border: '1px solid var(--c-info-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#2563eb',
                fontSize: 22,
                flexShrink: 0,
              }}
            >
              <CheckCircleFilled />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <Text
                type="secondary"
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                  display: 'block',
                }}
              >
                {t('metricCards.lessonsMastered')}
              </Text>
              <Title
                level={3}
                style={{
                  margin: '2px 0 0 0',
                  fontSize: 22,
                  fontWeight: 700,
                  lineHeight: 1.2,
                  color: token.colorText,
                }}
              >
                {metrics.completedLessons}
                <span style={{ fontSize: 14, fontWeight: 500, color: token.colorTextSecondary }}>
                  /{metrics.totalLessons}
                </span>
              </Title>
              <Text
                type="secondary"
                style={{ fontSize: 11, display: 'block', marginTop: 2 }}
                ellipsis
              >
                {t('metricCards.overallCompletion', { rate: metrics.completionRate })}
              </Text>
            </div>
          </div>
        </Card>
      </Col>

      {/* 4. Average Quiz Score */}
      <Col xs={24} sm={12} md={6}>
        <Card bordered style={cardStyle} styles={{ body: { padding: '16px 20px' } }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 8,
                backgroundColor: 'var(--c-purple-bg)',
                border: '1px solid var(--c-purple-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#7c3aed',
                fontSize: 22,
                flexShrink: 0,
              }}
            >
              <TrophyOutlined />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <Text
                type="secondary"
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                  display: 'block',
                }}
              >
                {t('metricCards.averageQuizScore')}
              </Text>
              <Title
                level={3}
                style={{
                  margin: '2px 0 0 0',
                  fontSize: 22,
                  fontWeight: 700,
                  lineHeight: 1.2,
                  color: token.colorText,
                }}
              >
                {metrics.averageQuizScore}
                <span style={{ fontSize: 13, fontWeight: 500 }}>/100</span>
              </Title>
              <Text
                type="secondary"
                style={{ fontSize: 11, display: 'block', marginTop: 2 }}
                ellipsis
              >
                {t('metricCards.quizzesPassed', { passed: metrics.quizzesPassed, total: metrics.totalQuizzesAttempted })}
              </Text>
            </div>
          </div>
        </Card>
      </Col>
    </Row>
  );
};

