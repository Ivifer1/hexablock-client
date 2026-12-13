import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import {
  STANDARD_SOUND_EFFECTS,
  type ITextCatalog,
  type LocaleCode,
} from '../../application/ports';
import { useSoundEffects } from '../audio';
import { useReducedMotion } from '../motion';
import {
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TINT_RATIO,
  TYPOGRAPHY,
  blendHex,
  type Theme,
} from '../theme';
import { AppButton, BottomSheetModal } from '../ui';
import {
  HexEmptyCellSvg,
  HexFilledTileSvg,
  LINES_CLEAR_GOLD_FILL,
  axialToPixel,
} from './HexTileSvg';

export type GameTutorialVariantId = 'lines' | 'sort' | 'fit' | 'merge' | 'relic';

export interface GameTutorialStep {
  readonly title: string;
  readonly description: string;
}

export interface GameTutorialContent {
  readonly variant: GameTutorialVariantId;
  readonly heading: string;
  readonly subtitle?: string;
  readonly steps: readonly GameTutorialStep[];
  readonly tip?: string;
  readonly closeLabel: string;
  readonly nextLabel: string;
  readonly prevLabel: string;
  readonly formatStepCounter: (current: number, total: number) => string;
  readonly buttonAccessibilityLabel: string;
}

const TUTORIAL_VARIANT_BY_GAME_ID: Readonly<Record<string, GameTutorialVariantId>> = {
  lines: 'lines',
  'hexa-lines': 'lines',
  sort: 'sort',
  'hexa-sort': 'sort',
  fit: 'fit',
  'hexa-fit': 'fit',
  merge: 'merge',
  'hexa-merge': 'merge',
  relic: 'relic',
  'hexa-relic': 'relic',
};

export function resolveGameTutorialVariant(gameId?: string): GameTutorialVariantId | null {
  if (!gameId) return null;
  return TUTORIAL_VARIANT_BY_GAME_ID[gameId.toLowerCase()] ?? null;
}

export function buildGameTutorialContent(
  variant: GameTutorialVariantId,
  gameTitle: string,
  textCatalog: ITextCatalog,
  locale: LocaleCode,
): GameTutorialContent {
  const resolve = (key: string) => textCatalog.resolve(key, locale);
  return {
    variant,
    heading: textCatalog.resolve(
      { key: 'tutorial.how_to_play', parameters: { name: gameTitle } },
      locale,
    ),
    subtitle: resolve(`tutorial.${variant}.subtitle`),
    steps: [
      {
        title: resolve(`tutorial.${variant}.step1_title`),
        description: resolve(`tutorial.${variant}.step1_desc`),
      },
      {
        title: resolve(`tutorial.${variant}.step2_title`),
        description: resolve(`tutorial.${variant}.step2_desc`),
      },
      {
        title: resolve(`tutorial.${variant}.step3_title`),
        description: resolve(`tutorial.${variant}.step3_desc`),
      },
    ],
    tip: resolve(`tutorial.${variant}.tip`),
    closeLabel: resolve('tutorial.got_it'),
    nextLabel: resolve('tutorial.next'),
    prevLabel: resolve('tutorial.prev'),
    formatStepCounter: (current: number, total: number) =>
      textCatalog.resolve(
        { key: 'tutorial.step_counter', parameters: { current, total } },
        locale,
      ),
    buttonAccessibilityLabel: resolve('tutorial.open_a11y'),
  };
}

export function GameInfoIcon({
  color,
  size = 18,
}: {
  readonly color: string;
  readonly size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9.5} stroke={color} strokeWidth={2} />
      <Path d="M12 16v-4.5" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Circle cx={12} cy={8} r={1.15} fill={color} />
    </Svg>
  );
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const STAGE_WIDTH = 240;
const STAGE_HEIGHT = 152;
const STAGE_CX = STAGE_WIDTH / 2;
const STAGE_CY = STAGE_HEIGHT / 2;

function buildHexGrid(radius: number): readonly { readonly q: number; readonly r: number }[] {
  const coords: { q: number; r: number }[] = [];
  for (let q = -radius; q <= radius; q += 1) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r += 1) {
      coords.push({ q, r });
    }
  }
  return coords;
}

const HEX_GRID_R1 = buildHexGrid(1);
const HEX_GRID_R2 = buildHexGrid(2);

interface TutorialVisualProps {
  readonly variant: GameTutorialVariantId;
  readonly stepIndex: number;
  readonly isActive: boolean;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly reduceMotion: boolean;
}

function TutorialStepVisual({
  variant,
  stepIndex,
  isActive,
  accentColor,
  theme,
  isDark,
  reduceMotion,
}: TutorialVisualProps) {
  const [phase] = useState(() => new Animated.Value(0));

  useEffect(() => {
    phase.setValue(0);
    if (reduceMotion || !isActive) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(phase, {
          toValue: 1,
          duration: 1350,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.delay(450),
        Animated.timing(phase, {
          toValue: 0,
          duration: 550,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.delay(250),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isActive, phase, reduceMotion, stepIndex, variant]);

  const stageBg = blendHex(theme.surfaceSubdued, accentColor, TINT_RATIO.subtle);
  const amber = theme.modeAccents.amber ?? theme.warning;
  const cyan = theme.modeAccents.cyan ?? theme.primary;

  const renderCanvas = () => {
    // ── HEXA LINES: Real radius-2 mini hex board (19 cells) ──────────────
    if (variant === 'lines') {
      const hexSize = 15.5;
      const radius = 14;

      if (stepIndex === 0) {
        const pieceCoords = [
          { q: -1, r: 0 },
          { q: 0, r: 0 },
          { q: 1, r: 0 },
        ];
        const pieceY = phase.interpolate({ inputRange: [0, 0.7, 1], outputRange: [28, 0, 0] });
        const pieceOpacity = phase.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.6, 1, 1] });
        return (
          <>
            <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
              {HEX_GRID_R2.map(({ q, r }) => {
                const p = axialToPixel(q, r, hexSize);
                const isStaticFilled = (q === -1 && r === -1) || (q === 0 && r === -1);
                return isStaticFilled ? (
                  <HexFilledTileSvg
                    key={`${q},${r}`}
                    cx={STAGE_CX + p.x}
                    cy={STAGE_CY + p.y}
                    radius={radius}
                    colorKey="cyan"
                    theme={theme}
                    isDark={isDark}
                  />
                ) : (
                  <HexEmptyCellSvg
                    key={`${q},${r}`}
                    cx={STAGE_CX + p.x}
                    cy={STAGE_CY + p.y}
                    radius={radius}
                    theme={theme}
                    isDark={isDark}
                  />
                );
              })}
            </Svg>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.alignedOverlay,
                { opacity: pieceOpacity, transform: [{ translateY: pieceY }] },
              ]}
            >
              <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
                {pieceCoords.map(({ q, r }) => {
                  const p = axialToPixel(q, r, hexSize);
                  return (
                    <HexFilledTileSvg
                      key={`${q},${r}`}
                      cx={STAGE_CX + p.x}
                      cy={STAGE_CY + p.y}
                      radius={radius}
                      colorKey="cyan"
                      theme={theme}
                      isDark={isDark}
                    />
                  );
                })}
              </Svg>
            </Animated.View>
          </>
        );
      }

      if (stepIndex === 1) {
        const dropY = phase.interpolate({ inputRange: [0, 0.45, 1], outputRange: [26, 0, 0] });
        const goldOpacity = phase.interpolate({
          inputRange: [0, 0.48, 0.62, 0.9, 1],
          outputRange: [0, 0, 1, 1, 0],
        });
        const rowQ = [-2, -1, 0, 1, 2];
        return (
          <>
            <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
              {HEX_GRID_R2.map(({ q, r }) => {
                const p = axialToPixel(q, r, hexSize);
                const isPreFilled = r === 0 && q !== 0;
                return isPreFilled ? (
                  <HexFilledTileSvg
                    key={`${q},${r}`}
                    cx={STAGE_CX + p.x}
                    cy={STAGE_CY + p.y}
                    radius={radius}
                    colorKey="cyan"
                    theme={theme}
                    isDark={isDark}
                  />
                ) : (
                  <HexEmptyCellSvg
                    key={`${q},${r}`}
                    cx={STAGE_CX + p.x}
                    cy={STAGE_CY + p.y}
                    radius={radius}
                    theme={theme}
                    isDark={isDark}
                  />
                );
              })}
            </Svg>
            <Animated.View
              pointerEvents="none"
              style={[styles.alignedOverlay, { transform: [{ translateY: dropY }] }]}
            >
              <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
                <HexFilledTileSvg
                  cx={STAGE_CX}
                  cy={STAGE_CY}
                  radius={radius}
                  colorKey="cyan"
                  theme={theme}
                  isDark={isDark}
                />
              </Svg>
            </Animated.View>
            <Animated.View
              pointerEvents="none"
              style={[styles.alignedOverlay, { opacity: goldOpacity }]}
            >
              <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
                {rowQ.map((q) => {
                  const p = axialToPixel(q, 0, hexSize);
                  return (
                    <HexFilledTileSvg
                      key={q}
                      cx={STAGE_CX + p.x}
                      cy={STAGE_CY + p.y}
                      radius={radius}
                      colorKey="amber"
                      fillOverride={LINES_CLEAR_GOLD_FILL}
                      theme={theme}
                      isDark={isDark}
                    />
                  );
                })}
              </Svg>
            </Animated.View>
          </>
        );
      }

      // Step 2: Double line combo
      const goldOpacity = phase.interpolate({ inputRange: [0, 0.35, 0.85, 1], outputRange: [0.15, 1, 1, 0.15] });
      const comboCells = HEX_GRID_R2.filter(({ q, r }) => r === 0 || q === 0);
      return (
        <>
          <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
            {HEX_GRID_R2.map(({ q, r }) => {
              const p = axialToPixel(q, r, hexSize);
              const inCombo = r === 0 || q === 0;
              return inCombo ? (
                <HexFilledTileSvg
                  key={`${q},${r}`}
                  cx={STAGE_CX + p.x}
                  cy={STAGE_CY + p.y}
                  radius={radius}
                  colorKey="cyan"
                  theme={theme}
                  isDark={isDark}
                />
              ) : (
                <HexEmptyCellSvg
                  key={`${q},${r}`}
                  cx={STAGE_CX + p.x}
                  cy={STAGE_CY + p.y}
                  radius={radius}
                  theme={theme}
                  isDark={isDark}
                />
              );
            })}
          </Svg>
          <Animated.View
            pointerEvents="none"
            style={[styles.alignedOverlay, { opacity: goldOpacity }]}
          >
            <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
              {comboCells.map(({ q, r }) => {
                const p = axialToPixel(q, r, hexSize);
                return (
                  <HexFilledTileSvg
                    key={`${q},${r}`}
                    cx={STAGE_CX + p.x}
                    cy={STAGE_CY + p.y}
                    radius={radius}
                    colorKey="amber"
                    fillOverride={LINES_CLEAR_GOLD_FILL}
                    theme={theme}
                    isDark={isDark}
                  />
                );
              })}
              <SvgText
                x={STAGE_CX}
                y={STAGE_CY + 4.5}
                fontSize={12}
                fontWeight="800"
                fill={theme.primaryFg}
                textAnchor="middle"
              >
                ×2
              </SvgText>
            </Svg>
          </Animated.View>
        </>
      );
    }

    // ── HEXA SORT: Real radius-1 mini hex board (7 cells) with 3D stacks ─
    if (variant === 'sort') {
      const hexSize = 23;
      const radius = 20;
      const baseCy = STAGE_CY + 10;
      const leftPos = axialToPixel(-1, 0, hexSize);
      const centerPos = axialToPixel(0, 0, hexSize);
      const rightPos = axialToPixel(1, 0, hexSize);

      if (stepIndex === 0) {
        const dropY = phase.interpolate({ inputRange: [0, 0.7, 1], outputRange: [-24, 0, 0] });
        return (
          <>
            <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
              {HEX_GRID_R1.map(({ q, r }) => {
                const p = axialToPixel(q, r, hexSize);
                return (
                  <HexEmptyCellSvg
                    key={`${q},${r}`}
                    cx={STAGE_CX + p.x}
                    cy={baseCy + p.y}
                    radius={radius}
                    theme={theme}
                    isDark={isDark}
                  />
                );
              })}
            </Svg>
            <Animated.View
              pointerEvents="none"
              style={[styles.alignedOverlay, { transform: [{ translateY: dropY }] }]}
            >
              <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
                <HexFilledTileSvg cx={STAGE_CX + centerPos.x} cy={baseCy + centerPos.y} radius={radius - 1} colorKey="blue" theme={theme} isDark={isDark} />
                <HexFilledTileSvg cx={STAGE_CX + centerPos.x} cy={baseCy + centerPos.y - 5} radius={radius - 1} colorKey="emerald" theme={theme} isDark={isDark} />
                <HexFilledTileSvg cx={STAGE_CX + centerPos.x} cy={baseCy + centerPos.y - 10} radius={radius - 1} colorKey="emerald" theme={theme} isDark={isDark} />
              </Svg>
            </Animated.View>
          </>
        );
      }

      if (stepIndex === 1) {
        const hopX = phase.interpolate({ inputRange: [0, 0.75, 1], outputRange: [0, rightPos.x - centerPos.x, rightPos.x - centerPos.x] });
        const hopY = phase.interpolate({ inputRange: [0, 0.38, 0.75, 1], outputRange: [0, -24, -5, -5] });
        return (
          <>
            <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
              {HEX_GRID_R1.map(({ q, r }) => {
                const p = axialToPixel(q, r, hexSize);
                return (
                  <HexEmptyCellSvg
                    key={`${q},${r}`}
                    cx={STAGE_CX + p.x}
                    cy={baseCy + p.y}
                    radius={radius}
                    theme={theme}
                    isDark={isDark}
                  />
                );
              })}
              {/* Center stack base */}
              <HexFilledTileSvg cx={STAGE_CX + centerPos.x} cy={baseCy + centerPos.y} radius={radius - 1} colorKey="blue" theme={theme} isDark={isDark} />
              <HexFilledTileSvg cx={STAGE_CX + centerPos.x} cy={baseCy + centerPos.y - 5} radius={radius - 1} colorKey="emerald" theme={theme} isDark={isDark} />
              {/* Right stack */}
              <HexFilledTileSvg cx={STAGE_CX + rightPos.x} cy={baseCy + rightPos.y} radius={radius - 1} colorKey="emerald" theme={theme} isDark={isDark} />
              <HexFilledTileSvg cx={STAGE_CX + rightPos.x} cy={baseCy + rightPos.y - 5} radius={radius - 1} colorKey="emerald" theme={theme} isDark={isDark} />
            </Svg>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.alignedOverlay,
                { transform: [{ translateX: hopX }, { translateY: hopY }] },
              ]}
            >
              <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
                <HexFilledTileSvg
                  cx={STAGE_CX + centerPos.x}
                  cy={baseCy + centerPos.y - 10}
                  radius={radius - 1}
                  colorKey="emerald"
                  theme={theme}
                  isDark={isDark}
                />
              </Svg>
            </Animated.View>
          </>
        );
      }

      const clearLift = phase.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0, -6, -14] });
      const clearOpacity = phase.interpolate({ inputRange: [0, 0.65, 1], outputRange: [1, 1, 0.35] });
      return (
        <>
          <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
            {HEX_GRID_R1.map(({ q, r }) => {
              const p = axialToPixel(q, r, hexSize);
              return (
                <HexEmptyCellSvg
                  key={`${q},${r}`}
                  cx={STAGE_CX + p.x}
                  cy={baseCy + p.y}
                  radius={radius}
                  theme={theme}
                  isDark={isDark}
                />
              );
            })}
            <HexFilledTileSvg cx={STAGE_CX + leftPos.x} cy={baseCy + leftPos.y} radius={radius - 1} colorKey="blue" theme={theme} isDark={isDark} />
          </Svg>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.alignedOverlay,
              { opacity: clearOpacity, transform: [{ translateY: clearLift }] },
            ]}
          >
            <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
              {[0, 5, 10, 15, 20].map((dy) => (
                <HexFilledTileSvg
                  key={dy}
                  cx={STAGE_CX + centerPos.x}
                  cy={baseCy + centerPos.y - dy}
                  radius={radius - 1}
                  colorKey="emerald"
                  theme={theme}
                  isDark={isDark}
                />
              ))}
              <SvgText
                x={STAGE_CX + centerPos.x}
                y={baseCy + centerPos.y - 16}
                fontSize={12}
                fontWeight="800"
                fill={theme.primaryFg}
                textAnchor="middle"
              >
                10
              </SvgText>
            </Svg>
          </Animated.View>
        </>
      );
    }

    // ── HEXA FIT: Real 5-cell mini figure with interlocking pieces ───────
    if (variant === 'fit') {
      const hexSize = 21;
      const radius = 19;
      const figCy = STAGE_CY - 4;
      const figure = [
        { q: -1, r: 0 },
        { q: 0, r: 0 },
        { q: 1, r: 0 },
        { q: 0, r: 1 },
        { q: -1, r: 1 },
      ];

      if (stepIndex === 0) {
        const dropY = phase.interpolate({ inputRange: [0, 0.65, 1], outputRange: [-22, 0, 0] });
        const piece = [
          { q: -1, r: 0 },
          { q: 0, r: 0 },
        ];
        return (
          <>
            <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
              {figure.map(({ q, r }) => {
                const p = axialToPixel(q, r, hexSize);
                return (
                  <HexEmptyCellSvg
                    key={`${q},${r}`}
                    cx={STAGE_CX + p.x}
                    cy={figCy + p.y}
                    radius={radius}
                    theme={theme}
                    isDark={isDark}
                  />
                );
              })}
            </Svg>
            <Animated.View
              pointerEvents="none"
              style={[styles.alignedOverlay, { transform: [{ translateY: dropY }] }]}
            >
              <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
                {piece.map(({ q, r }) => {
                  const p = axialToPixel(q, r, hexSize);
                  return (
                    <HexFilledTileSvg
                      key={`${q},${r}`}
                      cx={STAGE_CX + p.x}
                      cy={figCy + p.y}
                      radius={radius}
                      colorKey="violet"
                      theme={theme}
                      isDark={isDark}
                    />
                  );
                })}
              </Svg>
            </Animated.View>
          </>
        );
      }

      if (stepIndex === 1) {
        const fromP = axialToPixel(0, 0, hexSize);
        const toP = axialToPixel(1, 0, hexSize);
        const shiftX = phase.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, toP.x - fromP.x, toP.x - fromP.x] });
        const liftY = phase.interpolate({ inputRange: [0, 0.35, 0.7, 1], outputRange: [0, -10, 0, 0] });
        return (
          <>
            <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
              {figure.map(({ q, r }) => {
                const p = axialToPixel(q, r, hexSize);
                const isLocked = (q === -1 && r === 1) || (q === 0 && r === 1);
                return isLocked ? (
                  <HexFilledTileSvg
                    key={`${q},${r}`}
                    cx={STAGE_CX + p.x}
                    cy={figCy + p.y}
                    radius={radius}
                    colorKey="emerald"
                    theme={theme}
                    isDark={isDark}
                  />
                ) : (
                  <HexEmptyCellSvg
                    key={`${q},${r}`}
                    cx={STAGE_CX + p.x}
                    cy={figCy + p.y}
                    radius={radius}
                    theme={theme}
                    isDark={isDark}
                  />
                );
              })}
            </Svg>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.alignedOverlay,
                { transform: [{ translateX: shiftX }, { translateY: liftY }] },
              ]}
            >
              <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
                <HexFilledTileSvg
                  cx={STAGE_CX + fromP.x}
                  cy={figCy + fromP.y}
                  radius={radius}
                  colorKey="cyan"
                  theme={theme}
                  isDark={isDark}
                />
              </Svg>
            </Animated.View>
          </>
        );
      }

      const starScale = phase.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.95, 1.06, 1] });
      const colors = ['violet', 'violet', 'cyan', 'emerald', 'emerald'];
      return (
        <Animated.View style={{ transform: [{ scale: starScale }] }}>
          <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
            {figure.map(({ q, r }, idx) => {
              const p = axialToPixel(q, r, hexSize);
              return (
                <HexFilledTileSvg
                  key={`${q},${r}`}
                  cx={STAGE_CX + p.x}
                  cy={figCy - 10 + p.y}
                  radius={radius}
                  colorKey={colors[idx] ?? 'violet'}
                  theme={theme}
                  isDark={isDark}
                />
              );
            })}
            <SvgText
              x={STAGE_CX}
              y={STAGE_HEIGHT - 12}
              fontSize={16}
              fontWeight="800"
              fill={amber}
              textAnchor="middle"
            >
              ★ ★ ★
            </SvgText>
          </Svg>
        </Animated.View>
      );
    }

    // ── HEXA MERGE: Real radius-1 mini hex board (7 cells) ───────────────
    if (variant === 'merge') {
      const hexSize = 23;
      const radius = 20;
      const leftP = axialToPixel(-1, 0, hexSize);
      const rightP = axialToPixel(1, 0, hexSize);

      if (stepIndex === 0) {
        const slideX = phase.interpolate({ inputRange: [0, 0.75, 1], outputRange: [0, rightP.x - leftP.x, rightP.x - leftP.x] });
        return (
          <>
            <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
              {HEX_GRID_R1.map(({ q, r }) => {
                const p = axialToPixel(q, r, hexSize);
                return (
                  <HexEmptyCellSvg
                    key={`${q},${r}`}
                    cx={STAGE_CX + p.x}
                    cy={STAGE_CY + p.y}
                    radius={radius}
                    theme={theme}
                    isDark={isDark}
                  />
                );
              })}
            </Svg>
            <Animated.View
              pointerEvents="none"
              style={[styles.alignedOverlay, { transform: [{ translateX: slideX }] }]}
            >
              <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
                <HexFilledTileSvg cx={STAGE_CX + leftP.x} cy={STAGE_CY + leftP.y} radius={radius} colorKey="amber" theme={theme} isDark={isDark} />
                <SvgText x={STAGE_CX + leftP.x} y={STAGE_CY + leftP.y + 5} fontSize={13} fontWeight="800" fill={theme.primaryFg} textAnchor="middle">
                  2
                </SvgText>
              </Svg>
            </Animated.View>
          </>
        );
      }

      if (stepIndex === 1) {
        const slideX = phase.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0, rightP.x - leftP.x, rightP.x - leftP.x] });
        const twoOpacity = phase.interpolate({ inputRange: [0, 0.52, 0.6, 1], outputRange: [1, 1, 0, 0] });
        const fourOpacity = phase.interpolate({ inputRange: [0, 0.55, 0.68, 1], outputRange: [0, 0, 1, 1] });
        return (
          <>
            <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
              {HEX_GRID_R1.map(({ q, r }) => {
                const p = axialToPixel(q, r, hexSize);
                return (
                  <HexEmptyCellSvg
                    key={`${q},${r}`}
                    cx={STAGE_CX + p.x}
                    cy={STAGE_CY + p.y}
                    radius={radius}
                    theme={theme}
                    isDark={isDark}
                  />
                );
              })}
            </Svg>
            <Animated.View pointerEvents="none" style={[styles.alignedOverlay, { opacity: twoOpacity }]}>
              <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
                <HexFilledTileSvg cx={STAGE_CX + rightP.x} cy={STAGE_CY + rightP.y} radius={radius} colorKey="amber" theme={theme} isDark={isDark} />
                <SvgText x={STAGE_CX + rightP.x} y={STAGE_CY + rightP.y + 5} fontSize={13} fontWeight="800" fill={theme.primaryFg} textAnchor="middle">
                  2
                </SvgText>
              </Svg>
            </Animated.View>
            <Animated.View
              pointerEvents="none"
              style={[styles.alignedOverlay, { opacity: twoOpacity, transform: [{ translateX: slideX }] }]}
            >
              <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
                <HexFilledTileSvg cx={STAGE_CX + leftP.x} cy={STAGE_CY + leftP.y} radius={radius} colorKey="amber" theme={theme} isDark={isDark} />
                <SvgText x={STAGE_CX + leftP.x} y={STAGE_CY + leftP.y + 5} fontSize={13} fontWeight="800" fill={theme.primaryFg} textAnchor="middle">
                  2
                </SvgText>
              </Svg>
            </Animated.View>
            <Animated.View pointerEvents="none" style={[styles.alignedOverlay, { opacity: fourOpacity }]}>
              <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
                <HexFilledTileSvg cx={STAGE_CX + rightP.x} cy={STAGE_CY + rightP.y} radius={radius} colorKey="rose" theme={theme} isDark={isDark} />
                <SvgText x={STAGE_CX + rightP.x} y={STAGE_CY + rightP.y + 5} fontSize={13} fontWeight="800" fill={theme.primaryFg} textAnchor="middle">
                  4
                </SvgText>
              </Svg>
            </Animated.View>
          </>
        );
      }

      const crownScale = phase.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.96, 1.07, 1] });
      return (
        <>
          <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
            {HEX_GRID_R1.map(({ q, r }) => {
              const p = axialToPixel(q, r, hexSize);
              return (
                <HexEmptyCellSvg
                  key={`${q},${r}`}
                  cx={STAGE_CX + p.x}
                  cy={STAGE_CY + p.y}
                  radius={radius}
                  theme={theme}
                  isDark={isDark}
                />
              );
            })}
          </Svg>
          <Animated.View
            pointerEvents="none"
            style={[styles.alignedOverlay, { transform: [{ scale: crownScale }] }]}
          >
            <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
              <HexFilledTileSvg
                cx={STAGE_CX}
                cy={STAGE_CY}
                radius={radius + 2}
                colorKey="amber"
                fillOverride={LINES_CLEAR_GOLD_FILL}
                theme={theme}
                isDark={isDark}
              />
              <SvgText x={STAGE_CX} y={STAGE_CY + 4.5} fontSize={11} fontWeight="800" fill={theme.primaryFg} textAnchor="middle">
                2048
              </SvgText>
            </Svg>
          </Animated.View>
        </>
      );
    }

    // ── HEXA RELIC: Real radius-1 mini hex board (7 cells) ───────────────
    const hexSize = 22;
    const radius = 19.5;
    const triKeys = new Set(['0,0', '1,0', '0,1']);
    const relicPulse = phase.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.96, 1.05, 1] });

    if (stepIndex === 0) {
      return (
        <Animated.View style={{ transform: [{ scale: relicPulse }] }}>
          <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
            {HEX_GRID_R1.map(({ q, r }) => {
              const p = axialToPixel(q, r, hexSize);
              const inTri = triKeys.has(`${q},${r}`);
              return inTri ? (
                <G key={`${q},${r}`}>
                  <HexFilledTileSvg
                    cx={STAGE_CX + p.x}
                    cy={STAGE_CY + p.y}
                    radius={radius}
                    colorKey="rose"
                    strokeOverride={amber}
                    strokeWidthOverride={2.4}
                    theme={theme}
                    isDark={isDark}
                  />
                  <SvgText x={STAGE_CX + p.x} y={STAGE_CY + p.y + 4.5} fontSize={12} fontWeight="800" fill={theme.primaryFg} textAnchor="middle">
                    5
                  </SvgText>
                </G>
              ) : (
                <HexEmptyCellSvg
                  key={`${q},${r}`}
                  cx={STAGE_CX + p.x}
                  cy={STAGE_CY + p.y}
                  radius={radius}
                  theme={theme}
                  isDark={isDark}
                />
              );
            })}
          </Svg>
        </Animated.View>
      );
    }

    if (stepIndex === 1) {
      return (
        <Animated.View style={[styles.relicFormulaPill, { backgroundColor: theme.surface, transform: [{ scale: relicPulse }] }]}>
          <Text style={[styles.relicFormulaNum, { color: cyan }]}>30</Text>
          <Text style={[styles.relicFormulaOp, { color: theme.textSecondary }]}> × </Text>
          <Text style={[styles.relicFormulaNum, { color: accentColor }]}>2</Text>
        </Animated.View>
      );
    }

    return (
      <Animated.View style={{ transform: [{ scale: relicPulse }] }}>
        <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}>
          <HexFilledTileSvg
            cx={STAGE_CX}
            cy={STAGE_CY}
            radius={28}
            colorKey="rose"
            strokeOverride={amber}
            strokeWidthOverride={2.5}
            theme={theme}
            isDark={isDark}
          />
          <SvgText x={STAGE_CX} y={STAGE_CY + 6} fontSize={18} fontWeight="800" fill={theme.primaryFg} textAnchor="middle">
            ★
          </SvgText>
        </Svg>
      </Animated.View>
    );
  };

  return (
    <View style={[styles.stageBox, { backgroundColor: stageBg }]}>
      <View style={styles.stageCanvas}>{renderCanvas()}</View>
    </View>
  );
}

interface GameTutorialSheetProps {
  readonly content: GameTutorialContent;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onClose: () => void;
}

export function GameTutorialSheet({
  content,
  accentColor,
  theme,
  isDark,
  onClose,
}: GameTutorialSheetProps) {
  const reduceMotion = useReducedMotion();
  const sfx = useSoundEffects();
  const [stepIndex, setStepIndex] = useState(0);
  const [pageWidth, setPageWidth] = useState(320);
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);

  const totalSteps = Math.max(1, content.steps.length);
  const clampedIndex = Math.min(stepIndex, totalSteps - 1);
  const isFirstStep = clampedIndex === 0;
  const isLastStep = clampedIndex >= totalSteps - 1;

  const goToStep = useCallback(
    (nextIndex: number) => {
      const bounded = Math.max(0, Math.min(totalSteps - 1, nextIndex));
      if (bounded === clampedIndex) return;
      sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
      setStepIndex(bounded);
      scrollRef.current?.scrollTo({
        x: bounded * pageWidth,
        y: 0,
        animated: !reduceMotion,
      });
    },
    [clampedIndex, pageWidth, reduceMotion, sfx, totalSteps],
  );

  const handlePagerLayout = (event: LayoutChangeEvent) => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0 && nextWidth !== pageWidth) {
      setPageWidth(nextWidth);
      scrollRef.current?.scrollTo({
        x: clampedIndex * nextWidth,
        y: 0,
        animated: false,
      });
    }
  };

  const handleMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (pageWidth <= 0) return;
    const offsetX = event.nativeEvent.contentOffset.x;
    const resolved = Math.max(0, Math.min(totalSteps - 1, Math.round(offsetX / pageWidth)));
    if (resolved !== stepIndex) {
      sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
      setStepIndex(resolved);
    }
  };

  return (
    <BottomSheetModal
      theme={theme}
      isDark={isDark}
      onClose={onClose}
      maxHeight="86%"
      zIndex={90}
      testID="game-tutorial-sheet"
    >
      {({ close }) => (
        <>
          <View style={styles.header}>
            <View style={styles.headerTitles}>
              <Text style={[TYPOGRAPHY.title2, { color: theme.textPrimary }]}>
                {content.heading}
              </Text>
              {content.subtitle ? (
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                  {content.subtitle}
                </Text>
              ) : null}
            </View>
            <Pressable
              testID="game-tutorial-close-icon"
              onPress={() => {
                sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
                close();
              }}
              accessibilityRole="button"
              accessibilityLabel={content.closeLabel}
              hitSlop={10}
              style={[styles.closeBtn, { backgroundColor: theme.surfaceSubdued }]}
            >
              <Text style={[styles.closeGlyph, { color: theme.textSecondary }]}>✕</Text>
            </Pressable>
          </View>

          <View
            testID="tutorial-swipe-area"
            style={styles.pagerWrap}
            onLayout={handlePagerLayout}
          >
            <ScrollView
              ref={scrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              bounces
              scrollEventThrottle={16}
              onMomentumScrollEnd={handleMomentumScrollEnd}
            >
              {content.steps.map((step, idx) => (
                <View key={step.title} style={[styles.swipeBody, { width: pageWidth }]}>
                  <TutorialStepVisual
                    variant={content.variant}
                    stepIndex={idx}
                    isActive={idx === clampedIndex}
                    accentColor={accentColor}
                    theme={theme}
                    isDark={isDark}
                    reduceMotion={reduceMotion}
                  />

                  <View style={styles.stepCopyBlock}>
                    <Text style={[styles.stepCounter, { color: accentColor }]}>
                      {content.formatStepCounter(idx + 1, totalSteps)}
                    </Text>
                    <Text style={[styles.stepTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                      {step.title}
                    </Text>
                    <Text style={[styles.stepDesc, { color: theme.textSecondary }]} numberOfLines={3}>
                      {step.description}
                    </Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>

          {content.tip ? (
            <View style={styles.tipRow}>
              <Text style={[styles.tipLine, { color: theme.textSecondary }]} numberOfLines={2}>
                <Text style={{ color: accentColor }}>✦ </Text>
                {content.tip}
              </Text>
            </View>
          ) : null}

          <View style={styles.dotsRow}>
            {content.steps.map((step, idx) => {
              const isActive = idx === clampedIndex;
              return (
                <Pressable
                  key={step.title}
                  testID={`tutorial-step-dot-${idx}`}
                  accessibilityRole="button"
                  accessibilityLabel={content.formatStepCounter(idx + 1, totalSteps)}
                  hitSlop={8}
                  onPress={() => {
                    if (idx !== clampedIndex) {
                      goToStep(idx);
                    }
                  }}
                  style={[
                    styles.dot,
                    {
                      width: isActive ? 22 : 7,
                      backgroundColor: isActive ? accentColor : theme.borderStrong,
                    },
                  ]}
                />
              );
            })}
          </View>

          <View style={styles.footerRow}>
            {!isFirstStep ? (
              <View style={styles.footerHalf}>
                <AppButton
                  testID="game-tutorial-prev-button"
                  label={content.prevLabel}
                  variant="secondary"
                  size="m"
                  fullWidth
                  theme={theme}
                  isDark={isDark}
                  onPress={() => goToStep(clampedIndex - 1)}
                />
              </View>
            ) : null}
            <View style={isFirstStep ? styles.footerFull : styles.footerHalf}>
              <AppButton
                testID={isLastStep ? 'game-tutorial-dismiss-button' : 'game-tutorial-next-button'}
                label={isLastStep ? content.closeLabel : content.nextLabel}
                variant="primary"
                size="m"
                fullWidth
                theme={theme}
                isDark={isDark}
                onPress={() => {
                  if (isLastStep) {
                    close();
                  } else {
                    goToStep(clampedIndex + 1);
                  }
                }}
              />
            </View>
          </View>
        </>
      )}
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.s3,
  },
  headerTitles: {
    flex: 1,
    gap: 2,
  },
  subtitle: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: TYPOGRAPHY.caption.lineHeight,
    fontWeight: '500',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeGlyph: {
    fontSize: 13,
    fontWeight: '700',
  },
  pagerWrap: {
    width: '100%',
    overflow: 'hidden',
  },
  swipeBody: {
    gap: SPACING.s3,
  },
  stageBox: {
    width: '100%',
    height: STAGE_HEIGHT,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  stageCanvas: {
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  alignedOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
  },
  relicFormulaPill: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: SPACING.s5,
    paddingVertical: SPACING.s3,
    borderRadius: RADIUS.full,
  },
  relicFormulaNum: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  relicFormulaOp: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '700',
  },
  stepCopyBlock: {
    height: 108,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: SPACING.s2,
    gap: SPACING.s1 + 2,
  },
  stepCounter: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    fontWeight: '800',
    letterSpacing: LETTER_SPACING.overline,
    textTransform: 'uppercase',
  },
  stepTitle: {
    fontSize: TYPOGRAPHY.title2.fontSize,
    lineHeight: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  stepDesc: {
    fontSize: TYPOGRAPHY.body.fontSize,
    lineHeight: 21,
    textAlign: 'center',
  },
  tipRow: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: SPACING.s2,
  },
  tipLine: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: 18,
    textAlign: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.s2,
    paddingVertical: SPACING.s1,
  },
  dot: {
    height: 7,
    borderRadius: RADIUS.full,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.s3,
    marginTop: SPACING.s1,
  },
  footerFull: {
    flex: 1,
  },
  footerHalf: {
    flex: 1,
  },
});
