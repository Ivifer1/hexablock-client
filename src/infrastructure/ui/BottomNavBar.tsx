import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { STANDARD_SOUND_EFFECTS } from '../../application/ports';
import { useSoundEffects } from '../audio';
import { AnimatedScale, MOTION_SPRINGS, useReducedMotion } from '../motion';
import {
  BORDER_WIDTH,
  DARK_THEME,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  withAlpha,
  type Theme,
} from '../theme';

export interface BottomNavItemIconContext {
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly isDark: boolean;
  readonly color: string;
  readonly cutoutColor: string;
  readonly iconSize: number;
  readonly activeSlotSize: number;
}

export interface BottomNavItem<TKey extends string = string> {
  readonly key: TKey;
  readonly label: string;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
  readonly prominent?: boolean;
  readonly disabled?: boolean;
  readonly onPress: () => void;
  readonly renderIcon: (ctx: BottomNavItemIconContext) => ReactNode;
}

export interface BottomNavBarProps<TKey extends string = string> {
  readonly items: readonly BottomNavItem<TKey>[];
  readonly selectedKey: TKey;
  readonly height: number;
  readonly bottomSafeInset: number;
  readonly iconSize: number;
  readonly theme: Theme;
  readonly isDark?: boolean;
}

let lastCommittedNavKey: string | null = null;

export function BottomNavBar<TKey extends string = string>({
  items,
  selectedKey,
  height,
  bottomSafeInset,
  iconSize,
  theme,
  isDark: isDarkProp,
}: BottomNavBarProps<TKey>) {
  const isDark = isDarkProp ?? theme.bg === DARK_THEME.bg;
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const reduceMotion = useReducedMotion();
  const sfx = useSoundEffects();
  const activeSlotSize = Math.round(iconSize * 1.25);
  const hasProminentItem = items.some((item) => Boolean(item.prominent));

  const [previousKey] = useState<string | null>(() => lastCommittedNavKey);

  useEffect(() => {
    lastCommittedNavKey = selectedKey;
  }, [selectedKey]);

  const didSwitchScreen = previousKey !== null && previousKey !== selectedKey;
  const activeAccent = isDark ? theme.primaryHover : theme.primary;
  const dockHeight = Math.max(58, height - SPACING.s2);

  return (
    <View
      testID="bottom-nav-bar"
      style={[
        styles.outer,
        {
          paddingTop: hasProminentItem ? SPACING.s4 : SPACING.s1,
          paddingBottom: Math.max(SPACING.s2, bottomSafeInset),
        },
      ]}
    >
      <View testID="bottom-nav-dock" style={[styles.dock, { height: dockHeight }]}>
        {items.map((item) => {
          const isDisabled = Boolean(item.disabled);
          const isSelected = !isDisabled && selectedKey === item.key;
          const wasSelected = didSwitchScreen && previousKey === item.key;
          const iconColor = isSelected ? activeAccent : theme.textSecondary;

          const handlePress = isDisabled
            ? undefined
            : () => {
                sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
                item.onPress();
              };

          if (item.prominent) {
            const targetTranslateY = isSelected ? -18 : -6;
            const targetScale = isSelected ? 1.06 : 0.94;
            const initialTranslateY = didSwitchScreen
              ? wasSelected
                ? -18
                : -6
              : targetTranslateY;
            const initialScale = didSwitchScreen
              ? wasSelected
                ? 1.06
                : 0.94
              : targetScale;

            return (
              <View key={item.key} style={styles.prominentSlot}>
                <AnimatedScale
                  scale={targetScale}
                  translateY={targetTranslateY}
                  initialScale={initialScale}
                  initialTranslateY={initialTranslateY}
                  spring={MOTION_SPRINGS.tileSelection}
                  reduceMotion={reduceMotion}
                  style={styles.prominentMotion}
                >
                  <Pressable
                    testID={item.testID}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected, disabled: isDisabled }}
                    accessibilityLabel={item.accessibilityLabel ?? item.label}
                    disabled={isDisabled}
                    onPress={handlePress}
                    style={({ pressed }) => [
                      styles.prominentButton,
                      isDisabled && styles.disabledItem,
                      pressed && !isDisabled && styles.pressedProminent,
                    ]}
                  >
                    <View
                      style={[
                        styles.prominentIconWrap,
                        Platform.OS === 'web'
                          ? {
                              filter: isSelected
                                ? `drop-shadow(0px 4px 14px ${withAlpha(theme.primary, isDark ? '73' : '4D')})`
                                : 'drop-shadow(0px 2px 6px rgba(0, 0, 0, 0.25))',
                            }
                          : isSelected
                            ? theme.shadowGlowPrimary
                            : theme.shadowLow,
                      ]}
                    >
                      {item.renderIcon({
                        selected: isSelected,
                        disabled: isDisabled,
                        isDark,
                        color: iconColor,
                        cutoutColor: theme.surface,
                        iconSize,
                        activeSlotSize,
                      })}
                    </View>
                    <Text
                      style={[
                        styles.prominentLabel,
                        isSelected && styles.prominentLabelSelected,
                      ]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                </AnimatedScale>
              </View>
            );
          }

          const pillTargetScale = isSelected ? 1.02 : 1;
          const pillInitialScale = didSwitchScreen
            ? isSelected
              ? 0.92
              : wasSelected
                ? 1.02
                : 1
            : pillTargetScale;

          return (
            <Pressable
              key={item.key}
              testID={item.testID}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected, disabled: isDisabled }}
              accessibilityLabel={item.accessibilityLabel ?? item.label}
              disabled={isDisabled}
              onPress={handlePress}
              style={({ pressed }) => [
                styles.sideSlot,
                isDisabled && styles.disabledItem,
                pressed && !isDisabled && styles.pressedItem,
              ]}
            >
              <AnimatedScale
                scale={pillTargetScale}
                initialScale={pillInitialScale}
                spring={MOTION_SPRINGS.snappy}
                reduceMotion={reduceMotion}
                style={[
                  styles.sidePill,
                  isSelected && styles.sidePillSelected,
                ]}
              >
                <View
                  style={[
                    styles.iconSlot,
                    { width: iconSize + 4, height: iconSize + 2 },
                  ]}
                >
                  {item.renderIcon({
                    selected: isSelected,
                    disabled: isDisabled,
                    isDark,
                    color: iconColor,
                    cutoutColor: theme.surface,
                    iconSize,
                    activeSlotSize,
                  })}
                </View>
                <Text
                  style={[styles.label, isSelected && styles.labelSelected]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </AnimatedScale>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function createStyles(theme: Theme, isDark: boolean) {
  const activeAccent = isDark ? theme.primaryHover : theme.primary;
  const activePillBg = withAlpha(activeAccent, isDark ? '26' : '1F');

  return StyleSheet.create({
    outer: {
      width: '100%',
      paddingHorizontal: SPACING.s4,
      alignItems: 'center',
      overflow: 'visible',
    },
    dock: {
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: SPACING.s2,
      paddingVertical: SPACING.s1,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      backgroundColor: theme.surface,
      overflow: 'visible',
      ...theme.shadowMedium,
    },
    sideSlot: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: SPACING.touchTargetMin,
    },
    sidePill: {
      minWidth: 68,
      paddingHorizontal: SPACING.s3,
      paddingVertical: 6,
      borderRadius: RADIUS.lg,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
    },
    sidePillSelected: {
      backgroundColor: activePillBg,
    },
    prominentSlot: {
      flex: 1,
      height: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'visible',
    },
    prominentMotion: {
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'visible',
    },
    prominentButton: {
      minWidth: 64,
      minHeight: SPACING.touchTargetMin,
      alignItems: 'center',
      justifyContent: 'center',
    },
    prominentIconWrap: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressedItem: { opacity: 0.78 },
    pressedProminent: { opacity: 0.92 },
    disabledItem: { opacity: 0.45 },
    iconSlot: { alignItems: 'center', justifyContent: 'center' },
    label: {
      fontSize: TYPOGRAPHY.caption.fontSize - 1,
      lineHeight: 14,
      fontWeight: TYPOGRAPHY.caption.fontWeight,
      color: theme.textSecondary,
    },
    labelSelected: {
      color: activeAccent,
      fontWeight: '700',
    },
    prominentLabel: {
      marginTop: -2,
      fontSize: TYPOGRAPHY.caption.fontSize - 1,
      lineHeight: 14,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    prominentLabelSelected: {
      color: activeAccent,
      fontWeight: '800',
    },
  });
}
