import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';
import {
  darkColors,
  gradientBrand,
  lightColors,
  radius,
  shadows,
  spacing,
  typography,
  type ThemeColors,
} from './tokens';
import { loadItem, saveItem, STORAGE_KEYS } from '../utils/storage';

export type ThemeMode = 'auto' | 'light' | 'dark';

export interface Theme {
  /** Modo escolhido pela pessoa (auto = segue o sistema). */
  mode: ThemeMode;
  /** Modo efetivo em uso. */
  scheme: 'light' | 'dark';
  isDark: boolean;
  colors: ThemeColors;
  gradientBrand: readonly [string, string];
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  shadows: typeof shadows;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('auto');
  const [loaded, setLoaded] = useState(false);

  // Restaura a preferência salva (sem bloquear a renderização).
  useEffect(() => {
    let active = true;
    loadItem<ThemeMode>(STORAGE_KEYS.TEMA_MODO, 'auto').then((saved) => {
      if (!active) return;
      if (saved === 'light' || saved === 'dark' || saved === 'auto') {
        setModeState(saved);
      }
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    saveItem(STORAGE_KEYS.TEMA_MODO, next);
  }, []);

  const value = useMemo<Theme>(() => {
    const scheme: 'light' | 'dark' =
      mode === 'auto' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

    return {
      mode,
      scheme,
      isDark: scheme === 'dark',
      colors: scheme === 'dark' ? darkColors : lightColors,
      gradientBrand,
      spacing,
      radius,
      typography,
      shadows,
      setMode,
    };
  }, [mode, systemScheme, setMode]);

  // Evita "flash" de tema: enquanto lê a preferência, usa o modo do sistema.
  if (!loaded) {
    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
  }

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme deve ser usado dentro de um ThemeProvider');
  return ctx;
}

export default ThemeProvider;
