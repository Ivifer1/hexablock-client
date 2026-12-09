import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  SafeAreaView,
  StyleSheet,
  Text,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { IThemeController } from '../../application/ports';
import { useReducedMotion } from '../motion';
import { SPACING, TYPOGRAPHY, useTheme, type Theme } from '../theme';
import { AppLogo } from './AppLogo';
import { MenuBackground } from './MenuBackground';

export interface AppLoadingScreenProps {
  readonly title: string;
  readonly themeController?: IThemeController;
}

export function AppLoadingScreen({
  title,
  themeController,
}: AppLoadingScreenProps) {
  const { theme, isDark } = useTheme(themeController);
  const reduceMotion = useReducedMotion();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [opacity] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  const [scale] = useState(() => new Animated.Value(reduceMotion ? 1 : 0.92));

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      scale.setValue(1);
      return undefined;
    }
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 260,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 7,
        tension: 60,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [opacity, reduceMotion, scale]);

  return (
    <SafeAreaView testID="app-loading-screen" style={styles.page}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <MenuBackground theme={theme} isDark={isDark} />

      <Animated.View
        style={[
          styles.center,
          {
            opacity,
            transform: [{ scale }],
          },
        ]}
      >
        <AppLogo testID="app-loading-logo" size={96} />
        <Text style={styles.title}>{title}</Text>
        <ActivityIndicator
          testID="app-loading-spinner"
          size="small"
          color={theme.primary}
          style={styles.spinner}
        />
      </Animated.View>
    </SafeAreaView>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    page: {
      flex: 1,
      backgroundColor: theme.bg,
    },
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s3,
      paddingHorizontal: SPACING.s6,
    },
    title: {
      fontSize: TYPOGRAPHY.title1.fontSize,
      lineHeight: TYPOGRAPHY.title1.lineHeight,
      fontWeight: '800',
      letterSpacing: -0.4,
      color: theme.textPrimary,
    },
    spinner: {
      marginTop: SPACING.s2,
    },
  });
}
