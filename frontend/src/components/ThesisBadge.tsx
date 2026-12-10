import React from 'react';
import { useTranslation } from 'react-i18next';

/** Small credit block for the graduation project: HUST logo plus two short lines. */
export const ThesisBadge: React.FC = () => {
  const { t } = useTranslation('common');
  return (
    <div className="thesis-badge">
      <img src="/hust-logo.svg" alt={t('thesis.university')} title={t('thesis.university')} height={18} />
      <span className="thesis-badge-divider" aria-hidden />
      <span className="thesis-badge-text">
        <strong>{t('thesis.title')}</strong>
        <span>{t('thesis.author')}</span>
      </span>
    </div>
  );
};
