export const SPACING = {
  s1: 4,
  s2: 8,
  s3: 12,
  s4: 16,
  s5: 20,
  s6: 24,
  s8: 32,
  s10: 40,
  s12: 48,
  touchTargetMin: 44,
} as const;

export const RADIUS = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const BORDER_WIDTH = {
  none: 0,
  thin: 1,
  thick: 2,
  chunky: 3,
} as const;

export const ICON_SIZE = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
  hero: 40,
} as const;

export const COMPONENT_SIZE = {
  cardMaxWidth: 480,
  emblemHalo: 80,
  emblemBadge: 60,
  emblemMiniBadge: 22,
  hexTileHero: 84,
  starLarge: 26,
  starHero: 38,
  statTileMinWidth: 112,
  progressTrackHeight: 8,
  progressDot: 10,
  modeDot: 8,
  footerSeparatorDot: 4,
  confettiDotSm: 6,
  confettiDotMd: 10,
  tipIconBadge: 28,
  dividerHeight: 1,
} as const;

export const TINT_RATIO = {
  subtle: 0.1,
  soft: 0.16,
  medium: 0.24,
  strong: 0.35,
} as const;

export const LETTER_SPACING = {
  none: 0,
  overline: 0.5,
  wide: 1,
} as const;

export const BRAND_COLOR = {
  suiteMark: '#0891B2',
} as const;

export const MODE_PALETTE = {
  cyan: '#0891B2',
  blue: '#2563EB',
  emerald: '#059669',
  violet: '#7C3AED',
  amber: '#D97706',
  rose: '#E11D48',
} as const;

export type ButtonSize = 's' | 'm' | 'l';

export interface ButtonSizeMetrics {
  readonly minHeight: number;
  readonly minAllowedHeight: number;
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly paddingHorizontal: number;
  readonly paddingVertical: number;
  readonly iconSize: number;
  readonly gap: number;
  readonly hitSlop?: number;
}

export const BUTTON_SIZES: Readonly<Record<ButtonSize, ButtonSizeMetrics>> = {
  s: {
    minHeight: 34,
    minAllowedHeight: 30,
    fontSize: 12,
    lineHeight: 16,
    paddingHorizontal: SPACING.s3,
    paddingVertical: 6,
    iconSize: 14,
    gap: 6,
    hitSlop: 8,
  },
  m: {
    minHeight: SPACING.touchTargetMin,
    minAllowedHeight: SPACING.touchTargetMin,
    fontSize: 14,
    lineHeight: 20,
    paddingHorizontal: SPACING.s4,
    paddingVertical: 10,
    iconSize: 16,
    gap: SPACING.s2,
  },
  l: {
    minHeight: 48,
    minAllowedHeight: SPACING.touchTargetMin,
    fontSize: 17,
    lineHeight: 22,
    paddingHorizontal: SPACING.s5,
    paddingVertical: SPACING.s3,
    iconSize: 14,
    gap: SPACING.s2,
  },
} as const;

export function scaleButtonSize(size: ButtonSize, fontScale = 1): ButtonSizeMetrics {
  const base = BUTTON_SIZES[size];

  return {
    minHeight: Math.max(base.minAllowedHeight, Math.round(base.minHeight * fontScale)),
    minAllowedHeight: base.minAllowedHeight,
    fontSize: Math.round(base.fontSize * fontScale),
    lineHeight: Math.round(base.lineHeight * fontScale),
    paddingHorizontal: Math.round(base.paddingHorizontal * fontScale),
    paddingVertical: Math.round(base.paddingVertical * fontScale),
    iconSize: Math.round(base.iconSize * fontScale),
    gap: base.gap,
    ...(base.hitSlop !== undefined ? { hitSlop: base.hitSlop } : {}),
  };
}

/** Soft-press and selection motion (ms). Skip non-essential motion when reduced-motion is on. */
export const MOTION = {
  pressMs: 160,
  selectionMs: 280,
} as const;

export const TYPOGRAPHY = {
  scoreHero: {
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '800' as const,
  },
  display: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '700' as const,
  },
  title1: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700' as const,
  },
  title2: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600' as const,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600' as const,
  },
  bodyLg: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400' as const,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400' as const,
  },
  bodyMedium: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500' as const,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500' as const,
  },
  overline: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700' as const,
  },
} as const;

export const LIGHT_THEME = {
  bg: '#F6F4ED',
  surface: '#FFFFFF',
  centerSurface: '#151821',
  surfaceSubdued: '#EAE6DB',
  surfaceHover: '#DFD9CC',

  textPrimary: '#1E2229',
  textSecondary: '#636A79',
  textTertiary: '#989EAC',
  textInverse: '#FFFFFF',

  borderDefault: '#DFD9CC',
  borderStrong: '#BEB6A4',

  primary: '#0891B2',
  primaryHover: '#0E7490',
  primaryFg: '#FFFFFF',

  success: '#16A34A',
  danger: '#DC2626',
  warning: '#D97706',
  backdrop: 'rgba(21, 24, 33, 0.55)',
  modeAccents: {
    cyan: '#0891B2',
    blue: '#2563EB',
    emerald: '#059669',
    violet: '#7C3AED',
    amber: '#D97706',
    rose: '#E11D48',
  } as Readonly<Record<string, string>>,

  shadowLow: {
    shadowColor: '#1E2229',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    // Keep Android elevation at 0 so opacity-animated ancestors (MenuScreenShell,
    // ModalDepthStack, AnimatedFade) never render rectangular shadow-box artifacts.
    elevation: 0,
  },
  shadowMedium: {
    shadowColor: '#1E2229',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 0,
  },
  shadowGlowPrimary: {
    shadowColor: '#0891B2',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.20,
    shadowRadius: 10,
    elevation: 0,
  },
  /** Soft-UI emboss for interactive surfaces on cream backgrounds. */
  shadowSoftUp: {
    shadowColor: '#FFFFFF',
    shadowOffset: { width: -2, height: -2 },
    shadowOpacity: 0.7,
    shadowRadius: 6,
    elevation: 0,
  },
} as const;

export const DARK_THEME = {
  bg: '#151821',
  surface: '#222634',
  centerSurface: '#151821',
  surfaceSubdued: '#2C3144',
  surfaceHover: '#373D54',

  textPrimary: '#F3F5F9',
  textSecondary: '#8E96AA',
  textTertiary: '#656D82',
  textInverse: '#151821',

  borderDefault: '#2F354A',
  borderStrong: '#444C68',

  primary: '#0891B2',
  primaryHover: '#22D3EE',
  primaryFg: '#FFFFFF',

  success: '#22C55E',
  danger: '#EF4444',
  warning: '#F59E0B',
  backdrop: 'rgba(10, 12, 18, 0.65)',
  modeAccents: {
    cyan: '#22D3EE',
    blue: '#3B82F6',
    emerald: '#34D399',
    violet: '#A78BFA',
    amber: '#F59E0B',
    rose: '#FB7185',
  } as Readonly<Record<string, string>>,

  shadowLow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.16,
    shadowRadius: 3,
    elevation: 0,
  },
  shadowMedium: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 0,
  },
  shadowGlowPrimary: {
    shadowColor: '#0891B2',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.30,
    shadowRadius: 12,
    elevation: 0,
  },
  shadowSoftUp: {
    shadowColor: '#3A4158',
    shadowOffset: { width: -1, height: -1 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 0,
  },
} as const;

export type Theme = typeof LIGHT_THEME | typeof DARK_THEME;

export function resolveAccentColor(accent: string | undefined, theme: Theme): string {
  if (!accent) return theme.primary;
  if (Object.prototype.hasOwnProperty.call(theme.modeAccents, accent)) {
    return theme.modeAccents[accent];
  }
  return accent;
}
