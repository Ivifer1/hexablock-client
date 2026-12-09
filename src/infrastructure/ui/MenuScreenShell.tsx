import { useMemo, useState, type ReactNode } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SvgXml } from 'react-native-svg';
import { AnimatedFade, MOTION_TIMINGS, useReducedMotion } from '../motion';
import { SPACING, type Theme } from '../theme';
import { MenuBackground } from './MenuBackground';

const DEFAULT_FLOATING_BOTTOM_MENU_HEIGHT = 104;
const BOTTOM_FADE_OVERHANG = 36;

function buildBottomFadeSvg(color: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 10 100" preserveAspectRatio="none">
    <defs>
      <linearGradient id="menuBottomFade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${color}" stop-opacity="0" />
        <stop offset="38%" stop-color="${color}" stop-opacity="0.78" />
        <stop offset="68%" stop-color="${color}" stop-opacity="0.96" />
        <stop offset="100%" stop-color="${color}" stop-opacity="1" />
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="10" height="100" fill="url(#menuBottomFade)" />
  </svg>`;
}

export interface MenuScreenShellProps {
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly horizontalPadding: number;
  readonly topSafeInset: number;
  readonly header: ReactNode;
  readonly children: ReactNode;
  readonly bottomMenu?: ReactNode;
  readonly overlay?: ReactNode;
  readonly scrollable?: boolean;
  readonly centerBody?: boolean;
  readonly bodyPaddingTop?: number;
  readonly bodyPaddingBottom?: number;
  readonly transitionKey?: string;
}

/**
 * Standardized layout shell for primary menu screens.
 * Keeps SafeArea, decorated background, horizontal margins, and header slot
 * aligned at the exact same position while scrolling only the body below.
 */
export function MenuScreenShell({
  theme,
  isDark,
  horizontalPadding,
  topSafeInset,
  header,
  children,
  bottomMenu,
  overlay,
  scrollable = false,
  centerBody = false,
  bodyPaddingTop,
  bodyPaddingBottom,
  transitionKey = 'screen-enter',
}: MenuScreenShellProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const reduceMotion = useReducedMotion();
  const floatBottomMenu = scrollable && Boolean(bottomMenu);
  const [bottomMenuHeight, setBottomMenuHeight] = useState(
    DEFAULT_FLOATING_BOTTOM_MENU_HEIGHT,
  );
  const bottomFadeSvg = useMemo(
    () => (floatBottomMenu ? buildBottomFadeSvg(theme.bg) : ''),
    [floatBottomMenu, theme.bg],
  );
  const effectiveScrollPaddingBottom =
    (bodyPaddingBottom ?? SPACING.s6) + (floatBottomMenu ? bottomMenuHeight : 0);

  const handleFloatingBottomMenuLayout = (event: LayoutChangeEvent) => {
    const nextHeight = Math.round(event.nativeEvent.layout.height);
    if (nextHeight > 0 && nextHeight !== bottomMenuHeight) {
      setBottomMenuHeight(nextHeight);
    }
  };

  return (
    <SafeAreaView style={styles.page}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <MenuBackground theme={theme} isDark={isDark} />

      <View style={styles.content}>
        <AnimatedFade
          triggerKey={transitionKey}
          animateOnMount
          fromOpacity={0}
          fromScale={0.96}
          durationMs={MOTION_TIMINGS.screenTransition.durationMs}
          reduceMotion={reduceMotion}
          style={styles.transitionArea}
        >
          <View
            testID="menu-screen-header-slot"
            style={[
              styles.headerSlot,
              {
                paddingHorizontal: horizontalPadding,
                paddingTop: topSafeInset,
              },
            ]}
          >
            {header ? <View style={styles.headerInner}>{header}</View> : null}
          </View>

          {scrollable ? (
            <ScrollView
              testID="menu-screen-scroll"
              style={styles.scroll}
              contentInsetAdjustmentBehavior="never"
              automaticallyAdjustContentInsets={false}
              contentContainerStyle={[
                styles.scrollContent,
                centerBody && styles.scrollContentCentered,
                {
                  paddingHorizontal: horizontalPadding,
                  paddingTop: bodyPaddingTop ?? SPACING.s4,
                  paddingBottom: effectiveScrollPaddingBottom,
                },
              ]}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.scrollInner}>{children}</View>
            </ScrollView>
          ) : (
            <View
              testID="menu-screen-body"
              style={[
                styles.fixedBody,
                centerBody && styles.fixedBodyCentered,
                {
                  paddingHorizontal: horizontalPadding,
                  paddingTop: bodyPaddingTop ?? 0,
                  paddingBottom: bodyPaddingBottom ?? 0,
                },
              ]}
            >
              {centerBody ? (
                <View style={styles.fixedBodyInner}>{children}</View>
              ) : (
                children
              )}
            </View>
          )}
        </AnimatedFade>

        {floatBottomMenu ? (
          <View
            testID="menu-screen-floating-bottom-menu"
            style={styles.floatingBottomMenu}
            pointerEvents="box-none"
            onLayout={handleFloatingBottomMenuLayout}
          >
            <View
              style={[
                styles.bottomFadeScrim,
                { height: bottomMenuHeight + BOTTOM_FADE_OVERHANG },
              ]}
              pointerEvents="none"
            >
              <SvgXml
                testID="menu-screen-bottom-fade"
                xml={bottomFadeSvg}
                width="100%"
                height="100%"
              />
            </View>
            {bottomMenu}
          </View>
        ) : (
          bottomMenu
        )}
      </View>

      {overlay}
    </SafeAreaView>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    page: {
      flex: 1,
      backgroundColor: theme.bg,
    },
    content: {
      flex: 1,
      width: '100%',
      alignSelf: 'center',
    },
    transitionArea: {
      flex: 1,
      width: '100%',
    },
    headerSlot: {
      width: '100%',
    },
    headerInner: {
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
      minHeight: SPACING.touchTargetMin,
      justifyContent: 'center',
    },
    scroll: {
      flex: 1,
      width: '100%',
    },
    scrollContent: {
      flexGrow: 1,
    },
    scrollContentCentered: {
      justifyContent: 'center',
    },
    scrollInner: {
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
      gap: SPACING.s4,
    },
    fixedBody: {
      flex: 1,
      width: '100%',
      overflow: 'hidden',
    },
    fixedBodyCentered: {
      justifyContent: 'center',
    },
    fixedBodyInner: {
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
      gap: SPACING.s3,
    },
    floatingBottomMenu: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
    },
    bottomFadeScrim: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
    },
  });
}
