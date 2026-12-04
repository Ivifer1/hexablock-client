import { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type {
  IPauseController,
  ITextCatalog,
  IThemeController,
  LocaleCode,
} from '../../application/ports';
import type { PauseViewDTO } from '../../application/dtos';
import { UI_SOUND_EFFECTS } from '../audio';
import { AnimatedFade, MOTION_TIMINGS, useReducedMotion } from '../motion';
import {
  BORDER_WIDTH,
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
import { MusicNoteIcon, SoundEffectsIcon } from '../ui-icons/SettingsIcons';
import { PauseConfirmDialog } from './PauseConfirmDialog';

export interface PauseAudioQuickControls {
  readonly sfxEnabled: boolean;
  readonly musicEnabled: boolean;
  readonly onToggleSfx: (enabled: boolean) => void;
  readonly onToggleMusic: (enabled: boolean) => void;
}

export interface PauseOverlayProps {
  readonly view: PauseViewDTO | null;
  readonly controller: IPauseController;
  readonly textCatalog: ITextCatalog;
  readonly themeController?: IThemeController;
  readonly locale?: LocaleCode;
  readonly audioControls?: PauseAudioQuickControls;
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
  audioControls,
}: PauseOverlayProps) {
  const { theme, isDark } = useTheme(themeController);
  const reduceMotion = useReducedMotion();
  const isOpen = Boolean(view?.isOpen);
  const [isRendered, setIsRendered] = useState(isOpen);
  const [cachedView, setCachedView] = useState<PauseViewDTO | null>(
    isOpen ? view : null,
  );

  if (isOpen && (!isRendered || cachedView !== view)) {
    setIsRendered(true);
    setCachedView(view);
  }

  const activeView = isOpen ? view : cachedView;
  const resolvedAccent = resolveAccentColor(activeView?.accentColor, theme);
  const styles = useMemo(
    () => createStyles(theme, resolvedAccent),
    [theme, resolvedAccent],
  );

  if (!isRendered || !activeView) {
    return null;
  }

  const titleText = textCatalog.resolve(activeView.title, locale);
  const modeNameText = textCatalog.resolve(activeView.modeName, locale);
  const levelText = activeView.levelLabel
    ? textCatalog.resolve(activeView.levelLabel, locale)
    : null;
  const contextText = levelText ? `${modeNameText} · ${levelText}` : modeNameText;

  const resumeLabel = textCatalog.resolve('pause.resume', locale);
  const restartLabel = textCatalog.resolve('pause.restart', locale);
  const settingsLabel = textCatalog.resolve('pause.settings', locale);
  const sfxLabel = textCatalog.resolve('pause.sfx', locale);
  const musicLabel = textCatalog.resolve('pause.music', locale);
  const exitLabel = textCatalog.resolve('pause.exit', locale);

  return (
    <Modal
      visible={isRendered}
      transparent
      animationType="none"
      onRequestClose={() => {
        if (isOpen) controller.handleBack();
      }}
    >
      <AnimatedFade
        triggerKey="pause-backdrop"
        visible={isOpen}
        onExited={() => setIsRendered(false)}
        animateOnMount
        fromOpacity={0}
        durationMs={MOTION_TIMINGS.screenTransition.durationMs}
        reduceMotion={reduceMotion}
        style={styles.backdropWrapper}
      >
        <View accessibilityViewIsModal style={styles.backdrop}>
          <Pressable
            testID="pause-overlay-backdrop"
            accessibilityRole="button"
            accessibilityLabel={
              activeView.confirmation
                ? textCatalog.resolve(activeView.confirmation.cancelLabel, locale)
                : resumeLabel
            }
            onPress={() => {
              if (isOpen) controller.handleBack();
            }}
            style={StyleSheet.absoluteFill}
          />
          <AnimatedFade
            triggerKey={activeView.confirmation ? 'confirm' : 'pause'}
            visible={isOpen}
            animateOnMount
            fromOpacity={0}
            fromScale={0.96}
            durationMs={MOTION_TIMINGS.screenTransition.durationMs}
            reduceMotion={reduceMotion}
            style={styles.dialogContainer}
          >
            {activeView.confirmation ? (
              <PauseConfirmDialog
                title={textCatalog.resolve(activeView.confirmation.title, locale)}
                message={textCatalog.resolve(activeView.confirmation.message, locale)}
                cancelLabel={textCatalog.resolve(activeView.confirmation.cancelLabel, locale)}
                confirmLabel={textCatalog.resolve(activeView.confirmation.confirmLabel, locale)}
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
                  <Text style={styles.contextText}>{contextText}</Text>
                </View>

                {audioControls ? (
                  <View style={styles.audioRow}>
                    <AppButton
                      testID="pause-sfx-toggle"
                      label={sfxLabel}
                      onPress={() => audioControls.onToggleSfx(!audioControls.sfxEnabled)}
                      theme={theme}
                      isDark={isDark}
                      variant={audioControls.sfxEnabled ? 'primary' : 'secondary'}
                      size="m"
                      shape="pill"
                      soundEffect={audioControls.sfxEnabled ? UI_SOUND_EFFECTS.UI_TOGGLE : 'none'}
                      style={[
                        styles.audioButton,
                        !audioControls.sfxEnabled && styles.audioButtonMuted,
                      ]}
                      leftIcon={({ color }) => (
                        <SoundEffectsIcon
                          color={audioControls.sfxEnabled ? color : theme.textSecondary}
                          size={ICON_SIZE.sm + 2}
                          muted={!audioControls.sfxEnabled}
                        />
                      )}
                    />

                    <AppButton
                      testID="pause-music-toggle"
                      label={musicLabel}
                      onPress={() =>
                        audioControls.onToggleMusic(!audioControls.musicEnabled)
                      }
                      theme={theme}
                      isDark={isDark}
                      variant={audioControls.musicEnabled ? 'primary' : 'secondary'}
                      size="m"
                      shape="pill"
                      soundEffect={UI_SOUND_EFFECTS.UI_TOGGLE}
                      style={[
                        styles.audioButton,
                        !audioControls.musicEnabled && styles.audioButtonMuted,
                      ]}
                      leftIcon={({ color }) => (
                        <MusicNoteIcon
                          color={audioControls.musicEnabled ? color : theme.textSecondary}
                          size={ICON_SIZE.sm + 2}
                          muted={!audioControls.musicEnabled}
                        />
                      )}
                    />
                  </View>
                ) : null}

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

                  {activeView.canOpenSettings ? (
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
          </AnimatedFade>
        </View>
      </AnimatedFade>
    </Modal>
  );
}

function createStyles(theme: Theme, accentColor: string) {
  return StyleSheet.create({
    backdropWrapper: {
      flex: 1,
    },
    backdrop: {
      flex: 1,
      backgroundColor: theme.backdrop,
      alignItems: 'center',
      justifyContent: 'center',
      padding: SPACING.s6,
    },
    dialogContainer: {
      width: '100%',
      alignItems: 'center',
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
    contextText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '600',
      color: accentColor,
    },
    audioRow: {
      width: '100%',
      flexDirection: 'row',
      gap: SPACING.s3,
      marginBottom: SPACING.s4,
    },
    audioButton: {
      flex: 1,
    },
    audioButtonMuted: {
      opacity: 0.58,
    },
    actions: {
      width: '100%',
      gap: SPACING.s3,
    },
  });
}
