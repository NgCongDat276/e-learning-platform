import React from 'react';
import { Segmented } from 'antd';
import { useTranslation } from 'react-i18next';
import type { AppLanguage } from '../i18n';

const OPTIONS: { label: string; value: AppLanguage }[] = [
  { label: 'VI', value: 'vi' },
  { label: 'EN', value: 'en' },
];

export const LanguageSwitcher: React.FC = () => {
  const { i18n, t } = useTranslation();

  const handleChange = (value: AppLanguage) => {
    void i18n.changeLanguage(value);
  };

  return (
    <Segmented
      size="small"
      aria-label={t('language.label')}
      options={OPTIONS}
      value={i18n.language === 'en' ? 'en' : 'vi'}
      onChange={handleChange}
    />
  );
};
