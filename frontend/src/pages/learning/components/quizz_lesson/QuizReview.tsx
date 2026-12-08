import React from 'react';
import { Typography, Button, Tag, Space, theme } from 'antd';
import { CircleXIcon, RotateCwIcon, TrophyIcon } from "../../../../components/icons";
import { useTranslation } from 'react-i18next';
import type { QuizReviewProps } from './types';

const { Title, Text, Paragraph } = Typography;

export const QuizReview: React.FC<QuizReviewProps> = ({
  reviewData,
  studentSummary,
  onBackToOverview,
  onStartAttempt,
}) => {
  const { t } = useTranslation('learning');
  const { token } = theme.useToken();
  const isPassed = reviewData.is_passed;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Result Header Hero Card */}
      <div
        style={{
          backgroundColor: token.colorBgContainer,
          border: `1px solid ${token.colorBorder}`,
          borderRadius: 8,
          padding: '36px 32px',
          textAlign: 'center',
          boxShadow: 'var(--shadow-hard)',
        }}
      >
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            backgroundColor: isPassed ? 'var(--c-success-bg)' : 'var(--c-danger-bg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px auto',
            border: `2px solid ${isPassed ? 'var(--c-success-border)' : 'var(--c-danger-border)'}`,
          }}
        >
          {isPassed ? (
            <TrophyIcon style={{ fontSize: 32, color: '#16a34a' }} />
          ) : (
            <CircleXIcon style={{ fontSize: 32, color: '#dc2626' }} />
          )}
        </div>

        <Title level={2} style={{ margin: '0 0 6px 0', fontSize: 26 }}>
          {isPassed ? t('quiz.review.passedTitle') : t('quiz.review.failedTitle')}
        </Title>

        <Paragraph
          type="secondary"
          style={{ maxWidth: 520, margin: '0 auto 24px auto', fontSize: 15 }}
        >
          {isPassed
            ? t('quiz.review.passedDescription')
            : t('quiz.review.failedDescription')}
        </Paragraph>

        {/* Large Score Metric */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'baseline',
            gap: 8,
            padding: '12px 28px',
            borderRadius: 8,
            backgroundColor: isPassed ? 'var(--c-success-bg)' : 'var(--c-danger-bg)',
            border: `1px solid ${isPassed ? 'var(--c-success-border)' : 'var(--c-danger-border)'}`,
            marginBottom: 24,
          }}
        >
          <Text
            style={{
              fontSize: 48,
              fontWeight: 800,
              color: isPassed ? 'var(--c-success-text)' : 'var(--c-danger-text)',
              lineHeight: 1,
            }}
          >
            {reviewData.score}%
          </Text>
          <Text type="secondary" style={{ fontSize: 15 }}>
            {t('quiz.review.passingBenchmark', { score: reviewData.passing_score })}
          </Text>
        </div>

        <div>
          <Space size="middle">
            <Button
              size="large"
              onClick={() => void onBackToOverview()}
              style={{ borderRadius: 4, fontWeight: 600 }}
            >
              {t('quiz.review.backToHub')}
            </Button>

            {studentSummary?.can_attempt && (
              <Button
                type="primary"
                size="large"
                icon={<RotateCwIcon />}
                onClick={() => void onStartAttempt()}
                style={{
                  borderRadius: 4,
                  fontWeight: 700,
                  backgroundColor: token.colorPrimary,
                  color: 'var(--c-ink-fixed)',
                  borderColor: 'var(--c-text)',
                  boxShadow: 'var(--shadow-hard)',
                }}
              >
                {t('quiz.review.retake')}
              </Button>
            )}
          </Space>
        </div>
      </div>

      {/* Question-by-Question Review Breakdown */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Title level={4} style={{ margin: '8px 0', fontSize: 18 }}>
          {t('quiz.review.breakdownTitle')}
        </Title>

        {reviewData.questions.map((q, qIndex) => {
          const isCorrect = q.is_correct;

          return (
            <div
              key={q.id}
              style={{
                backgroundColor: token.colorBgContainer,
                border: `1px solid ${isCorrect ? 'var(--c-success-border)' : 'var(--c-danger-border)'}`,
                borderLeft: `6px solid ${isCorrect ? '#16a34a' : '#dc2626'}`,
                borderRadius: 8,
                padding: '24px 28px',
                boxShadow: '1px 1px 0px 0px var(--c-shadow)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                }}
              >
                <Space size="small">
                  <Text strong style={{ fontSize: 15 }}>
                    {t('quiz.review.question', { number: qIndex + 1 })}
                  </Text>
                  <Tag
                    color={isCorrect ? 'success' : 'error'}
                    style={{ borderRadius: 9999, fontWeight: 700 }}
                  >
                    {isCorrect ? t('quiz.review.correct') : t('quiz.review.incorrect')}
                  </Tag>
                </Space>

                <Text type="secondary" style={{ fontSize: 13, fontWeight: 600 }}>
                  {t('quiz.review.earned', { earned: q.points_earned, count: q.points_snapshot ?? q.points })}
                </Text>
              </div>

              <Paragraph style={{ fontSize: 16, fontWeight: 600, marginBottom: 18 }}>
                {q.content}
              </Paragraph>

              {/* Options Review */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {q.options.map((opt) => {
                  const isSelected = opt.is_selected;
                  const isKeyAnswer = opt.is_correct;

                  let bg = token.colorBgLayout;
                  let borderColor = token.colorBorderSecondary;
                  let indicator = null;

                  // With the key revealed, judge each picked option on its own (multiple-choice can be half right).
                  const selectedIsRight = reviewData.show_correct_answers ? isKeyAnswer : isCorrect;

                  if (isSelected && selectedIsRight) {
                    bg = 'var(--c-success-bg)';
                    borderColor = 'var(--c-success-border)';
                    indicator = (
                      <Tag color="success" style={{ borderRadius: 4, fontWeight: 700 }}>
                        {t('quiz.review.yourCorrectAnswer')}
                      </Tag>
                    );
                  } else if (isSelected && !selectedIsRight) {
                    bg = 'var(--c-danger-bg)';
                    borderColor = 'var(--c-danger-border)';
                    indicator = (
                      <Tag color="error" style={{ borderRadius: 4, fontWeight: 700 }}>
                        {t('quiz.review.yourSelection')}
                      </Tag>
                    );
                  } else if (isKeyAnswer && reviewData.show_correct_answers) {
                    bg = 'var(--c-success-bg)';
                    borderColor = 'var(--c-success-border)';
                    indicator = (
                      <Tag color="cyan" style={{ borderRadius: 4, fontWeight: 700 }}>
                        {t('quiz.review.correctAnswer')}
                      </Tag>
                    );
                  }

                  return (
                    <div
                      key={opt.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 18px',
                        borderRadius: 6,
                        backgroundColor: bg,
                        border: `1px solid ${borderColor}`,
                      }}
                    >
                      <Text style={{ fontSize: 14 }}>{opt.content}</Text>
                      {indicator}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
