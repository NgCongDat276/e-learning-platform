import React from 'react';
import { Button } from 'antd';
import { MoonIcon, SunIcon } from "./icons";
import { useTranslation } from 'react-i18next';
import { useThemeMode } from '../theme/useThemeMode';

export const ThemeToggle: React.FC = () => {
  const { t } = useTranslation();
  const { mode, toggleMode } = useThemeMode();
  const isDark = mode === 'dark';

  return (
    <Button
      type="text"
      aria-label={t(isDark ? 'theme.switchToLight' : 'theme.switchToDark')}
      title={t(isDark ? 'theme.switchToLight' : 'theme.switchToDark')}
      icon={isDark ? <SunIcon /> : <MoonIcon />}
      onClick={toggleMode}
    />
  );
};
