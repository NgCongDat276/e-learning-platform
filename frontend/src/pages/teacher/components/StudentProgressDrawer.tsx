import React, { useMemo } from 'react';
import {
  Drawer,
  Row,
  Col,
  Card,
  Typography,
  Space,
  Tag,
  Avatar,
  Progress,
  theme,
} from 'antd';
import { useTranslation } from 'react-i18next';
import i18n from '../../../i18n';
import { CircleCheckIcon, CircleHelpIcon, CircleMinusIcon, CirclePlayIcon, CircleXIcon, ClockIcon, FileTextIcon, ListIcon, UserIcon } from "../../../components/icons";
import type {
  CourseStudentItem,
  StudentLessonBreakdownItem,
} from '../../../types/enrollment.types';
import { EmptyState } from "../../../components/EmptyState";

const { Title, Text } = Typography;

export interface StudentProgressDrawerProps {
  open: boolean;
  studentItem: CourseStudentItem | null;
  onClose: () => void;
}

const formatWatchTime = (seconds: number): string => {
  if (!seconds || seconds <= 0) return i18n.t('courseStudents:watchTime.zero');
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return i18n.t('courseStudents:watchTime.seconds', { secs });
  return i18n.t('courseStudents:watchTime.minutesSeconds', { mins, secs });
};

export const StudentProgressDrawer: React.FC<StudentProgressDrawerProps> = ({
  open,
  studentItem,
  onClose,
}) => {
  const { t } = useTranslation('courseStudents');
  const { token } = theme.useToken();

  // Gom các bài học theo Chương
  const groupedChapters = useMemo(() => {
    if (!studentItem?.lessonBreakdown) return [];
    const map = new Map<
      string,
      { chapterId: string; chapterTitle: string; items: StudentLessonBreakdownItem[] }
    >();

    for (const item of studentItem.lessonBreakdown) {
      const existing = map.get(item.chapterId);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(item.chapterId, {
          chapterId: item.chapterId,
          chapterTitle: item.chapterTitle,
          items: [item],
        });
      }
    }

    return Array.from(map.values());
  }, [studentItem]);

  if (!studentItem) return null;

  const { student } = studentItem;
  const initial = student.full_name
    ? student.full_name.charAt(0).toUpperCase()
    : t('drawer.initialFallback');

  return (
    <Drawer
      title={
        <Space size={12}>
          <Avatar
            size={42}
            src={student.avatar_url || undefined}
            icon={!student.avatar_url ? <UserIcon /> : undefined}
            style={{
              backgroundColor: 'var(--c-warning-bg)',
              color: token.colorText,
              border: `1px solid ${token.colorText}`,
              fontWeight: 700,
            }}
          >
            {!student.avatar_url ? initial : null}
          </Avatar>
          <div>
            <Title level={4} style={{ margin: 0, fontSize: 17 }}>
              {student.full_name}
            </Title>
            <Text type="secondary" style={{ fontSize: 12.5 }}>
              {student.email}
            </Text>
          </div>
        </Space>
      }
      placement="right"
      width={660}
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
      <Space direction="vertical" size={22} style={{ width: '100%' }}>
        {/* 1. Student KPI Overview */}
        <Row gutter={[14, 14]}>
          <Col xs={24} sm={8}>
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
                {t('drawer.courseCompletion')}
              </Text>
              <Title level={3} style={{ margin: '4px 0 4px 0' }}>
                {studentItem.progressPercent}%
              </Title>
              <Progress
                percent={studentItem.progressPercent}
                showInfo={false}
                size="small"
                strokeColor={
                  studentItem.progressPercent === 100
                    ? '#059669'
                    : token.colorPrimary
                }
              />
              <Text type="secondary" style={{ fontSize: 11.5 }}>
                {t('drawer.lessonsCompleted', {
                  completed: studentItem.completedLessons,
                  total: studentItem.totalLessons,
                })}
              </Text>
            </Card>
          </Col>

          <Col xs={12} sm={8}>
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
                {t('drawer.avgQuizScore')}
              </Text>
              <Title
                level={3}
                style={{
                  margin: '4px 0 2px 0',
                  color:
                    studentItem.avgQuizScore !== null &&
                    studentItem.avgQuizScore !== undefined
                      ? '#059669'
                      : token.colorText,
                }}
              >
                {studentItem.avgQuizScore !== null &&
                studentItem.avgQuizScore !== undefined
                  ? `${studentItem.avgQuizScore}%`
                  : '—'}
              </Title>
              <Text type="secondary" style={{ fontSize: 11.5 }}>
                {t('studentColumns.passedOf', {
                  passed: studentItem.passedQuizzesCount ?? 0,
                  total: studentItem.totalQuizzesCount ?? 0,
                })}
              </Text>
            </Card>
          </Col>

          <Col xs={12} sm={8}>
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
                {t('drawer.quizSubmissions')}
              </Text>
              <Title level={3} style={{ margin: '4px 0 2px 0' }}>
                {studentItem.totalQuizAttempts ?? 0}
              </Title>
              <Text type="secondary" style={{ fontSize: 11.5 }}>
                {t('drawer.totalGraded')}
              </Text>
            </Card>
          </Col>
        </Row>

        {/* 2. Lesson-by-Lesson Breakdown */}
        {groupedChapters.length === 0 ? (
          <EmptyState icon={<ListIcon />} description={t('drawer.noLessons')} />
        ) : (
          groupedChapters.map((ch, chIdx) => (
            <Card
              key={ch.chapterId}
              title={
                <Text strong style={{ fontSize: 14.5 }}>
                  {t('drawer.chapterTitle', { number: chIdx + 1, title: ch.chapterTitle })}
                </Text>
              }
              styles={{ body: { padding: '8px 18px' } }}
              style={{
                borderRadius: 8,
                border: `1px solid ${token.colorBorder}`,
                boxShadow: '1px 1px 0px 0px var(--c-shadow)',
              }}
            >
              {ch.items.map((item, idx) => {
                const isLast = idx === ch.items.length - 1;
                const typeIcon =
                  item.lessonType === 'video' ? (
                    <CirclePlayIcon style={{ color: 'var(--c-info-text)' }} />
                  ) : item.lessonType === 'quiz' ? (
                    <CircleHelpIcon style={{ color: 'var(--c-warning-text)' }} />
                  ) : (
                    <FileTextIcon style={{ color: 'var(--c-success-text)' }} />
                  );

                return (
                  <div
                    key={item.lessonId}
                    style={{
                      padding: '12px 0',
                      borderBottom: isLast
                        ? 'none'
                        : `1px solid ${token.colorBorder}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        flex: 1,
                        minWidth: 220,
                      }}
                    >
                      <div style={{ marginTop: 2 }}>{typeIcon}</div>
                      <div>
                        <Text strong style={{ fontSize: 13.5, display: 'block' }}>
                          {item.orderIndex}. {item.lessonTitle}
                        </Text>

                        {item.lessonType === 'video' && (
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {item.lastWatchedPosition > 0
                              ? t('drawer.watchedUpTo', {
                                  value: formatWatchTime(item.lastWatchedPosition),
                                })
                              : t('drawer.notWatched')}
                            {item.durationSeconds > 0
                              ? ` / ${formatWatchTime(item.durationSeconds)}`
                              : ''}
                          </Text>
                        )}

                        {item.lessonType === 'quiz' && (
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {item.quizAttemptsCount > 0
                              ? t('drawer.quizAttempts', {
                                  count: item.quizAttemptsCount,
                                  score: item.quizBestScore,
                                })
                              : t('drawer.noQuizAttempt')}
                          </Text>
                        )}

                        {item.lessonType === 'text' && (
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {t('drawer.textLesson')}
                          </Text>
                        )}
                      </div>
                    </div>

                    {/* Right Status Badge */}
                    <div>
                      {item.lessonType === 'quiz' ? (
                        item.quizAttemptsCount === 0 ? (
                          <Tag
                            icon={<CircleMinusIcon />}
                            style={{
                              margin: 0,
                              borderRadius: 9999,
                              color: token.colorTextSecondary,
                            }}
                          >
                            {t('drawer.notAttempted')}
                          </Tag>
                        ) : item.quizPassed ? (
                          <Tag
                            icon={<CircleCheckIcon />}
                            style={{
                              margin: 0,
                              borderRadius: 9999,
                              fontWeight: 600,
                              backgroundColor: 'var(--c-success-bg)',
                              borderColor: 'var(--c-success-border)',
                              color: 'var(--c-success-text)',
                            }}
                          >
                            {t('drawer.passed', { score: item.quizBestScore })}
                          </Tag>
                        ) : (
                          <Tag
                            icon={<CircleXIcon />}
                            style={{
                              margin: 0,
                              borderRadius: 9999,
                              fontWeight: 600,
                              backgroundColor: 'var(--c-danger-bg)',
                              borderColor: 'var(--c-danger-border)',
                              color: 'var(--c-danger-text)',
                            }}
                          >
                            {t('drawer.failed', { score: item.quizBestScore })}
                          </Tag>
                        )
                      ) : item.isCompleted ? (
                        <Tag
                          icon={<CircleCheckIcon />}
                          style={{
                            margin: 0,
                            borderRadius: 9999,
                            fontWeight: 600,
                            backgroundColor: 'var(--c-success-bg)',
                            borderColor: 'var(--c-success-border)',
                            color: 'var(--c-success-text)',
                          }}
                        >
                          {t('status.completed')}
                        </Tag>
                      ) : item.lastWatchedPosition > 0 ? (
                        <Tag
                          icon={<ClockIcon />}
                          style={{
                            margin: 0,
                            borderRadius: 9999,
                            fontWeight: 600,
                            backgroundColor: 'var(--c-warning-bg)',
                            borderColor: 'var(--c-warning-border)',
                            color: 'var(--c-warning-text)',
                          }}
                        >
                          {t('status.inProgress')}
                        </Tag>
                      ) : (
                        <Tag
                          icon={<CircleMinusIcon />}
                          style={{
                            margin: 0,
                            borderRadius: 9999,
                            color: token.colorTextSecondary,
                          }}
                        >
                          {t('status.notStarted')}
                        </Tag>
                      )}
                    </div>
                  </div>
                );
              })}
            </Card>
          ))
        )}
      </Space>
    </Drawer>
  );
};

