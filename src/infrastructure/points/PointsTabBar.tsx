import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { AnimatedScale, MOTION_SPRINGS, useReducedMotion } from '../motion';
import {
  BORDER_WIDTH,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  type Theme,
} from '../theme';

export type PointsTabId = 'GLOBAL' | 'MINE';

export interface PointsTabBarProps {
  readonly activeTab: PointsTabId;
  readonly globalLabel: string;
  readonly mineLabel: string;
  readonly theme: Theme;
  readonly onSelectTab: (tab: PointsTabId) => void;
}

const TRACK_PADDING = SPACING.s1;
const TAB_GAP = SPACING.s1;

export function PointsTabBar({
  activeTab,
  globalLabel,
  mineLabel,
  theme,
  onSelectTab,
}: PointsTabBarProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const reduceMotion = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState(0);

  const tabs: readonly { readonly id: PointsTabId; readonly label: string; readonly testID: string }[] = [
    { id: 'GLOBAL', label: globalLabel, testID: 'points-tab-global' },
    { id: 'MINE', label: mineLabel, testID: 'points-tab-mine' },
  ];

  const activeIndex = activeTab === 'GLOBAL' ? 0 : 1;
  const indicatorWidth =
    trackWidth > 0 ? (trackWidth - TRACK_PADDING * 2 - TAB_GAP) / 2 : 0;
  const indicatorTranslateX = activeIndex * (indicatorWidth + TAB_GAP);

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth > 0 && nextWidth !== trackWidth) {
      setTrackWidth(nextWidth);
    }
  };

  return (
    <View
      testID="points-tab-bar"
      accessibilityRole="tablist"
      style={styles.container}
      onLayout={handleLayout}
    >
      {indicatorWidth > 0 ? (
        <AnimatedScale
          testID="points-tab-indicator"
          scale={1}
          translateX={indicatorTranslateX}
          spring={MOTION_SPRINGS.snappy}
          reduceMotion={reduceMotion}
          style={[styles.indicator, { width: indicatorWidth }]}
        >
          <View style={styles.indicatorFill} />
        </AnimatedScale>
      ) : null}

      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <Pressable
            key={tab.id}
            testID={tab.testID}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            onPress={() => onSelectTab(tab.id)}
            style={({ pressed }) => [
              styles.tab,
              indicatorWidth === 0 && isActive && styles.tabFallbackActive,
              pressed && styles.tabPressed,
            ]}
          >
            <Text
              numberOfLines={1}
              style={[styles.tabLabel, isActive ? styles.tabLabelActive : styles.tabLabelInactive]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    container: {
      position: 'relative',
      flexDirection: 'row',
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.full,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      padding: TRACK_PADDING,
      gap: TAB_GAP,
    },
    indicator: {
      position: 'absolute',
      top: TRACK_PADDING,
      bottom: TRACK_PADDING,
      left: TRACK_PADDING,
      pointerEvents: 'none',
    },
    indicatorFill: {
      flex: 1,
      backgroundColor: theme.surface,
      borderRadius: RADIUS.full,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      ...theme.shadowLow,
    },
    tab: {
      flex: 1,
      minHeight: SPACING.touchTargetMin - 4,
      borderRadius: RADIUS.full,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s2,
      zIndex: 1,
    },
    tabFallbackActive: {
      backgroundColor: theme.surface,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      ...theme.shadowLow,
    },
    tabPressed: {
      opacity: 0.8,
    },
    tabLabel: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '700',
    },
    tabLabelActive: {
      color: theme.textPrimary,
    },
    tabLabelInactive: {
      color: theme.textSecondary,
    },
  });
}
