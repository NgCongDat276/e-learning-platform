import React from 'react';
import { useTranslation } from 'react-i18next';

/** First tab stop on a page; jumps keyboard users past the header to #main-content. */
export const SkipLink: React.FC = () => {
  const { t } = useTranslation('common');
  return (
    <a className="skip-link" href="#main-content">
      {t('skipToContent')}
    </a>
  );
};
