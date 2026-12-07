import React, { useState, useEffect } from 'react';
import {
  Drawer,
  Row,
  Col,
  Card,
  Typography,
  Space,
  Tag,
  Table,
  Avatar,
  Progress,
  Button,
  Skeleton,
  Modal,
  App,
  theme,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useTranslation } from 'react-i18next';
import i18n, { getNumberLocale } from '../../../i18n';
import { ChartColumnIcon, CircleCheckIcon, CircleXIcon, ClockIcon, EyeIcon, FileCheckIcon, HistoryIcon, SettingsIcon, TriangleAlertIcon, TrophyIcon, UserIcon } from "../../../components/icons";
import {
  getTeacherQuizAnalyticsApi,
  getQuizAttemptResultApi,
} from '../../../api/quiz.api';
import type {
  TeacherQuizAnalyticsData,
  TeacherAttemptItem,
  QuizAttemptReviewData,
} from '../../../types/quiz.types';
import { EmptyState } from "../../../components/EmptyState";

const { Title, Text, Paragraph } = Typography;

export interface QuizAnalyticsDrawerProps {
  open: boolean;
  lessonId: string | null;
  lessonTitle: string;
  onClose: () => void;
}

const formatDurationSecs = (seconds?: number | null): string => {
  if (!seconds || seconds <= 0) return '—';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return i18n.t('quizAnalytics:duration.seconds', { secs });
  return i18n.t('quizAnalytics:duration.minutesSeconds', { mins, secs });
};

const formatDateTime = (iso?: string | null): string => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(getNumberLocale(), {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const QuizAnalyticsDrawer: React.FC<QuizAnalyticsDrawerProps> = ({
  open,
  lessonId,
  lessonTitle,
  onClose,
}) => {
  const { t } = useTranslation('quizAnalytics');
  const { token } = theme.useToken();
  const { message } = App.useApp();

  const [loading, setLoading] = useState<boolean>(false);
  const [analytics, setAnalytics] = useState<TeacherQuizAnalyticsData | null>(
    null
  );

  // State xem chi tiết bài làm của 1 lần thi
  const [reviewModalOpen, setReviewModalOpen] = useState<boolean>(false);
  const [loadingReviewId, setLoadingReviewId] = useState<string | null>(null);
  const [reviewDetail, setReviewDetail] =
    useState<QuizAttemptReviewData | null>(null);
  const [reviewStudentName, setReviewStudentName] = useState<string>('');

  useEffect(() => {
    if (!open || !lessonId) return;

    let ignore = false;
    setLoading(true);

    getTeacherQuizAnalyticsApi(lessonId)
      .then((res) => {
        if (!ignore && res.success && res.data) {
          setAnalytics(res.data);
        }
      })
      .catch(() => {
        if (!ignore) {
          message.error(i18n.t('quizAnalytics:loadFailed'));
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [open, lessonId, message]);

  const handleOpenAttemptReview = async (record: TeacherAttemptItem) => {
    setLoadingReviewId(record.id);
    try {
      const res = await getQuizAttemptResultApi(record.id);
      if (res.success && res.data) {
        setReviewDetail(res.data);
        setReviewStudentName(record.user.full_name);
        setReviewModalOpen(true);
      }
    } catch {
      message.error(t('loadAttemptFailed'));
    } finally {
      setLoadingReviewId(null);
    }
  };

  const summary = analytics?.summary;
  const hardestQuestions = analytics?.hardest_questions || [];
  const attempts = analytics?.attempts || [];

  const columns: ColumnsType<TeacherAttemptItem> = [
    {
      title: t('columns.learner'),
      key: 'learner',
      render: (_, record) => (
        <Space size={10}>
          <Avatar
            size={34}
            src={record.user.avatar_url || undefined}
            icon={!record.user.avatar_url ? <UserIcon /> : undefined}
            style={{
              backgroundColor: 'var(--c-warning-bg)',
              color: token.colorText,
              border: `1px solid ${token.colorText}`,
              fontWeight: 700,
            }}
          >
            {!record.user.avatar_url
              ? record.user.full_name?.charAt(0).toUpperCase()
              : null}
          </Avatar>
          <div>
            <Text strong style={{ display: 'block', fontSize: 13.5 }}>
              {record.user.full_name}
            </Text>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {record.user.email}
            </Text>
          </div>
        </Space>
      ),
    },
    {
      title: t('columns.attempt'),
      dataIndex: 'attempt_number',
      key: 'attempt_number',
      width: 90,
      align: 'center',
      render: (num: number) => (
        <Tag
          style={{
            margin: 0,
            borderRadius: 9999,
            fontWeight: 600,
            backgroundColor: 'var(--c-surface-alt)',
            borderColor: token.colorBorder,
            color: token.colorText,
          }}
        >
          #{num}
        </Tag>
      ),
    },
    {
      title: t('columns.scoreOutcome'),
      key: 'score',
      width: 165,
      render: (_, record) => {
        if (record.status !== 'submitted') {
          return (
            <Tag
              style={{
                borderRadius: 9999,
                backgroundColor: 'var(--c-warning-bg)',
                borderColor: 'var(--c-warning-border)',
                color: 'var(--c-warning-text)',
                fontWeight: 600,
              }}
            >
              {t('inProgress')}
            </Tag>
          );
        }

        return (
          <Space size={8}>
            <Text
              strong
              style={{
                fontSize: 15,
                color: record.is_passed ? 'var(--c-success-text)' : 'var(--c-danger-text)',
              }}
            >
              {record.score}%
            </Text>
            <Tag
              icon={
                record.is_passed ? (
                  <CircleCheckIcon />
                ) : (
                  <CircleXIcon />
                )
              }
              style={{
                margin: 0,
                borderRadius: 9999,
                fontWeight: 600,
                fontSize: 11,
                backgroundColor: record.is_passed ? 'var(--c-success-bg)' : 'var(--c-danger-bg)',
                borderColor: record.is_passed ? 'var(--c-success-border)' : 'var(--c-danger-border)',
                color: record.is_passed ? 'var(--c-success-text)' : 'var(--c-danger-text)',
              }}
            >
              {record.is_passed ? t('passed') : t('failed')}
            </Tag>
          </Space>
        );
      },
    },
    {
      title: t('columns.durationSubmitted'),
      key: 'submitted_at',
      width: 175,
      render: (_, record) => (
        <div>
          <Text style={{ display: 'block', fontSize: 12.5 }}>
            <ClockIcon style={{ marginRight: 5, color: 'var(--c-text-subtle)' }} />
            {formatDurationSecs(record.duration_seconds)}
          </Text>
          <Text type="secondary" style={{ fontSize: 11.5 }}>
            {formatDateTime(record.submitted_at || record.started_at)}
          </Text>
        </div>
      ),
    },
    {
      title: t('columns.action'),
      key: 'action',
      width: 110,
      align: 'right',
      render: (_, record) =>
        record.status === 'submitted' ? (
          <Button
            size="small"
            icon={<EyeIcon />}
            loading={loadingReviewId === record.id}
            onClick={() => void handleOpenAttemptReview(record)}
            style={{
              borderRadius: 4,
              fontWeight: 600,
              borderColor: token.colorText,
              boxShadow: '1px 1px 0px 0px var(--c-shadow)',
            }}
          >
            {t('answers')}
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <Drawer
        title={
          <div>
            <Text
              style={{
                fontSize: 11,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: 0.8,
                color: token.colorTextSecondary,
                display: 'block',
              }}
            >
              {t('title')}
            </Text>
            <Title level={4} style={{ margin: 0, fontSize: 18 }}>
              {lessonTitle}
            </Title>
          </div>
        }
        placement="right"
        width={780}
        open={open}
        onClose={onClose}
        styles={{
          body: {
            backgroundColor: token.colorBgLayout,
            padding: 24,
          },
          header: {
            borderBottom: `1px solid ${token.colorBorder}`,
          },
        }}
      >
        {loading ? (
          <Skeleton active paragraph={{ rows: 10 }} />
        ) : !analytics || !summary ? (
          <EmptyState icon={<SettingsIcon />} description={t('notConfigured')} />
        ) : (
          <Space direction="vertical" size={24} style={{ width: '100%' }}>
            {/* 1. KPI Summary Row */}
            <Row gutter={[14, 14]}>
              <Col xs={12} sm={6}>
                <Card
                  styles={{ body: { padding: '14px 16px' } }}
                  style={{
                    borderRadius: 8,
                    border: `1px solid ${token.colorText}`,
                    boxShadow: '2px 2px 0px 0px var(--c-shadow)',
                  }}
                >
                  <Text
                    type="secondary"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                    }}
                  >
                    {t('kpi.avgScore')}
                  </Text>
                  <Title
                    level={3}
                    style={{ margin: '4px 0 2px 0', color: token.colorText }}
                  >
                    {summary.avg_score !== null ? `${summary.avg_score}%` : '—'}
                  </Title>
                  <Text type="secondary" style={{ fontSize: 11.5 }}>
                    {t('kpi.range', {
                      value:
                        summary.lowest_score !== null
                          ? `${summary.lowest_score}% – ${summary.highest_score}%`
                          : t('kpi.noData'),
                    })}
                  </Text>
                </Card>
              </Col>

              <Col xs={12} sm={6}>
                <Card
                  styles={{ body: { padding: '14px 16px' } }}
                  style={{
                    borderRadius: 8,
                    border: `1px solid ${token.colorText}`,
                    boxShadow: '2px 2px 0px 0px var(--c-shadow)',
                  }}
                >
                  <Text
                    type="secondary"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                    }}
                  >
                    {t('kpi.passRate')}
                  </Text>
                  <Title
                    level={3}
                    style={{
                      margin: '4px 0 2px 0',
                      color: 'var(--c-success-text)',
                    }}
                  >
                    {summary.pass_rate !== null ? `${summary.pass_rate}%` : '—'}
                  </Title>
                  <Text type="secondary" style={{ fontSize: 11.5 }}>
                    {t('kpi.passedStudents', {
                      passed: summary.passed_students,
                      total: summary.unique_students,
                    })}
                  </Text>
                </Card>
              </Col>

              <Col xs={12} sm={6}>
                <Card
                  styles={{ body: { padding: '14px 16px' } }}
                  style={{
                    borderRadius: 8,
                    border: `1px solid ${token.colorText}`,
                    boxShadow: '2px 2px 0px 0px var(--c-shadow)',
                  }}
                >
                  <Text
                    type="secondary"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                    }}
                  >
                    {t('kpi.totalAttempts')}
                  </Text>
                  <Title level={3} style={{ margin: '4px 0 2px 0' }}>
                    {summary.submitted_attempts}
                  </Title>
                  <Text type="secondary" style={{ fontSize: 11.5 }}>
                    {t('kpi.passThreshold', { score: summary.passing_score })}
                  </Text>
                </Card>
              </Col>

              <Col xs={12} sm={6}>
                <Card
                  styles={{ body: { padding: '14px 16px' } }}
                  style={{
                    borderRadius: 8,
                    border: `1px solid ${token.colorText}`,
                    boxShadow: '2px 2px 0px 0px var(--c-shadow)',
                  }}
                >
                  <Text
                    type="secondary"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                    }}
                  >
                    {t('kpi.avgDuration')}
                  </Text>
                  <Title level={3} style={{ margin: '4px 0 2px 0' }}>
                    {formatDurationSecs(summary.avg_duration_seconds)}
                  </Title>
                  <Text type="secondary" style={{ fontSize: 11.5 }}>
                    {t('kpi.limit', {
                      value: summary.time_limit_minutes
                        ? t('kpi.limitMinutes', { minutes: summary.time_limit_minutes })
                        : t('kpi.noLimit'),
                    })}
                  </Text>
                </Card>
              </Col>
            </Row>

            {/* 2. Most Missed Questions (Item Analysis) */}
            <Card
              title={
                <Space size={8}>
                  <TriangleAlertIcon style={{ color: 'var(--c-warning-text)' }} />
                  <Text strong style={{ fontSize: 15 }}>
                    {t('hardest.title')}
                  </Text>
                </Space>
              }
              styles={{ body: { padding: '16px 20px' } }}
              style={{
                borderRadius: 8,
                border: `1px solid ${token.colorBorder}`,
                boxShadow: '1px 1px 0px 0px var(--c-shadow)',
              }}
            >
              {hardestQuestions.length === 0 ? (
                <EmptyState icon={<ChartColumnIcon />}
                  description={t('hardest.empty')}
                />
              ) : (
                <Space
                  direction="vertical"
                  size={14}
                  style={{ width: '100%' }}
                >
                  {hardestQuestions.map((q, idx) => (
                    <div
                      key={q.bank_question_id}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 6,
                        backgroundColor: 'var(--c-layout)',
                        border: `1px solid ${token.colorBorder}`,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: 12,
                          marginBottom: 6,
                        }}
                      >
                        <Text strong style={{ fontSize: 13.5, flex: 1 }}>
                          {idx + 1}. {q.content}
                        </Text>
                        <Tag
                          style={{
                            margin: 0,
                            borderRadius: 9999,
                            fontWeight: 700,
                            backgroundColor:
                              q.incorrect_rate >= 50 ? 'var(--c-danger-bg)' : 'var(--c-success-bg)',
                            borderColor:
                              q.incorrect_rate >= 50 ? 'var(--c-danger-border)' : 'var(--c-success-border)',
                            color:
                              q.incorrect_rate >= 50 ? 'var(--c-danger-text)' : 'var(--c-success-text)',
                          }}
                        >
                          {t('hardest.incorrect', { rate: q.incorrect_rate })}
                        </Tag>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 16,
                          flexWrap: 'wrap',
                        }}
                      >
                        <Space size={6} wrap>
                          <Tag
                            style={{
                              margin: 0,
                              fontSize: 11,
                              borderRadius: 9999,
                            }}
                          >
                            {t('hardest.topic', { topic: q.topic })}
                          </Tag>
                          <Tag
                            style={{
                              margin: 0,
                              fontSize: 11,
                              borderRadius: 9999,
                              textTransform: 'capitalize',
                            }}
                          >
                            {t(`difficulty.${q.difficulty}`, { defaultValue: q.difficulty })}
                          </Tag>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {t('hardest.correct', {
                              correct: q.correct_count,
                              total: q.total_answered,
                            })}
                          </Text>
                        </Space>

                        <div style={{ width: 160 }}>
                          <Progress
                            percent={q.correct_rate}
                            size="small"
                            strokeColor={
                              q.correct_rate >= 60 ? '#059669' : '#f59e0b'
                            }
                            format={(p) => t('hardest.correctPercent', { percent: p })}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </Space>
              )}
            </Card>

            {/* 3. Student Submission History Table */}
            <Card
              title={
                <Space size={8}>
                  <FileCheckIcon />
                  <Text strong style={{ fontSize: 15 }}>
                    {t('history.title', { total: attempts.length })}
                  </Text>
                </Space>
              }
              styles={{ body: { padding: 0 } }}
              style={{
                borderRadius: 8,
                border: `1px solid ${token.colorBorder}`,
                boxShadow: '1px 1px 0px 0px var(--c-shadow)',
                overflow: 'hidden',
              }}
            >
              <Table<TeacherAttemptItem>
                rowKey="id"
                columns={columns}
                dataSource={attempts}
                pagination={{ pageSize: 8, hideOnSinglePage: true }}
                size="middle"
                locale={{
                  emptyText: (
                    <EmptyState icon={<HistoryIcon />}
                      description={t('history.empty')}
                    />
                  ),
                }}
              />
            </Card>
          </Space>
        )}
      </Drawer>

      {/* Modal Xem chi tiết bài làm của học viên */}
      <Modal
        title={
          <div>
            <Text
              type="secondary"
              style={{
                fontSize: 11,
                fontWeight: 700,
                textTransform: 'uppercase',
                display: 'block',
              }}
            >
              {t('review.title')}
            </Text>
            <Title level={4} style={{ margin: 0, fontSize: 17 }}>
              {t('review.heading', {
                name: reviewStudentName,
                number: reviewDetail?.attempt_number ?? '',
                score: reviewDetail?.score ?? '',
              })}
            </Title>
          </div>
        }
        open={reviewModalOpen}
        onCancel={() => setReviewModalOpen(false)}
        footer={[
          <Button
            key="close"
            onClick={() => setReviewModalOpen(false)}
            style={{ borderRadius: 4, fontWeight: 600 }}
          >
            {t('common:actions.close')}
          </Button>,
        ]}
        width={680}
      >
        {reviewDetail && (
          <div
            style={{
              maxHeight: '65vh',
              overflowY: 'auto',
              paddingRight: 6,
              marginTop: 12,
            }}
          >
            <Space direction="vertical" size={14} style={{ width: '100%' }}>
              {reviewDetail.questions.map((q, index) => (
                <div
                  key={q.id}
                  style={{
                    padding: '14px 16px',
                    borderRadius: 8,
                    border: `1px solid ${
                      q.is_correct ? 'var(--c-success-border)' : 'var(--c-danger-border)'
                    }`,
                    backgroundColor: q.is_correct ? 'var(--c-success-bg)' : 'var(--c-danger-bg)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <Text strong style={{ fontSize: 14 }}>
                      {t('review.question', { number: index + 1, content: q.content })}
                    </Text>
                    <Tag
                      style={{
                        margin: 0,
                        borderRadius: 9999,
                        fontWeight: 700,
                        backgroundColor: q.is_correct ? 'var(--c-success-bg)' : 'var(--c-danger-bg)',
                        borderColor: q.is_correct ? 'var(--c-success-border)' : 'var(--c-danger-border)',
                        color: q.is_correct ? 'var(--c-success-text)' : 'var(--c-danger-text)',
                      }}
                    >
                      {t('review.points', {
                        earned: q.points_earned,
                        total: q.points_snapshot,
                      })}
                    </Tag>
                  </div>

                  <Space
                    direction="vertical"
                    size={6}
                    style={{ width: '100%' }}
                  >
                    {q.options.map((opt) => (
                      <div
                        key={opt.id}
                        style={{
                          padding: '6px 10px',
                          borderRadius: 4,
                          backgroundColor: 'var(--c-surface)',
                          border: `1px solid ${
                            opt.is_correct
                              ? '#059669'
                              : opt.is_selected
                                ? '#ef4444'
                                : token.colorBorder
                          }`,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <Paragraph
                          style={{
                            margin: 0,
                            fontSize: 13,
                            fontWeight:
                              opt.is_selected || opt.is_correct ? 600 : 400,
                          }}
                        >
                          {opt.content}
                        </Paragraph>
                        <Space size={4}>
                          {opt.is_selected && (
                            <Tag
                              style={{
                                margin: 0,
                                fontSize: 11,
                                borderRadius: 9999,
                                backgroundColor: opt.is_correct
                                  ? 'var(--c-success-bg)'
                                  : 'var(--c-danger-bg)',
                                color: opt.is_correct ? 'var(--c-success-text)' : 'var(--c-danger-text)',
                                borderColor: opt.is_correct
                                  ? 'var(--c-success-border)'
                                  : 'var(--c-danger-border)',
                              }}
                            >
                              {t('review.selected')}
                            </Tag>
                          )}
                          {opt.is_correct && (
                            <Tag
                              icon={<TrophyIcon />}
                              style={{
                                margin: 0,
                                fontSize: 11,
                                borderRadius: 9999,
                                backgroundColor: 'var(--c-success-bg)',
                                color: 'var(--c-success-text)',
                                borderColor: 'var(--c-success-border)',
                              }}
                            >
                              {t('review.correctAnswer')}
                            </Tag>
                          )}
                        </Space>
                      </div>
                    ))}
                  </Space>
                </div>
              ))}
            </Space>
          </div>
        )}
      </Modal>
    </>
  );
};

