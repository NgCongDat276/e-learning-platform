import { createContext } from 'react';
import type { ThemeMode } from './themeConfig';

export interface ThemeContextType {
  mode: ThemeMode;
  toggleMode: () => void;
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
