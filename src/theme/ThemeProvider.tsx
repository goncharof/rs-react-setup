import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { safeLocalStorage } from '../utils/storage';
import { THEME_STORAGE_KEY, ThemeContext } from './themeContext';
import type { Theme } from './themeContext';

function readInitialTheme(): Theme {
  const stored = safeLocalStorage.getItem(THEME_STORAGE_KEY);
  if (stored === 'light' || stored === 'dark') {
    return stored;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(readInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    return () => {
      delete root.dataset.theme;
    };
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      toggleTheme: () => {
        const next = theme === 'dark' ? 'light' : 'dark';
        setTheme(next);
        safeLocalStorage.setItem(THEME_STORAGE_KEY, next);
      },
    }),
    [theme],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}
