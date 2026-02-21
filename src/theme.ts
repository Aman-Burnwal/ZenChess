// ─── UI Color Token System ───────────────────────────────────────────────────
// Each UI theme provides a complete surface/text/border/accent token set.
// Board square colors mirror the piece themes (classic/midnight/forest).

export interface UiThemeTokens {
  id: string;
  /** Human-readable label shown in theme selector */
  label: string;
  emoji: string;
  // Surfaces
  bg: string;
  bgElevated: string;
  card: string;
  // Text
  text: string;
  textMuted: string;
  // Structural
  border: string;
  // Accent (interactive highlights, live indicator, etc.)
  accent: string;
  accentText: string;
  // Board squares
  boardLight: string;
  boardDark: string;
  // Buttons (primary CTA)
  buttonBg: string;
  buttonText: string;
  // Success / warning tints (for game state banners)
  success: string;
  warning: string;
}

export const UI_THEMES: UiThemeTokens[] = [
  {
    id: 'classic',
    label: 'Classic',
    emoji: '♟',
    bg: '#FAF6EF',
    bgElevated: '#FFFFFF',
    card: '#F5F0E8',
    text: '#2D3142',
    textMuted: '#6B7280',
    border: '#E5DFD5',
    accent: '#4ECDC4',
    accentText: '#FFFFFF',
    boardLight: '#EBE3D5',
    boardDark: '#7A8C9E',
    buttonBg: '#2D3142',
    buttonText: '#FAF6EF',
    success: '#4ECDC4',
    warning: '#FFE66D',
  },
  {
    id: 'midnight',
    label: 'Midnight',
    emoji: '🌙',
    bg: '#0F0F23',
    bgElevated: '#1A1A3E',
    card: '#1E1B4B',
    text: '#E0E7FF',
    textMuted: '#8B93C4',
    border: '#2D2B6A',
    accent: '#818CF8',
    accentText: '#0F0F23',
    boardLight: '#C7D2FE',
    boardDark: '#3730A3',
    buttonBg: '#818CF8',
    buttonText: '#0F0F23',
    success: '#6EE7B7',
    warning: '#FCD34D',
  },
  {
    id: 'forest',
    label: 'Forest',
    emoji: '🌲',
    bg: '#F0FDF4',
    bgElevated: '#FFFFFF',
    card: '#DCFCE7',
    text: '#064E3B',
    textMuted: '#6B7280',
    border: '#A7F3D0',
    accent: '#059669',
    accentText: '#FFFFFF',
    boardLight: '#D1FAE5',
    boardDark: '#065F46',
    buttonBg: '#064E3B',
    buttonText: '#F0FDF4',
    success: '#059669',
    warning: '#F59E0B',
  },
];

export const getUiThemeById = (id: string): UiThemeTokens =>
  UI_THEMES.find(t => t.id === id) ?? UI_THEMES[0];

// ─── Base design tokens (layout, spacing, radius, shadows) ───────────────────

export const colors = {
  primary: {
    cream: '#F5F0E8',
    slate: '#2D3142',
  },
  background: {
    cream: '#FAF6EF',
    white: '#FFFFFF',
  },
  text: {
    slate: '#2D3142',
    cream: '#F5F0E8',
    muted: '#6B7280',
  },
  border: {
    slate: '#2D3142',
    cream: '#E5DFD5',
  },
  accent: {
    coral: '#FF6B6B',
    teal: '#4ECDC4',
    yellow: '#FFE66D',
  },
  status: {
    error: '#EF4444',
    errorBg: '#FEE2E2',
    errorText: '#B91C1C',
  },
};

export const typography = {
  fontFamily: {
    /** Heading font — requires Cinzel.ttf bundled in /assets/fonts/ */
    heading: 'Cinzel',
    /** Body font — requires Manrope.ttf bundled; falls back to system sans */
    body: 'Manrope',
    regular: 'System',
    medium: 'System',
    semiBold: 'System',
    bold: 'System',
    mono: 'monospace' as const,
  },
  fontSize: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
  },
  fontWeight: {
    regular: '400' as const,
    medium: '500' as const,
    semiBold: '600' as const,
    bold: '700' as const,
  },
};

export const spacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 24,
  6: 32,
  // Legacy aliases kept for existing components
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
};

export const shadows = {
  none: {},
  sm: {
    shadowColor: '#2D3142',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  md: {
    shadowColor: '#2D3142',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  lg: {
    shadowColor: '#2D3142',
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  /** Soft floating shadow for panels/cards */
  soft: {
    shadowColor: '#2D3142',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  /** Medium depth for board shell */
  board: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 10,
  },
};

export const borderRadius = {
  none: 0,
  sm: 8,   // --radius-sm
  md: 12,  // --radius-md
  lg: 16,  // --radius-lg
  xl: 20,
  '2xl': 24,
  full: 9999,
};

export const minTouchSize = 44;
export const hitSlop = { top: 12, bottom: 12, left: 12, right: 12 };

export const theme = {
  colors,
  typography,
  spacing,
  shadows,
  borderRadius,
  minTouchSize,
  hitSlop,
};

export type Theme = typeof theme;
