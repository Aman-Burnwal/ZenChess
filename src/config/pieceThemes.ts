/**
 * pieceThemes.ts
 * Piece + board colour theme descriptors.
 * The first theme is always free; the rest require supporter_unlock.
 *
 * "Downloaded on-demand": the colour values are tiny (< 1 KB) and gated at
 * runtime.  If you later add remote SVG assets, add a `remoteAssetUrl` field
 * and fetch it lazily when the supporter first selects the theme.
 */

export interface PieceTheme {
  id: string;
  name: string;
  emoji: string;
  /** Hex colour painted on "light" (white-side) SVG pieces */
  lightPieceColor: string;
  /** Hex colour painted on "dark" (black-side) SVG pieces */
  darkPieceColor: string;
  /** Light board square colour */
  boardLightColor: string;
  /** Dark board square colour */
  boardDarkColor: string;
  /** True = only available after supporter_unlock */
  requiresSupporter: boolean;
}

export const PIECE_THEMES: PieceTheme[] = [
  {
    id: 'classic',
    name: 'Classic',
    emoji: '♟',
    lightPieceColor: '#FAF7F2',
    darkPieceColor: '#2B2E3D',
    boardLightColor: '#FFFFFF', // White
    boardDarkColor: '#000000',  // Black
    requiresSupporter: false,
  },
  {
    id: 'midnight',
    name: 'Midnight',
    emoji: '🌙',
    lightPieceColor: '#E0E7FF',
    darkPieceColor: '#1E1B4B',
    boardLightColor: '#C7D2FE',
    boardDarkColor: '#3730A3',
    requiresSupporter: true,
  },
  {
    id: 'forest',
    name: 'Forest',
    emoji: '🌲',
    lightPieceColor: '#ECFDF5',
    darkPieceColor: '#064E3B',
    boardLightColor: '#D1FAE5',
    boardDarkColor: '#065F46',
    requiresSupporter: true,
  },
];

export const DEFAULT_THEME_ID = 'classic';

export const getThemeById = (id: string): PieceTheme =>
  PIECE_THEMES.find(t => t.id === id) ?? PIECE_THEMES[0];
