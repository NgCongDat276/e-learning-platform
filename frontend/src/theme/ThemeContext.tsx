import React, { useEffect, useMemo, useState } from 'react';
import { ThemeContext } from './theme.context';
import type { ThemeMode } from './themeConfig';

const STORAGE_KEY = 'theme';

const readSavedMode = (): ThemeMode =>
  localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<ThemeMode>(readSavedMode);

  useEffect(() => {
    document.documentElement.dataset.theme = mode;
    localStorage.setItem(STORAGE_KEY, mode);
  }, [mode]);

  const value = useMemo(
    () => ({ mode, toggleMode: () => setMode((current) => (current === 'dark' ? 'light' : 'dark')) }),
    [mode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
