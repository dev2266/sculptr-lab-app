import React, { createContext, useContext, useEffect, useState } from 'react';
import { dbService } from '../lib/db';
import { PROTEIN_GRAMS_PER_KG } from '../lib/calculations';

type Theme = 'light' | 'dark' | 'system';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>('system');

  useEffect(() => {
    let active = true;
    const loadTheme = async () => {
      try {
        const settings = await dbService.getSettings();
        if (active && settings?.theme) {
          setThemeState(settings.theme as Theme);
        }
      } catch {
        // ignore storage errors on boot; keep default theme
      }
    };
    loadTheme();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');

    if (theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      root.classList.add(systemTheme);
    } else {
      root.classList.add(theme);
    }
  }, [theme]);

  const setTheme = async (newTheme: Theme) => {
    setThemeState(newTheme);
    const settings = await dbService.getSettings() || {
      targetProteinPerKg: PROTEIN_GRAMS_PER_KG,
      targetSleepHours: 8,
      isEncrypted: true,
      hasICloudSync: false,
      activeSplit: [],
      customSplits: {}
    };
    await dbService.saveSettings({ ...settings, theme: newTheme });
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
};
