import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('smartlearn_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('smartlearn_theme', theme);
  }, [theme]);

  const toggleTheme = async () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    if (localStorage.getItem('smartlearn_token')) {
      try {
        await api.put('/auth/settings', { theme: nextTheme });
      } catch {
        // Ignore network errors during background preference sync
      }
    }
  };

  const applyTheme = async (targetTheme) => {
    if (targetTheme !== 'light' && targetTheme !== 'dark') return;
    setTheme(targetTheme);
    if (localStorage.getItem('smartlearn_token')) {
      try {
        await api.put('/auth/settings', { theme: targetTheme });
      } catch {
        // Ignore
      }
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, isDark: theme === 'dark', toggleTheme, applyTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
