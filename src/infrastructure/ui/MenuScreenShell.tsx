import { useMemo, type ReactNode } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AnimatedFade, MOTION_TIMINGS, useReducedMotion } from '../motion';
import { SPACING, type Theme } from '../theme';
import { MenuBackground } from './MenuBackground';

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
                  paddingBottom: bodyPaddingBottom ?? SPACING.s6,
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

        {bottomMenu}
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
  });
}
