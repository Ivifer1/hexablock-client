import { useEffect, useMemo, useSyncExternalStore } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Pressable,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type {
  IAuthActionController,
  IAuthFormController,
  IAuthMockModeController,
  ITextCatalog,
  IThemeController,
  SupportedLocale,
} from '../application/ports';
import type { AuthViewDTO } from '../application/dtos';
import { AuthErrorBanner } from './auth/AuthErrorBanner';
import { AuthHeader } from './auth/AuthHeader';
import { AuthTextField } from './auth/AuthTextField';
import { computeHomeLayoutMetrics } from './homeLayout';
import {
  BORDER_WIDTH,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  useTheme,
  type Theme,
} from './theme';
import { AppButton, AppLogo, MenuScreenShell } from './ui';

export interface AuthScreenProps {
  readonly view: AuthViewDTO;
  readonly formController: IAuthFormController;
  readonly actionController: IAuthActionController;
  readonly textCatalog: ITextCatalog;
  readonly themeController?: IThemeController;
  readonly locale?: SupportedLocale;
  readonly mockModeController?: IAuthMockModeController;
}

export function AuthScreen({
  view,
  formController,
  actionController,
  textCatalog,
  themeController,
  locale = 'es',
  mockModeController,
}: AuthScreenProps) {
  const { theme, isDark } = useTheme(themeController);
  const styles = useMemo(() => createStyles(theme), [theme]);
  const isMockEnabled = useSyncExternalStore(
    (onStoreChange) =>
      mockModeController
        ? mockModeController.subscribe(() => onStoreChange())
        : () => undefined,
    () => mockModeController?.isMockEnabled() ?? false,
    () => mockModeController?.isMockEnabled() ?? false,
  );
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();

  const layout = computeHomeLayoutMetrics(
    viewportWidth,
    viewportHeight,
    Platform.OS,
    Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 0) : 0,
  );

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      actionController.goBack();
      return true;
    });
    return () => {
      subscription.remove();
    };
  }, [actionController]);

  const isRegister = view.mode === 'REGISTER';
  const isSubmitting = view.status === 'SUBMITTING';
  const passwordVisibilityLabel = textCatalog.resolve(
    view.isPasswordVisible ? 'login.password_hide' : 'login.password_show',
    locale,
  );
  const confirmVisibilityLabel = textCatalog.resolve(
    view.isConfirmPasswordVisible ? 'login.password_hide' : 'login.password_show',
    locale,
  );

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
        <AuthHeader
          title={textCatalog.resolve(view.title, locale)}
          backLabel={textCatalog.resolve(view.backLabel, locale)}
          theme={theme}
          onBack={() => actionController.goBack()}
        />
      }
      overlay={
        mockModeController ? (
          <Pressable
            testID="auth-mock-toggle-button"
            accessibilityRole="switch"
            accessibilityState={{ checked: isMockEnabled }}
            accessibilityLabel={textCatalog.resolve(
              isMockEnabled ? 'auth.mock_on' : 'auth.mock_off',
              locale,
            )}
            onPress={() => mockModeController.toggleMock()}
            hitSlop={8}
            style={({ pressed }) => [
              styles.mockToggle,
              {
                right: layout.horizontalPadding,
                bottom: Math.max(layout.bottomSafeInset, SPACING.s3),
              },
              isMockEnabled && styles.mockToggleActive,
              pressed && styles.mockTogglePressed,
            ]}
          >
            <Text
              style={[
                styles.mockToggleLabel,
                isMockEnabled && styles.mockToggleLabelActive,
              ]}
            >
              {textCatalog.resolve(
                isMockEnabled ? 'auth.mock_on' : 'auth.mock_off',
                locale,
              )}
            </Text>
          </Pressable>
        ) : null
      }
    >
      <View testID="auth-brand-header" style={styles.brandBlock}>
        <AppLogo testID="auth-brand-logo" size={64} />
        <Text style={styles.brandTitle}>
          {textCatalog.resolve('app.title', locale)}
        </Text>
      </View>

      <View testID="auth-form-card" style={styles.card}>
        <AuthTextField
          testID="auth-identifier-input"
          label={textCatalog.resolve(
            isRegister ? 'register.identifier' : 'login.identifier',
            locale,
          )}
          placeholder={textCatalog.resolve(
            isRegister
              ? 'register.identifier_placeholder'
              : 'login.identifier_placeholder',
            locale,
          )}
          value={view.identifier}
          theme={theme}
          editable={!isSubmitting}
          textContentType="username"
          autoComplete="username"
          returnKeyType="next"
          errorText={
            view.fieldErrors.identifier
              ? textCatalog.resolve(view.fieldErrors.identifier, locale)
              : null
          }
          errorTestID="auth-identifier-error"
          onChangeText={(value) => formController.setIdentifier(value)}
          onBlur={() => formController.validateField('identifier')}
        />

        <AuthTextField
          testID="auth-password-input"
          label={textCatalog.resolve(
            isRegister ? 'register.password' : 'login.password',
            locale,
          )}
          placeholder={textCatalog.resolve(
            isRegister
              ? 'register.password_placeholder'
              : 'login.password_placeholder',
            locale,
          )}
          value={view.password}
          theme={theme}
          editable={!isSubmitting}
          secureTextEntry={!view.isPasswordVisible}
          isSecretVisible={view.isPasswordVisible}
          visibilityToggleLabel={passwordVisibilityLabel}
          visibilityToggleTestID="auth-password-visibility-toggle"
          onToggleVisibility={() => formController.togglePasswordVisibility()}
          textContentType={isRegister ? 'newPassword' : 'password'}
          autoComplete={isRegister ? 'new-password' : 'password'}
          returnKeyType={isRegister ? 'next' : 'done'}
          hintText={
            view.passwordHint
              ? textCatalog.resolve(view.passwordHint, locale)
              : null
          }
          errorText={
            view.fieldErrors.password
              ? textCatalog.resolve(view.fieldErrors.password, locale)
              : null
          }
          errorTestID="auth-password-error"
          onChangeText={(value) => formController.setPassword(value)}
          onBlur={() => formController.validateField('password')}
          onSubmitEditing={() => {
            if (!isRegister) {
              void actionController.submit();
            }
          }}
        />

        {isRegister ? (
          <AuthTextField
            testID="auth-confirm-password-input"
            label={textCatalog.resolve('register.confirm', locale)}
            placeholder={textCatalog.resolve('register.confirm_placeholder', locale)}
            value={view.confirmPassword}
            theme={theme}
            editable={!isSubmitting}
            secureTextEntry={!view.isConfirmPasswordVisible}
            isSecretVisible={view.isConfirmPasswordVisible}
            visibilityToggleLabel={confirmVisibilityLabel}
            visibilityToggleTestID="auth-confirm-visibility-toggle"
            onToggleVisibility={() =>
              formController.toggleConfirmPasswordVisibility()
            }
            textContentType="newPassword"
            autoComplete="new-password"
            returnKeyType="done"
            errorText={
              view.fieldErrors.confirmPassword
                ? textCatalog.resolve(view.fieldErrors.confirmPassword, locale)
                : null
            }
            errorTestID="auth-confirm-password-error"
            onChangeText={(value) => formController.setConfirmPassword(value)}
            onBlur={() => formController.validateField('confirmPassword')}
            onSubmitEditing={() => {
              void actionController.submit();
            }}
          />
        ) : null}

        {view.formError ? (
          <AuthErrorBanner
            message={textCatalog.resolve(view.formError, locale)}
            theme={theme}
            isDark={isDark}
          />
        ) : null}

        <View style={styles.actions}>
          <AppButton
            testID="auth-submit-button"
            label={textCatalog.resolve(view.submitLabel, locale)}
            onPress={() => {
              void actionController.submit();
            }}
            theme={theme}
            isDark={isDark}
            variant="primary"
            size="l"
            shape="pill"
            fullWidth
            disabled={!view.canSubmit || isSubmitting}
            leftIcon={
              isSubmitting
                ? ({ color }) => (
                    <ActivityIndicator
                      testID="auth-submit-spinner"
                      size="small"
                      color={color}
                    />
                  )
                : undefined
            }
          />

          <AppButton
            testID="auth-switch-mode-button"
            label={textCatalog.resolve(view.switchModeLabel, locale)}
            onPress={() =>
              actionController.switchMode(isRegister ? 'LOGIN' : 'REGISTER')
            }
            theme={theme}
            isDark={isDark}
            variant="ghost"
            size="m"
            shape="pill"
            fullWidth
            disabled={isSubmitting}
          />
        </View>
      </View>

      {view.showGuestAction ? (
        <View style={styles.guestSection}>
          <View style={styles.orDivider}>
            <View style={styles.orDividerLine} />
            <Text style={styles.orDividerText}>
              {textCatalog.resolve('auth.or', locale)}
            </Text>
            <View style={styles.orDividerLine} />
          </View>
          <AppButton
            testID="auth-guest-button"
            label={textCatalog.resolve(view.guestLabel, locale)}
            onPress={() => actionController.continueAsGuest()}
            theme={theme}
            isDark={isDark}
            variant="ghost"
            size="m"
            shape="pill"
            fullWidth
          />
        </View>
      ) : null}
    </MenuScreenShell>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    brandBlock: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s2,
      paddingBottom: SPACING.s2,
    },
    brandTitle: {
      fontSize: TYPOGRAPHY.title2.fontSize,
      lineHeight: TYPOGRAPHY.title2.lineHeight,
      fontWeight: '800',
      letterSpacing: -0.3,
      color: theme.textPrimary,
    },
    card: {
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      padding: SPACING.s5,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      gap: SPACING.s4,
      ...theme.shadowLow,
    },
    actions: {
      gap: SPACING.s2,
      paddingTop: SPACING.s1,
    },
    guestSection: {
      paddingTop: SPACING.s2,
      gap: SPACING.s2,
    },
    orDivider: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s3,
      paddingHorizontal: SPACING.s2,
    },
    orDividerLine: {
      flex: 1,
      height: BORDER_WIDTH.thin,
      backgroundColor: theme.borderDefault,
    },
    orDividerText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    mockToggle: {
      position: 'absolute',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: SPACING.s3,
      paddingVertical: 6,
      borderRadius: RADIUS.full,
      backgroundColor: theme.surface,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      ...theme.shadowLow,
    },
    mockToggleActive: {
      borderColor: theme.success,
    },
    mockTogglePressed: {
      opacity: 0.85,
      transform: [{ scale: 0.96 }],
    },
    mockToggleLabel: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: theme.textSecondary,
    },
    mockToggleLabelActive: {
      color: theme.success,
    },
  });
}
