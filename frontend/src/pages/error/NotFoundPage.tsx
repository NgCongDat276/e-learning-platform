import React from 'react';
import { Link } from 'react-router-dom';
import { Button, Result } from 'antd';
import { useTranslation } from 'react-i18next';

export const NotFoundPage: React.FC = () => {
  const { t } = useTranslation('layout');

  return (
    <div style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 24px' }}>
      <Result
        status="404"
        title="404"
        subTitle={t('notFound.message')}
        extra={
          <Link to="/">
            <Button type="primary" size="large">
              {t('backToHome')}
            </Button>
          </Link>
        }
      />
    </div>
  );
};
