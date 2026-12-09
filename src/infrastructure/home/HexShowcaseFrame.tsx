import { memo, useMemo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { buildRoundedHexPath } from '../board/BoardViewportMath';
import { HomePreviewVisual, type IHomePreview } from '../home-previews';
import { OrbitalCarousel } from '../motion';
import type { Theme } from '../theme';
import { withAlpha } from './shared';

export interface ShowcaseFrameRenderProps {
  readonly size: number;
  readonly theme: Theme;
}

export interface ShowcaseFallbackRenderProps {
  readonly size: number;
  readonly color: string;
}

export interface ShowcaseModeItem {
  readonly id: string;
  readonly shortLabel: string;
  readonly preview: IHomePreview | null;
  readonly accentColor: string;
}

export interface HexShowcaseFrameProps {
  readonly showcaseSize: number;
  readonly arrowButtonSize: number;
  readonly arrowGap: number;
  readonly items?: readonly ShowcaseModeItem[];
  readonly selectedIndex?: number;
  readonly activePreview: IHomePreview | null;
  readonly activeAccentColor?: string;
  readonly prevPreview?: IHomePreview | null;
  readonly prevShortLabel?: string;
  readonly prevAccentColor?: string;
  readonly nextPreview?: IHomePreview | null;
  readonly nextShortLabel?: string;
  readonly nextAccentColor?: string;
  readonly pulseKey: string;
  readonly reduceMotion?: boolean;
  readonly totalModes: number;
  readonly prevModeLabel: string;
  readonly nextModeLabel: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onPrevMode: () => void;
  readonly onNextMode: () => void;
  readonly onSelectIndex?: (index: number) => void;
  readonly onPressPreview?: () => void;
  readonly frameRenderer?: (props: ShowcaseFrameRenderProps) => ReactNode;
  readonly fallbackPreviewRenderer?: (props: ShowcaseFallbackRenderProps) => ReactNode;
}

const HEX_PATH = buildRoundedHexPath(110, 110, 100);

function buildHexShowcaseFrameSvg(fillColor: string, axisLineColor: string): string {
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
  gradId: string,
  primaryColor: string,
  highlightColor: string,
): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 220 220" fill="none">
    <defs>
      <linearGradient id="${gradId}" x1="30" y1="20" x2="190" y2="200" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${highlightColor}"/>
        <stop offset="55%" stop-color="${primaryColor}"/>
        <stop offset="100%" stop-color="${highlightColor}"/>
      </linearGradient>
    </defs>
    <path d="${HEX_PATH}" fill="none" stroke="url(#${gradId})" stroke-width="4" stroke-linejoin="round"/>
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

function circularOffset(itemIndex: number, selectedIndex: number, count: number): number {
  let diff = (itemIndex - selectedIndex) % count;
  if (diff > count / 2) diff -= count;
  if (diff <= -count / 2) diff += count;
  return diff;
}

interface HexPreviewCardProps {
  readonly itemId: string;
  readonly showcaseSize: number;
  readonly fallbackSize: number;
  readonly frameSvg: string;
  readonly accentColor: string;
  readonly preview: IHomePreview | null;
  readonly previewTestID: string;
  readonly reduceMotion: boolean;
  readonly theme: Theme;
  readonly frameRenderer?: (props: ShowcaseFrameRenderProps) => ReactNode;
  readonly fallbackPreviewRenderer?: (props: ShowcaseFallbackRenderProps) => ReactNode;
}

const HexPreviewCard = memo(function HexPreviewCard({
  itemId,
  showcaseSize,
  fallbackSize,
  frameSvg,
  accentColor,
  preview,
  previewTestID,
  reduceMotion,
  theme,
  frameRenderer,
  fallbackPreviewRenderer,
}: HexPreviewCardProps) {
  const borderSvg = useMemo(
    () => buildHexShowcaseBorderSvg(`hexBorderGrad-${itemId}`, accentColor, accentColor),
    [itemId, accentColor],
  );
  const fallbackSvg = useMemo(
    () => buildFallbackPreviewSvg(accentColor, fallbackSize),
    [accentColor, fallbackSize],
  );

  return (
    <View style={[styles.previewLayer, { width: showcaseSize, height: showcaseSize }]}>
      <View pointerEvents="none" style={styles.frameSvgLayer}>
        {frameRenderer ? (
          frameRenderer({ size: showcaseSize, theme })
        ) : (
          <SvgXml xml={frameSvg} width={showcaseSize} height={showcaseSize} />
        )}
      </View>

      <View style={styles.previewContentLayer}>
        {preview ? (
          <HomePreviewVisual
            preview={preview}
            size={showcaseSize}
            testID={previewTestID}
            reduceMotion={reduceMotion}
          />
        ) : fallbackPreviewRenderer ? (
          <View testID={previewTestID}>
            {fallbackPreviewRenderer({ size: fallbackSize, color: accentColor })}
          </View>
        ) : (
          <SvgXml
            xml={fallbackSvg}
            width={fallbackSize}
            height={fallbackSize}
            testID={previewTestID}
          />
        )}
      </View>

      {!frameRenderer ? (
        <View pointerEvents="none" style={styles.frameBorderOverlay}>
          <SvgXml xml={borderSvg} width={showcaseSize} height={showcaseSize} />
        </View>
      ) : null}
    </View>
  );
});

export function HexShowcaseFrame({
  showcaseSize,
  items,
  selectedIndex = 0,
  activePreview,
  activeAccentColor,
  prevPreview,
  prevShortLabel,
  prevAccentColor,
  nextPreview,
  nextShortLabel,
  nextAccentColor,
  pulseKey,
  reduceMotion = false,
  totalModes,
  prevModeLabel,
  nextModeLabel,
  theme,
  isDark,
  onPrevMode,
  onNextMode,
  onSelectIndex,
  onPressPreview,
  frameRenderer,
  fallbackPreviewRenderer,
}: HexShowcaseFrameProps) {
  const centerAccent = activeAccentColor ?? theme.primary;
  const fallbackSize = Math.round(showcaseSize * 0.45);
  const frameSvg = useMemo(
    () => buildHexShowcaseFrameSvg(theme.centerSurface, theme.primaryFg),
    [theme.centerSurface, theme.primaryFg],
  );

  const wheelItems: readonly ShowcaseModeItem[] = useMemo(() => {
    if (items && items.length > 0) return items;
    const centerItem: ShowcaseModeItem = {
      id: pulseKey || 'active',
      shortLabel: '',
      preview: activePreview,
      accentColor: centerAccent,
    };
    if (totalModes <= 1) return [centerItem];
    return [
      centerItem,
      {
        id: `${pulseKey}-next`,
        shortLabel: nextShortLabel ?? '',
        preview: nextPreview ?? null,
        accentColor: nextAccentColor ?? theme.primary,
      },
      {
        id: `${pulseKey}-prev`,
        shortLabel: prevShortLabel ?? '',
        preview: prevPreview ?? null,
        accentColor: prevAccentColor ?? theme.primary,
      },
    ];
  }, [
    items,
    pulseKey,
    activePreview,
    centerAccent,
    totalModes,
    nextShortLabel,
    nextPreview,
    nextAccentColor,
    prevShortLabel,
    prevPreview,
    prevAccentColor,
    theme.primary,
  ]);

  const activeIdx = items && items.length > 0 ? selectedIndex : 0;
  const count = wheelItems.length;
  const orbitRadius = Math.round(showcaseSize * 0.52);
  const stepPx = Math.max(120, Math.round(showcaseSize * 0.65));

  const handleSelectIndex = (targetIdx: number) => {
    if (onSelectIndex) {
      onSelectIndex(targetIdx);
      return;
    }
    const rel = circularOffset(targetIdx, activeIdx, count);
    if (rel > 0) onNextMode();
    else if (rel < 0) onPrevMode();
  };

  return (
    <View style={[styles.wrapper, { height: showcaseSize }]}>
      <View
        pointerEvents="none"
        style={[
          styles.showcaseAura,
          {
            width: showcaseSize * 0.9,
            height: showcaseSize * 0.9,
            borderRadius: (showcaseSize * 0.9) / 2,
            backgroundColor: withAlpha(centerAccent, isDark ? '26' : '1A'),
          },
        ]}
      />

      <OrbitalCarousel
        testID="home-hex-showcase"
        count={count}
        selectedIndex={activeIdx}
        itemSize={showcaseSize}
        orbitRadius={orbitRadius}
        stepPx={stepPx}
        reduceMotion={reduceMotion}
        onSelectIndex={handleSelectIndex}
        keyExtractor={(idx) => wheelItems[idx]?.id ?? String(idx)}
        style={{ height: showcaseSize }}
        renderItem={({ index, isCenter }) => {
          const item = wheelItems[index];
          if (!item) return null;

          const rel = circularOffset(index, activeIdx, count);
          const isPrev = rel === -1;
          const isNext = rel === 1;

          const pressTestID = isCenter
            ? 'home-preview-button'
            : isPrev
              ? 'home-prev-mode-button'
              : isNext
                ? 'home-next-mode-button'
                : undefined;
          const previewTestID = isCenter
            ? 'home-center-preview'
            : isPrev
              ? 'home-prev-preview'
              : isNext
                ? 'home-next-preview'
                : `home-orbit-preview-${item.id}`;
          const accessibilityLabel = isPrev
            ? prevModeLabel
            : isNext
              ? nextModeLabel
              : undefined;
          const isInteractive = isCenter ? Boolean(onPressPreview) : isPrev || isNext;

          const handlePress = () => {
            if (isCenter) {
              onPressPreview?.();
            } else if (isPrev) {
              onPrevMode();
            } else if (isNext) {
              onNextMode();
            }
          };

          return (
            <Pressable
              testID={pressTestID}
              accessibilityRole="button"
              accessibilityLabel={accessibilityLabel}
              disabled={!isInteractive}
              onPress={handlePress}
              hitSlop={isCenter ? undefined : 10}
              style={({ pressed }) => [
                styles.previewPressable,
                isCenter && { width: Math.round(showcaseSize * 0.82) },
                isCenter && pressed && Boolean(onPressPreview) && styles.previewPressed,
              ]}
            >
              <HexPreviewCard
                itemId={item.id}
                showcaseSize={showcaseSize}
                fallbackSize={fallbackSize}
                frameSvg={frameSvg}
                accentColor={item.accentColor}
                preview={item.preview}
                previewTestID={previewTestID}
                reduceMotion={reduceMotion}
                theme={theme}
                frameRenderer={isCenter ? frameRenderer : undefined}
                fallbackPreviewRenderer={isCenter ? fallbackPreviewRenderer : undefined}
              />
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  showcaseAura: {
    position: 'absolute',
    zIndex: 0,
  },
  frameSvgLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 0,
  },
  previewContentLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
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
  },
  previewPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.96 }],
  },
  previewLayer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
