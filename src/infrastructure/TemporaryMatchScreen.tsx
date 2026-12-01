import { useEffect, useMemo } from 'react';
import {
  AppState,
  BackHandler,
  Platform,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type {
  ITextCatalog,
  IThemeController,
  SupportedLocale,
} from '../application/ports';
import type { LevelNumber } from '../application/value-objects';
import { computeHomeLayoutMetrics } from './homeLayout';
import {
  BORDER_WIDTH,
  ICON_SIZE,
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TINT_RATIO,
  TYPOGRAPHY,
  blendHex,
  resolveAccentColor,
  useTheme,
  type Theme,
} from './theme';
import { AppButton, MenuScreenShell } from './ui';
import { BackArrowIcon } from './ui-icons/SettingsIcons';
import { FlagFinishIcon, TrophyIcon } from './ui-icons/OutcomeIcons';
import { PauseBarsIcon } from './ui-icons/PauseIcons';

export interface TemporaryMatchScreenProps {
  readonly gameTitle: string;
  readonly levelNumber?: LevelNumber | null;
  readonly accentColor?: string;
  readonly canPreviewVictory: boolean;
  readonly canPreviewDefeat: boolean;
  readonly onPreviewVictory: () => void;
  readonly onPreviewDefeat: () => void;
  readonly onBack: () => void;
  readonly onPause?: () => void;
  readonly textCatalog: ITextCatalog;
  readonly themeController?: IThemeController;
  readonly locale?: SupportedLocale;
}

/**
 * Temporary placeholder match screen displayed while the game engine and backend
 * are under construction. Lets the team jump directly to Screen 06 (Victory) and
 * Screen 07 (Defeat) for the active game mode.
 */
export function TemporaryMatchScreen({
  gameTitle,
  levelNumber = null,
  accentColor,
  canPreviewVictory,
  canPreviewDefeat,
  onPreviewVictory,
  onPreviewDefeat,
  onBack,
  onPause,
  textCatalog,
  themeController,
  locale = 'es',
}: TemporaryMatchScreenProps) {
  const { theme, isDark } = useTheme(themeController);
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();

  const layout = computeHomeLayoutMetrics(
    viewportWidth,
    viewportHeight,
    Platform.OS,
    Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 0) : 0,
  );

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (onPause) {
        onPause();
      } else {
        onBack();
      }
      return true;
    });
    return () => {
      subscription.remove();
    };
  }, [onBack, onPause]);

  useEffect(() => {
    if (!onPause) {
      return undefined;
    }
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        onPause();
      }
    });
    return () => {
      subscription.remove();
    };
  }, [onPause]);

  const resolvedAccent = resolveAccentColor(accentColor, theme);
  const styles = useMemo(() => createStyles(theme, resolvedAccent), [theme, resolvedAccent]);

  const backLabel = textCatalog.resolve('common.back', locale);
  const pauseLabel = textCatalog.resolve('game.pause', locale);
  const badgeLabel = textCatalog.resolve('temp_match.badge', locale);
  const subtitleText = textCatalog.resolve('temp_match.subtitle', locale);
  const viewVictoryLabel = textCatalog.resolve('temp_match.view_victory', locale);
  const viewDefeatLabel = textCatalog.resolve('temp_match.view_defeat', locale);
  const levelLabel =
    levelNumber !== null
      ? textCatalog.resolve(
          { key: 'common.level_n', parameters: { n: levelNumber } },
          locale,
        )
      : null;

  return (
    <MenuScreenShell
      theme={theme}
      isDark={isDark}
      horizontalPadding={layout.horizontalPadding}
      topSafeInset={layout.topSafeInset}
      scrollable
      centerBody
      bodyPaddingBottom={layout.bottomSafeInset + SPACING.s6}
      header={
        <View style={styles.header}>
          <AppButton
            testID="temp-match-back-button"
            label={backLabel}
            onPress={onBack}
            theme={theme}
            isDark={isDark}
            variant="ghost"
            size="m"
            leftIcon={({ color, size }) => <BackArrowIcon color={color} size={size} />}
          />
          {onPause ? (
            <AppButton
              testID="temp-match-pause-button"
              label={pauseLabel}
              onPress={onPause}
              theme={theme}
              isDark={isDark}
              variant="secondary"
              size="m"
              leftIcon={({ color, size }) => <PauseBarsIcon color={color} size={size} />}
            />
          ) : null}
        </View>
      }
    >
      <View testID="temp-match-card" style={styles.card}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badgeLabel}</Text>
        </View>

        <Text testID="temp-match-game-title" accessibilityRole="header" style={styles.title}>
          {gameTitle}
        </Text>

        {levelLabel ? (
          <Text testID="temp-match-level-label" style={styles.levelLabel}>
            {levelLabel}
          </Text>
        ) : null}

        <Text style={styles.subtitle}>{subtitleText}</Text>

        <View style={styles.actions}>
          <View style={styles.actionGroup}>
            <AppButton
              testID="temp-match-view-victory-button"
              label={viewVictoryLabel}
              onPress={onPreviewVictory}
              disabled={!canPreviewVictory}
              theme={theme}
              isDark={isDark}
              variant="primary"
              size="l"
              fullWidth
              leftIcon={({ color }) => <TrophyIcon color={color} size={ICON_SIZE.md} />}
            />
            {!canPreviewVictory ? (
              <Text testID="temp-match-victory-hint" style={styles.unavailableHint}>
                {textCatalog.resolve('temp_match.victory_unavailable', locale)}
              </Text>
            ) : null}
          </View>

          <View style={styles.actionGroup}>
            <AppButton
              testID="temp-match-view-defeat-button"
              label={viewDefeatLabel}
              onPress={onPreviewDefeat}
              disabled={!canPreviewDefeat}
              theme={theme}
              isDark={isDark}
              variant="secondary"
              size="l"
              fullWidth
              leftIcon={({ color }) => <FlagFinishIcon color={color} size={ICON_SIZE.md} />}
            />
            {!canPreviewDefeat ? (
              <Text testID="temp-match-defeat-hint" style={styles.unavailableHint}>
                {textCatalog.resolve('temp_match.defeat_unavailable', locale)}
              </Text>
            ) : null}
          </View>
        </View>
      </View>
    </MenuScreenShell>
  );
}

function createStyles(theme: Theme, accentColor: string) {
  return StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    card: {
      width: '100%',
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      paddingHorizontal: SPACING.s5,
      paddingVertical: SPACING.s6,
      alignItems: 'center',
      gap: SPACING.s4,
      ...theme.shadowMedium,
    },
    badge: {
      backgroundColor: blendHex(theme.surface, accentColor, TINT_RATIO.soft),
      borderRadius: RADIUS.full,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: blendHex(theme.surface, accentColor, TINT_RATIO.strong),
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s1,
    },
    badgeText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: accentColor,
      letterSpacing: LETTER_SPACING.overline,
    },
    title: {
      fontSize: TYPOGRAPHY.title1.fontSize,
      lineHeight: TYPOGRAPHY.title1.lineHeight,
      fontWeight: TYPOGRAPHY.title1.fontWeight,
      color: theme.textPrimary,
      textAlign: 'center',
    },
    levelLabel: {
      fontSize: TYPOGRAPHY.subtitle.fontSize,
      lineHeight: TYPOGRAPHY.subtitle.lineHeight,
      fontWeight: TYPOGRAPHY.subtitle.fontWeight,
      color: accentColor,
      textAlign: 'center',
    },
    subtitle: {
      fontSize: TYPOGRAPHY.body.fontSize,
      lineHeight: TYPOGRAPHY.body.lineHeight,
      fontWeight: TYPOGRAPHY.body.fontWeight,
      color: theme.textSecondary,
      textAlign: 'center',
    },
    actions: {
      width: '100%',
      gap: SPACING.s3,
      paddingTop: SPACING.s2,
    },
    actionGroup: {
      width: '100%',
      gap: SPACING.s1,
    },
    unavailableHint: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: TYPOGRAPHY.caption.fontWeight,
      color: theme.textTertiary,
      textAlign: 'center',
    },
  });
}
