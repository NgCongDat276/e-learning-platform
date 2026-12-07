import React from 'react';
import { Typography } from 'antd';
import { ClockCircleOutlined } from '@ant-design/icons';
import type { QuizTimerProps } from './types';

const { Text } = Typography;

export const QuizTimer: React.FC<QuizTimerProps> = ({ remainingSeconds, formatTime }) => {
  if (remainingSeconds === null) return null;

  const isUrgent = remainingSeconds < 120;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 14px',
        borderRadius: 9999,
        backgroundColor: isUrgent ? 'var(--c-danger-bg)' : 'var(--c-success-bg)',
        border: `1px solid ${isUrgent ? 'var(--c-danger-border)' : 'var(--c-success-border)'}`,
      }}
    >
      <ClockCircleOutlined
        style={{
          color: isUrgent ? 'var(--c-danger-text)' : 'var(--c-success-text)',
          fontSize: 16,
        }}
      />
      <Text
        strong
        style={{
          fontSize: 16,
          fontFamily: 'monospace',
          color: isUrgent ? 'var(--c-danger-text)' : 'var(--c-success-text)',
        }}
      >
        {formatTime(remainingSeconds)}
      </Text>
    </div>
  );
};
