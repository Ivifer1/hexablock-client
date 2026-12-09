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
import {
  AnimatedFade,
  MOTION_TIMINGS,
  useReducedMotion,
} from '../motion';
import {
  BORDER_WIDTH,
  ICON_SIZE,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  useTheme,
  withAlpha,
  type Theme,
} from '../theme';
import {
  AppButton,
  EmblemMedal,
  HEADER_ACTION_ICON_SIZE,
  HeaderIconButton,
  ModalDepthStack,
  type AppButtonVariantStrategy,
} from '../ui';
import {
  HomeMenuIcon,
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
const EMBLEM_SIZE = 58;

const EXIT_LINK_VARIANT: AppButtonVariantStrategy = (theme) => ({
  backgroundColor: 'transparent',
  borderColor: 'transparent',
  borderWidth: 0,
  textColor: theme.textSecondary,
  iconColor: theme.textSecondary,
  fontWeight: '600',
});

const AUDIO_ACTIVE_TONAL_VARIANT: AppButtonVariantStrategy = (theme, isDark) => ({
  backgroundColor: withAlpha(theme.primary, isDark ? '24' : '18'),
  borderColor: withAlpha(theme.primary, isDark ? '59' : '4D'),
  borderWidth: BORDER_WIDTH.thin,
  textColor: theme.primary,
  iconColor: theme.primary,
  fontWeight: '700',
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
  const styles = useMemo(() => createStyles(theme), [theme]);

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
      <View accessibilityViewIsModal style={styles.modalRoot}>
        <AnimatedFade
          triggerKey="pause-backdrop"
          visible={isOpen}
          onExited={() => setIsRendered(false)}
          animateOnMount
          fromOpacity={0}
          durationMs={MOTION_TIMINGS.modalBackdrop.durationMs}
          exitDurationMs={MOTION_TIMINGS.modalExit.durationMs}
          reduceMotion={reduceMotion}
          style={styles.backdropLayer}
        >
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
        </AnimatedFade>

        <ModalDepthStack
          isOpen={isOpen}
          childData={activeView.confirmation}
          childKey={
            activeView.confirmation
              ? `confirm-${activeView.confirmation.kind}`
              : 'confirm'
          }
          reduceMotion={reduceMotion}
          renderChild={(confirmation) => (
            <PauseConfirmDialog
              kind={confirmation.kind}
              title={textCatalog.resolve(confirmation.title, locale)}
              message={textCatalog.resolve(confirmation.message, locale)}
              cancelLabel={textCatalog.resolve(confirmation.cancelLabel, locale)}
              confirmLabel={textCatalog.resolve(confirmation.confirmLabel, locale)}
              theme={theme}
              isDark={isDark}
              onCancel={() => controller.resolveConfirmation(false)}
              onConfirm={() => controller.resolveConfirmation(true)}
            />
          )}
          renderParent={() => (
            <View testID="pause-overlay-card" style={styles.card}>
                {activeView.canOpenSettings ? (
                  <View style={styles.settingsCorner}>
                    <HeaderIconButton
                      testID="pause-settings-button"
                      accessibilityLabel={settingsLabel}
                      onPress={() => controller.openSettings()}
                    >
                      <PauseSettingsGearIcon
                        color={theme.textPrimary}
                        size={HEADER_ACTION_ICON_SIZE}
                      />
                    </HeaderIconButton>
                  </View>
                ) : null}

                <EmblemMedal
                  color={theme.primary}
                  size={EMBLEM_SIZE}
                  isDark={isDark}
                  icon={<PauseBarsIcon color={theme.primaryFg} size={ICON_SIZE.lg} />}
                  style={styles.emblem}
                />

                <Text accessibilityRole="header" style={styles.title}>
                  {titleText}
                </Text>

                <Text testID="pause-context-pill" style={styles.contextText}>
                  {contextText}
                </Text>

                {audioControls ? (
                  <View style={styles.audioRow}>
                    <AppButton
                      testID="pause-sfx-toggle"
                      label={sfxLabel}
                      onPress={() => audioControls.onToggleSfx(!audioControls.sfxEnabled)}
                      theme={theme}
                      isDark={isDark}
                      variant={audioControls.sfxEnabled ? AUDIO_ACTIVE_TONAL_VARIANT : 'secondary'}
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
                      variant={audioControls.musicEnabled ? AUDIO_ACTIVE_TONAL_VARIANT : 'secondary'}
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

                  <AppButton
                    testID="pause-exit-button"
                    label={exitLabel}
                    onPress={() => controller.requestConfirmation('EXIT')}
                    theme={theme}
                    isDark={isDark}
                    variant={EXIT_LINK_VARIANT}
                    size="m"
                    fullWidth
                    leftIcon={({ color }) => (
                      <HomeMenuIcon color={color} size={ICON_SIZE.sm} />
                    )}
                  />
                </View>
              </View>
          )}
        />
      </View>
    </Modal>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    modalRoot: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: SPACING.s6,
    },
    backdropLayer: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: theme.backdrop,
    },
    card: {
      position: 'relative',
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
    settingsCorner: {
      position: 'absolute',
      top: SPACING.s3,
      right: SPACING.s3,
      zIndex: 1,
    },
    emblem: {
      marginBottom: SPACING.s3,
    },
    title: {
      fontSize: TYPOGRAPHY.title1.fontSize,
      lineHeight: TYPOGRAPHY.title1.lineHeight,
      fontWeight: '800',
      color: theme.textPrimary,
      textAlign: 'center',
    },
    contextText: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '600',
      color: theme.textSecondary,
      textAlign: 'center',
      marginTop: SPACING.s1,
      marginBottom: SPACING.s5,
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
