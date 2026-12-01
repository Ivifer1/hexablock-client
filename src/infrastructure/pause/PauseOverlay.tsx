import { useMemo } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type {
  IPauseController,
  ITextCatalog,
  IThemeController,
  LocaleCode,
} from '../../application/ports';
import type { PauseViewDTO } from '../../application/value-objects';
import {
  BORDER_WIDTH,
  COMPONENT_SIZE,
  ICON_SIZE,
  RADIUS,
  SPACING,
  TINT_RATIO,
  TYPOGRAPHY,
  blendHex,
  resolveAccentColor,
  useTheme,
  type Theme,
} from '../theme';
import { AppButton, type AppButtonVariantStrategy } from '../ui';
import {
  PauseBarsIcon,
  PauseSettingsGearIcon,
  PlayTriangleIcon,
  RestartIcon,
} from '../ui-icons/PauseIcons';
import { PauseConfirmDialog } from './PauseConfirmDialog';

export interface PauseOverlayProps {
  readonly view: PauseViewDTO | null;
  readonly controller: IPauseController;
  readonly textCatalog: ITextCatalog;
  readonly themeController?: IThemeController;
  readonly locale?: LocaleCode;
}

const CARD_MAX_WIDTH = 326;
const BADGE_SIZE = 56;

const DANGER_LINK_VARIANT: AppButtonVariantStrategy = (theme) => ({
  backgroundColor: 'transparent',
  borderColor: 'transparent',
  borderWidth: 0,
  textColor: theme.danger,
  iconColor: theme.danger,
  fontWeight: '600',
});

export function PauseOverlay({
  view,
  controller,
  textCatalog,
  themeController,
  locale = 'es',
}: PauseOverlayProps) {
  const { theme, isDark } = useTheme(themeController);
  const resolvedAccent = resolveAccentColor(view?.accentColor, theme);
  const styles = useMemo(
    () => createStyles(theme, resolvedAccent),
    [theme, resolvedAccent],
  );

  if (!view || !view.isOpen) {
    return null;
  }

  const titleText = textCatalog.resolve(view.title, locale);
  const modeNameText = textCatalog.resolve(view.modeName, locale);
  const levelText = view.levelLabel
    ? textCatalog.resolve(view.levelLabel, locale)
    : null;
  const contextText = levelText ? `${modeNameText} · ${levelText}` : modeNameText;

  const resumeLabel = textCatalog.resolve('pause.resume', locale);
  const restartLabel = textCatalog.resolve('pause.restart', locale);
  const settingsLabel = textCatalog.resolve('pause.settings', locale);
  const exitLabel = textCatalog.resolve('pause.exit', locale);

  return (
    <Modal
      visible={view.isOpen}
      transparent
      animationType="fade"
      onRequestClose={() => controller.handleBack()}
    >
      <View accessibilityViewIsModal style={styles.backdrop}>
        <Pressable
          testID="pause-overlay-backdrop"
          accessibilityRole="button"
          accessibilityLabel={
            view.confirmation
              ? textCatalog.resolve(view.confirmation.cancelLabel, locale)
              : resumeLabel
          }
          onPress={() => controller.handleBack()}
          style={StyleSheet.absoluteFill}
        />
        {view.confirmation ? (
          <PauseConfirmDialog
            title={textCatalog.resolve(view.confirmation.title, locale)}
            message={textCatalog.resolve(view.confirmation.message, locale)}
            cancelLabel={textCatalog.resolve(view.confirmation.cancelLabel, locale)}
            confirmLabel={textCatalog.resolve(view.confirmation.confirmLabel, locale)}
            theme={theme}
            isDark={isDark}
            onCancel={() => controller.resolveConfirmation(false)}
            onConfirm={() => controller.resolveConfirmation(true)}
          />
        ) : (
          <View testID="pause-overlay-card" style={styles.card}>
            <View style={styles.iconBadge}>
              <PauseBarsIcon color={theme.primary} size={ICON_SIZE.lg + 4} />
            </View>

            <Text accessibilityRole="header" style={styles.title}>
              {titleText}
            </Text>

            <View testID="pause-context-pill" style={styles.contextPill}>
              <View style={styles.contextDot} />
              <Text style={styles.contextText}>{contextText}</Text>
            </View>

            <View style={styles.actions}>
              <AppButton
                testID="pause-resume-button"
                label={resumeLabel}
                onPress={() => controller.resume()}
                theme={theme}
                isDark={isDark}
                variant="primary"
                size="l"
                fullWidth
                leftIcon={({ color }) => (
                  <PlayTriangleIcon color={color} size={ICON_SIZE.md} />
                )}
              />

              <AppButton
                testID="pause-restart-button"
                label={restartLabel}
                onPress={() => controller.requestConfirmation('RESTART')}
                theme={theme}
                isDark={isDark}
                variant="secondary"
                size="l"
                fullWidth
                leftIcon={({ color }) => (
                  <RestartIcon color={color} size={ICON_SIZE.sm} />
                )}
              />

              {view.canOpenSettings ? (
                <AppButton
                  testID="pause-settings-button"
                  label={settingsLabel}
                  onPress={() => controller.openSettings()}
                  theme={theme}
                  isDark={isDark}
                  variant="secondary"
                  size="l"
                  fullWidth
                  leftIcon={({ color }) => (
                    <PauseSettingsGearIcon color={color} size={ICON_SIZE.sm} />
                  )}
                />
              ) : null}

              <AppButton
                testID="pause-exit-button"
                label={exitLabel}
                onPress={() => controller.requestConfirmation('EXIT')}
                theme={theme}
                isDark={isDark}
                variant={DANGER_LINK_VARIANT}
                size="m"
                fullWidth
              />
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

function createStyles(theme: Theme, accentColor: string) {
  return StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: theme.backdrop,
      alignItems: 'center',
      justifyContent: 'center',
      padding: SPACING.s6,
    },
    card: {
      width: '100%',
      maxWidth: CARD_MAX_WIDTH,
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      padding: SPACING.s6,
      alignItems: 'center',
      ...theme.shadowMedium,
    },
    iconBadge: {
      width: BADGE_SIZE,
      height: BADGE_SIZE,
      borderRadius: RADIUS.lg,
      backgroundColor: theme.surfaceSubdued,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: SPACING.s3,
    },
    title: {
      fontSize: TYPOGRAPHY.title1.fontSize,
      lineHeight: TYPOGRAPHY.title1.lineHeight,
      fontWeight: '800',
      color: theme.textPrimary,
      textAlign: 'center',
    },
    contextPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s1,
      marginTop: SPACING.s2,
      marginBottom: SPACING.s6,
      borderRadius: RADIUS.full,
      backgroundColor: blendHex(theme.surface, accentColor, TINT_RATIO.soft),
      borderWidth: BORDER_WIDTH.thin,
      borderColor: blendHex(theme.surface, accentColor, TINT_RATIO.strong),
    },
    contextDot: {
      width: COMPONENT_SIZE.modeDot,
      height: COMPONENT_SIZE.modeDot,
      borderRadius: RADIUS.full,
      backgroundColor: accentColor,
    },
    contextText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '600',
      color: accentColor,
    },
    actions: {
      width: '100%',
      gap: SPACING.s3,
    },
  });
}
