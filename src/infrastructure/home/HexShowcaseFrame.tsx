import { useMemo, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { SvgXml } from 'react-native-svg';
import { buildRoundedHexPath } from '../board/BoardViewportMath';
import { HomePreviewVisual, type IHomePreview } from '../home-previews';
import { AnimatedPulse, MOTION_SPRINGS, SwipeableSurface } from '../motion';
import { BORDER_WIDTH, RADIUS, type Theme } from '../theme';
import { ChevronIcon } from '../ui-icons/MenuIcons';
import { withAlpha } from './shared';

export interface ShowcaseFrameRenderProps {
  readonly size: number;
  readonly theme: Theme;
}

export interface ShowcaseFallbackRenderProps {
  readonly size: number;
  readonly color: string;
}

export interface HexShowcaseFrameProps {
  readonly showcaseSize: number;
  readonly arrowButtonSize: number;
  readonly arrowGap: number;
  readonly activePreview: IHomePreview | null;
  readonly pulseKey: string;
  readonly reduceMotion?: boolean;
  readonly totalModes: number;
  readonly prevModeLabel: string;
  readonly nextModeLabel: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onPrevMode: () => void;
  readonly onNextMode: () => void;
  readonly onPressPreview?: () => void;
  readonly frameRenderer?: (props: ShowcaseFrameRenderProps) => ReactNode;
  readonly fallbackPreviewRenderer?: (props: ShowcaseFallbackRenderProps) => ReactNode;
}

const HEX_PATH = buildRoundedHexPath(110, 110, 100);

function buildHexShowcaseFrameSvg(
  fillColor: string,
  axisLineColor: string,
): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 220 220" fill="none">
    <path d="${HEX_PATH}" fill="${fillColor}"/>
    <g stroke="${axisLineColor}" stroke-opacity="0.06" stroke-width="1">
      <line x1="110" y1="28" x2="110" y2="192"/>
      <line x1="38" y1="70" x2="182" y2="150"/>
      <line x1="182" y1="70" x2="38" y2="150"/>
    </g>
  </svg>`;
}

function buildHexShowcaseBorderSvg(
  primaryColor: string,
  highlightColor: string,
): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 220 220" fill="none">
    <defs>
      <linearGradient id="hexBorderGrad" x1="30" y1="20" x2="190" y2="200" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${highlightColor}"/>
        <stop offset="55%" stop-color="${primaryColor}"/>
        <stop offset="100%" stop-color="${highlightColor}"/>
      </linearGradient>
    </defs>
    <path d="${HEX_PATH}" fill="none" stroke="url(#hexBorderGrad)" stroke-width="4" stroke-linejoin="round"/>
  </svg>`;
}

function buildFallbackPreviewSvg(color: string, size: number): string {
  const outerHex = buildRoundedHexPath(32, 32, 24);
  const innerHex = buildRoundedHexPath(32, 32, 14);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none">
    <path d="${outerHex}" fill="${color}" fill-opacity="0.25" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="${innerHex}" fill="${color}"/>
  </svg>`;
}

export function HexShowcaseFrame({
  showcaseSize,
  arrowButtonSize,
  arrowGap,
  activePreview,
  pulseKey,
  reduceMotion,
  totalModes,
  prevModeLabel,
  nextModeLabel,
  theme,
  isDark,
  onPrevMode,
  onNextMode,
  onPressPreview,
  frameRenderer,
  fallbackPreviewRenderer,
}: HexShowcaseFrameProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const frameSvg = useMemo(
    () =>
      buildHexShowcaseFrameSvg(
        theme.centerSurface,
        theme.primaryFg,
      ),
    [theme.centerSurface, theme.primaryFg],
  );
  const borderSvg = useMemo(
    () => buildHexShowcaseBorderSvg(theme.primary, theme.primaryHover),
    [theme.primary, theme.primaryHover],
  );
  const fallbackSize = Math.round(showcaseSize * 0.45);
  const fallbackSvg = useMemo(
    () => buildFallbackPreviewSvg(theme.primary, fallbackSize),
    [theme.primary, fallbackSize],
  );

  const arrowSurface = theme.surface;

  return (
    <View style={[styles.row, { gap: arrowGap }]}>
      {totalModes > 1 ? (
        <Pressable
          testID="home-prev-mode-button"
          accessibilityRole="button"
          accessibilityLabel={prevModeLabel}
          onPress={onPrevMode}
          hitSlop={8}
          style={({ pressed }) => [
            styles.arrowButton,
            {
              width: arrowButtonSize,
              height: arrowButtonSize,
              backgroundColor: arrowSurface,
              borderColor: theme.borderDefault,
            },
            pressed && styles.arrowButtonPressed,
          ]}
        >
          <ChevronIcon direction="left" color={theme.textPrimary} size={18} />
        </Pressable>
      ) : null}

      <SwipeableSurface
        testID="home-hex-showcase"
        enabled={totalModes > 1}
        onSwipeLeft={onNextMode}
        onSwipeRight={onPrevMode}
        style={[
          styles.showcaseContainer,
          { width: showcaseSize, height: showcaseSize },
        ]}
      >
        <View
          pointerEvents="none"
          style={[
            styles.showcaseAura,
            {
              width: showcaseSize * 0.9,
              height: showcaseSize * 0.9,
              borderRadius: (showcaseSize * 0.9) / 2,
              backgroundColor: withAlpha(theme.primary, isDark ? '24' : '18'),
            },
          ]}
        />

        <Pressable
          testID="home-preview-button"
          accessibilityRole="button"
          disabled={!onPressPreview}
          onPress={onPressPreview}
          style={({ pressed }) => [
            styles.previewPressable,
            pressed && Boolean(onPressPreview) && styles.previewPressed,
          ]}
        >
          <AnimatedPulse
            triggerKey={pulseKey}
            spring={MOTION_SPRINGS.corePulse}
            reduceMotion={reduceMotion}
            style={[styles.previewLayer, { width: showcaseSize, height: showcaseSize }]}
          >
            <View pointerEvents="none" style={styles.frameSvgLayer}>
              {frameRenderer ? (
                frameRenderer({ size: showcaseSize, theme })
              ) : (
                <SvgXml xml={frameSvg} width={showcaseSize} height={showcaseSize} />
              )}
            </View>

            <View style={styles.previewContentLayer}>
              {activePreview ? (
                <HomePreviewVisual
                  preview={activePreview}
                  size={showcaseSize}
                  testID="home-center-preview"
                  reduceMotion={reduceMotion}
                />
              ) : fallbackPreviewRenderer ? (
                <View testID="home-center-preview">
                  {fallbackPreviewRenderer({ size: fallbackSize, color: theme.primary })}
                </View>
              ) : (
                <SvgXml
                  xml={fallbackSvg}
                  width={fallbackSize}
                  height={fallbackSize}
                  testID="home-center-preview"
                />
              )}
            </View>

            {!frameRenderer ? (
              <View pointerEvents="none" style={styles.frameBorderOverlay}>
                <SvgXml xml={borderSvg} width={showcaseSize} height={showcaseSize} />
              </View>
            ) : null}
          </AnimatedPulse>
        </Pressable>
      </SwipeableSurface>

      {totalModes > 1 ? (
        <Pressable
          testID="home-next-mode-button"
          accessibilityRole="button"
          accessibilityLabel={nextModeLabel}
          onPress={onNextMode}
          hitSlop={8}
          style={({ pressed }) => [
            styles.arrowButton,
            {
              width: arrowButtonSize,
              height: arrowButtonSize,
              backgroundColor: arrowSurface,
              borderColor: theme.borderDefault,
            },
            pressed && styles.arrowButtonPressed,
          ]}
        >
          <ChevronIcon direction="right" color={theme.textPrimary} size={18} />
        </Pressable>
      ) : null}
    </View>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      width: '100%',
    },
    arrowButton: {
      borderRadius: RADIUS.full,
      borderWidth: BORDER_WIDTH.thin,
      alignItems: 'center',
      justifyContent: 'center',
      ...theme.shadowLow,
    },
    arrowButtonPressed: {
      opacity: 0.85,
      transform: [{ scale: 0.94 }],
    },
    showcaseContainer: {
      position: 'relative',
      alignItems: 'center',
      justifyContent: 'center',
    },
    showcaseAura: {
      position: 'absolute',
    },
    frameSvgLayer: {
      ...StyleSheet.absoluteFill,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1,
    },
    previewContentLayer: {
      position: 'relative',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2,
    },
    frameBorderOverlay: {
      ...StyleSheet.absoluteFill,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 3,
    },
    previewPressable: {
      width: '100%',
      height: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2,
    },
    previewPressed: {
      opacity: 0.9,
      transform: [{ scale: 0.96 }],
    },
    previewLayer: {
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
}
