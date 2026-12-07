import React from 'react';
import {
  Typography,
  Button,
  Tag,
  Radio,
  Checkbox,
  Space,
  Popconfirm,
  theme,
} from 'antd';
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import type { QuizTakingProps } from './types';
import { QuizTimer } from './QuizTimer';
import { QuizQuestionGrid } from './QuizQuestionGrid';

const { Title, Text } = Typography;

export const QuizTaking: React.FC<QuizTakingProps> = ({
  activeAttempt,
  currentQuestionIndex,
  selectedAnswers,
  remainingSeconds,
  submitting,
  answeredCount,
  formatTime,
  onSelectOption,
  onQuestionIndexChange,
  onSubmitQuiz,
}) => {
  const { t } = useTranslation('learning');
  const { token } = theme.useToken();

  const questions = activeAttempt.questions;
  const currentQ = questions[currentQuestionIndex];
  const isSingle = currentQ.question_type === 'single_choice';
  const currentSelected = selectedAnswers[currentQ.id] || [];
  const isLastQuestion = currentQuestionIndex === questions.length - 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Sticky Header Bar: Timer & Quick Progress */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          backgroundColor: token.colorBgContainer,
          border: `1px solid ${token.colorBorder}`,
          borderRadius: 8,
          padding: '16px 24px',
          boxShadow: 'var(--shadow-hard)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        {/* Left: Progress info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Text strong style={{ fontSize: 16 }}>
            {t('quiz.taking.questionProgress', { current: currentQuestionIndex + 1, total: questions.length })}
          </Text>
          <Tag
            style={{
              borderRadius: 9999,
              fontWeight: 700,
              backgroundColor: answeredCount === questions.length ? 'var(--c-success-bg)' : 'var(--c-surface-alt)',
              color: answeredCount === questions.length ? 'var(--c-success-text)' : 'var(--c-text-muted)',
              border: 'none',
            }}
          >
            {t('quiz.taking.answered', { answered: answeredCount, total: questions.length })}
          </Tag>
        </div>

        {/* Right: Countdown Timer */}
        <QuizTimer remainingSeconds={remainingSeconds} formatTime={formatTime} />
      </div>

      {/* Main Question Workspace */}
      <div
        style={{
          backgroundColor: token.colorBgContainer,
          border: `1px solid ${token.colorBorder}`,
          borderRadius: 8,
          padding: '32px 36px',
          boxShadow: 'var(--shadow-hard)',
        }}
      >
        {/* Question Meta Badge */}
        <Space size="small" style={{ marginBottom: 12 }}>
          <Tag
            style={{
              borderRadius: 9999,
              fontWeight: 700,
              backgroundColor: isSingle ? 'var(--c-info-bg)' : 'var(--c-purple-bg)',
              color: isSingle ? 'var(--c-info-text)' : 'var(--c-purple-text)',
              border: `1px solid ${isSingle ? 'var(--c-info-border)' : 'var(--c-purple-border)'}`,
            }}
          >
            {isSingle ? t('quiz.taking.singleChoice') : t('quiz.taking.multipleChoice')}
          </Tag>
          <Tag style={{ borderRadius: 9999, fontWeight: 700 }}>
            {t('quiz.taking.points', { count: currentQ.points })}
          </Tag>
        </Space>

        {/* Question Text */}
        <Title
          level={3}
          style={{
            margin: '0 0 28px 0',
            fontSize: 20,
            lineHeight: 1.5,
            color: token.colorText,
          }}
        >
          {currentQ.content}
        </Title>

        {/* Options Choice List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {currentQ.options.map((opt) => {
            const isChecked = currentSelected.includes(opt.id);

            return (
              <div
                key={opt.id}
                onClick={() => onSelectOption(currentQ.id, opt.id, isSingle)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  padding: '16px 20px',
                  borderRadius: 6,
                  border: `1.5px solid ${isChecked ? 'var(--c-text)' : token.colorBorder}`,
                  backgroundColor: isChecked ? 'var(--c-success-bg)' : token.colorBgContainer,
                  boxShadow: isChecked ? 'var(--shadow-hard)' : 'none',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {isSingle ? (
                  <Radio checked={isChecked} style={{ pointerEvents: 'none' }} />
                ) : (
                  <Checkbox checked={isChecked} style={{ pointerEvents: 'none' }} />
                )}
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: isChecked ? 600 : 400,
                    color: token.colorText,
                    userSelect: 'none',
                  }}
                >
                  {opt.content}
                </Text>
              </div>
            );
          })}
        </div>

        {/* Bottom Actions Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 36,
            paddingTop: 24,
            borderTop: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          <Button
            disabled={currentQuestionIndex === 0}
            icon={<ArrowLeftOutlined />}
            onClick={() => onQuestionIndexChange((prev) => prev - 1)}
            style={{ borderRadius: 4, fontWeight: 600 }}
          >
            {t('common:actions.previous')}
          </Button>

          <Space size="middle">
            {!isLastQuestion ? (
              <Button
                type="default"
                onClick={() => onQuestionIndexChange((prev) => prev + 1)}
                style={{
                  borderRadius: 4,
                  fontWeight: 700,
                }}
              >
                {t('common:actions.next')} <ArrowRightOutlined />
              </Button>
            ) : null}

            {/* Submit Quiz with Confirmation */}
            <Popconfirm
              title={t('quiz.taking.submitTitle')}
              description={
                answeredCount < questions.length
                  ? t('quiz.taking.submitUnanswered', { answered: answeredCount, total: questions.length })
                  : t('quiz.taking.submitConfirm')
              }
              onConfirm={() => void onSubmitQuiz()}
              okText={t('quiz.taking.submitOk')}
              cancelText={t('quiz.taking.submitCancel')}
              okButtonProps={{
                style: {
                  backgroundColor: token.colorPrimary,
                  color: 'var(--c-ink-fixed)',
                  fontWeight: 700,
                  borderColor: 'var(--c-text)',
                },
              }}
            >
              <Button
                type="primary"
                loading={submitting}
                style={{
                  borderRadius: 4,
                  fontWeight: 700,
                  backgroundColor: token.colorPrimary,
                  color: 'var(--c-ink-fixed)',
                  borderColor: 'var(--c-text)',
                  boxShadow: 'var(--shadow-hard)',
                }}
              >
                {t('quiz.taking.submit')}
              </Button>
            </Popconfirm>
          </Space>
        </div>
      </div>

      {/* Quick Question Navigation Palette */}
      <QuizQuestionGrid
        totalQuestions={questions.length}
        questionIds={questions.map((q) => q.id)}
        currentQuestionIndex={currentQuestionIndex}
        selectedAnswers={selectedAnswers}
        onSelectQuestion={(idx) => onQuestionIndexChange(idx)}
      />
    </div>
  );
};
