import React from 'react';
import { Typography, theme } from 'antd';
import { useTranslation } from 'react-i18next';
import { ZapIcon } from '../../../../components/icons';

const { Text } = Typography;

interface SuggestedPromptsProps {
  questions: string[];
  disabled?: boolean;
  onSelect: (question: string) => void;
}

export const SuggestedPrompts: React.FC<SuggestedPromptsProps> = ({
  questions,
  disabled = false,
  onSelect,
}) => {
  const { t } = useTranslation('learning');
  const { token } = theme.useToken();

  if (questions.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <Text
        type="secondary"
        style={{
          fontSize: 12,
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <ZapIcon style={{ color: 'var(--c-success-text)' }} />
        {t('aiTutor.suggestedTitle')}
      </Text>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {questions.map((question, idx) => (
          <button
            key={idx}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(question)}
            style={{
              textAlign: 'left',
              padding: '8px 12px',
              borderRadius: 6,
              border: `1px solid ${token.colorBorder}`,
              backgroundColor: token.colorBgContainer,
              color: token.colorText,
              fontSize: 12.5,
              lineHeight: 1.45,
              fontWeight: 500,
              cursor: disabled ? 'not-allowed' : 'pointer',
              transition: 'border-color 0.15s ease, transform 0.1s ease',
              boxShadow: '1px 1px 0px 0px var(--c-shadow)',
            }}
          >
            {question}
          </button>
        ))}
      </div>
    </div>
  );
};
