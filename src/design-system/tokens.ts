/**
 * Tokens do Design System Belle (BELLE_DESIGN_SYSTEM.md, seção 3).
 *
 * Regra: nenhum hex ou tamanho solto dentro de telas/componentes.
 * Tudo aqui é semântico e tem uma variante para o modo claro e outra para o
 * modo escuro. É a única fonte de cor do app: a paleta antiga (src/theme/colors)
 * foi removida — nada deve importar cor de fora daqui.
 */

const lightColorsRaw = {
  background: '#FAF8FF',
  foreground: '#1F1B2E',
  card: '#FFFFFF',
  cardElevated: '#FFFFFF',
  muted: '#F3F0FA',
  mutedForeground: '#6B6580',
  border: '#E7E2F3',
  primary: '#7C3AED',
  primaryPressed: '#6D28D9',
  primaryForeground: '#FFFFFF',
  primarySoft: '#EDE9FE',
  primaryText: '#6D28D9',
  deep: '#4C1D95',
  accent: '#EC4899',
  accentSoft: '#FCE7F3',
  info: '#0EA5E9',
  infoSoft: '#E0F2FE',
  success: '#0D9488',
  successSoft: '#CCFBF1',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  destructive: '#E11D48',
  destructiveSoft: '#FFE4E6',
  ring: '#A78BFA',
} as const;

const darkColorsRaw = {
  background: '#0F0B1A',
  foreground: '#F5F2FF',
  card: '#1A1428',
  cardElevated: '#231B35',
  muted: '#231B35',
  mutedForeground: '#B5ADCB',
  border: '#33294A',
  primary: '#7C3AED',
  primaryPressed: '#6D28D9',
  primaryForeground: '#FFFFFF',
  primarySoft: '#2E2150',
  primaryText: '#A78BFA',
  deep: '#C4B5FD',
  accent: '#F472B6',
  accentSoft: '#3A1A33',
  info: '#38BDF8',
  infoSoft: '#0C2A3D',
  success: '#2DD4BF',
  successSoft: '#0B2F2B',
  warning: '#FBBF24',
  warningSoft: '#3A2A08',
  destructive: '#FB7185',
  destructiveSoft: '#3D1520',
  ring: '#A78BFA',
} as const;

/** Tokens semânticos de cor (mesmas chaves em claro e escuro). */
export type ThemeColors = {
  [K in keyof typeof lightColorsRaw]: string;
};

export const lightColors: ThemeColors = lightColorsRaw;
export const darkColors: ThemeColors = darkColorsRaw;

export type ThemeColorName = keyof ThemeColors;

/** Gradiente da marca: uso restrito (card de resumo, FAB, sucesso). */
export const gradientBrand = ['#7C3AED', '#EC4899'] as const;

/** Grade de espaçamento de 4 (seção 3.4). */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
  giant: 56,
} as const;

/** Raios (seção 3.4). */
export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  full: 999,
} as const;

/** Famílias Nunito carregadas no App.tsx. */
export const fontFamily = {
  regular: 'Nunito_400Regular',
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extrabold: 'Nunito_800ExtraBold',
} as const;

/** Escala tipográfica (seção 3.3). */
export const typography = {
  display: { fontFamily: fontFamily.extrabold, fontSize: 36, lineHeight: 44 },
  numberLg: { fontFamily: fontFamily.extrabold, fontSize: 28, lineHeight: 34 },
  title: { fontFamily: fontFamily.bold, fontSize: 22, lineHeight: 28 },
  subtitle: { fontFamily: fontFamily.bold, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fontFamily.bold, fontSize: 16, lineHeight: 24 },
  caption: { fontFamily: fontFamily.semibold, fontSize: 14, lineHeight: 20 },
  micro: { fontFamily: fontFamily.semibold, fontSize: 12, lineHeight: 16 },
} as const;

/** Elevação (seção 3.4): no modo escuro usamos borda em vez de sombra. */
export const shadows = {
  card: {
    shadowColor: '#4C1D95',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 14,
    elevation: 3,
  },
  elevated: {
    shadowColor: '#4C1D95',
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 18,
    elevation: 5,
  },
} as const;

export const zIndex = {
  base: 0,
  card: 1,
  fab: 10,
  overlay: 20,
  toast: 30,
} as const;

export const tokens = {
  lightColors,
  darkColors,
  gradientBrand,
  spacing,
  radius,
  fontFamily,
  typography,
  shadows,
  zIndex,
};

export default tokens;