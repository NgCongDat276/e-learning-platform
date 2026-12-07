import React from 'react';
import { Typography, theme } from 'antd';
import { CircleHelpIcon } from "../../../../components/icons";
import { useTranslation } from 'react-i18next';

const { Title, Paragraph } = Typography;

export const QuizNotConfigured: React.FC = () => {
  const { t } = useTranslation('learning');
  const { token } = theme.useToken();

  return (
    <div
      style={{
        backgroundColor: token.colorBgContainer,
        border: `1px solid ${token.colorBorder}`,
        borderRadius: 8,
        padding: '40px 32px',
        textAlign: 'center',
        boxShadow: 'var(--shadow-hard)',
        marginBottom: 24,
      }}
    >
      <CircleHelpIcon
        style={{
          fontSize: 44,
          color: 'var(--c-warning-text)',
          marginBottom: 16,
        }}
      />
      <Title level={3} style={{ margin: '0 0 10px 0', fontSize: 22 }}>
        {t('quiz.notConfigured.title')}
      </Title>
      <Paragraph
        type="secondary"
        style={{ maxWidth: 560, margin: '0 auto', fontSize: 14, lineHeight: 1.6 }}
      >
        {t('quiz.notConfigured.description')}
      </Paragraph>
    </div>
  );
};
