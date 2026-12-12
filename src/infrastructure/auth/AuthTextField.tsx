import { useMemo, useState, type ComponentRef, type RefObject } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import {
  BORDER_WIDTH,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  type Theme,
} from '../theme';
import { CheckCircleIcon, EyeIcon, EyeOffIcon } from '../ui-icons/AuthIcons';

export interface AuthTextFieldProps {
  readonly testID: string;
  readonly inputRef?: RefObject<ComponentRef<typeof TextInput> | null>;
  readonly label: string;
  readonly labelTrailing?: string | null;
  readonly labelTrailingError?: boolean;
  readonly placeholder?: string;
  readonly value: string;
  readonly theme: Theme;
  readonly editable: boolean;
  readonly secureTextEntry?: boolean;
  readonly visibilityToggleLabel?: string;
  readonly visibilityToggleTestID?: string;
  readonly isSecretVisible?: boolean;
  readonly onToggleVisibility?: () => void;
  readonly hintText?: string | null;
  readonly successText?: string | null;
  readonly successTestID?: string;
  readonly isChecking?: boolean;
  readonly checkingText?: string | null;
  readonly errorText?: string | null;
  readonly errorTestID?: string;
  readonly textContentType?: TextInputProps['textContentType'];
  readonly autoComplete?: TextInputProps['autoComplete'];
  readonly returnKeyType?: TextInputProps['returnKeyType'];
  readonly onChangeText: (value: string) => void;
  readonly onBlur: () => void;
  readonly onSubmitEditing?: () => void;
}

export function AuthTextField({
  testID,
  inputRef,
  label,
  labelTrailing,
  labelTrailingError = false,
  placeholder,
  value,
  theme,
  editable,
  secureTextEntry = false,
  visibilityToggleLabel,
  visibilityToggleTestID,
  isSecretVisible = false,
  onToggleVisibility,
  hintText,
  successText,
  successTestID,
  isChecking = false,
  checkingText,
  errorText,
  errorTestID,
  textContentType,
  autoComplete,
  returnKeyType,
  onChangeText,
  onBlur,
  onSubmitEditing,
}: AuthTextFieldProps) {
  const [isFocused, setIsFocused] = useState(false);
  const styles = useMemo(() => createStyles(theme), [theme]);
  const hasError = Boolean(errorText);
  const hasSuccess = !hasError && !isChecking && Boolean(successText);

  return (
    <View style={styles.fieldGroup}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {labelTrailing ? (
          <Text
            style={[
              styles.labelTrailing,
              labelTrailingError && styles.labelTrailingError,
            ]}
          >
            {labelTrailing}
          </Text>
        ) : null}
      </View>

      <View
        style={[
          styles.inputWrapper,
          isFocused && !hasError && styles.inputWrapperFocused,
          hasSuccess && !isFocused && styles.inputWrapperSuccess,
          hasError && styles.inputWrapperError,
          !editable && styles.inputWrapperDisabled,
        ]}
      >
        <TextInput
          ref={inputRef}
          testID={testID}
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            setIsFocused(false);
            onBlur();
          }}
          onSubmitEditing={onSubmitEditing}
          editable={editable}
          secureTextEntry={secureTextEntry}
          autoCapitalize="none"
          autoCorrect={false}
          textContentType={textContentType}
          autoComplete={autoComplete}
          returnKeyType={returnKeyType}
          placeholder={placeholder}
          placeholderTextColor={theme.textTertiary}
          selectionColor={theme.primary}
          style={styles.input}
        />

        {isChecking && !hasError ? (
          <View style={styles.statusAccessory}>
            <ActivityIndicator size="small" color={theme.textSecondary} />
          </View>
        ) : null}

        {hasSuccess ? (
          <View style={styles.statusAccessory}>
            <CheckCircleIcon color={theme.success} size={18} />
          </View>
        ) : null}

        {onToggleVisibility && visibilityToggleLabel ? (
          <Pressable
            testID={visibilityToggleTestID}
            accessibilityRole="button"
            accessibilityLabel={visibilityToggleLabel}
            disabled={!editable}
            onPress={onToggleVisibility}
            hitSlop={6}
            style={({ pressed }) => [
              styles.visibilityButton,
              pressed && editable && styles.visibilityButtonPressed,
            ]}
          >
            {isSecretVisible ? (
              <EyeOffIcon color={theme.textSecondary} size={20} />
            ) : (
              <EyeIcon color={theme.textSecondary} size={20} />
            )}
          </Pressable>
        ) : null}
      </View>

      {hasError ? (
        <Text
          testID={errorTestID}
          accessibilityRole="alert"
          style={styles.error}
        >
          {errorText}
        </Text>
      ) : isChecking && checkingText ? (
        <Text style={styles.hint}>{checkingText}</Text>
      ) : hasSuccess ? (
        <View style={styles.successRow}>
          <CheckCircleIcon color={theme.success} size={13} />
          <Text testID={successTestID} style={styles.success}>
            {successText}
          </Text>
        </View>
      ) : hintText ? (
        <Text style={styles.hint}>{hintText}</Text>
      ) : null}
    </View>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    fieldGroup: {
      gap: SPACING.s1 + 2,
    },
    labelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.s2,
    },
    label: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '600',
      color: theme.textPrimary,
    },
    labelTrailing: {
      fontSize: 11,
      lineHeight: 15,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    labelTrailingError: {
      color: theme.danger,
    },
    inputWrapper: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: RADIUS.lg,
      backgroundColor: theme.surfaceSubdued,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      paddingLeft: SPACING.s4,
      paddingRight: SPACING.s2,
    },
    inputWrapperFocused: {
      borderWidth: BORDER_WIDTH.thick,
      borderColor: theme.primary,
    },
    inputWrapperSuccess: {
      borderColor: theme.success,
    },
    inputWrapperError: {
      borderWidth: BORDER_WIDTH.thick,
      borderColor: theme.danger,
    },
    inputWrapperDisabled: {
      opacity: 0.6,
    },
    input: {
      flex: 1,
      minHeight: SPACING.touchTargetMin,
      fontSize: TYPOGRAPHY.bodyLg.fontSize,
      lineHeight: TYPOGRAPHY.bodyLg.lineHeight,
      color: theme.textPrimary,
      paddingVertical: SPACING.s2,
    },
    statusAccessory: {
      paddingHorizontal: SPACING.s1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    visibilityButton: {
      width: SPACING.touchTargetMin,
      height: SPACING.touchTargetMin,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: RADIUS.full,
    },
    visibilityButtonPressed: {
      opacity: 0.7,
    },
    hint: {
      fontSize: 11,
      lineHeight: 15,
      color: theme.textSecondary,
    },
    successRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    success: {
      flexShrink: 1,
      fontSize: 11,
      lineHeight: 15,
      fontWeight: '600',
      color: theme.success,
    },
    error: {
      fontSize: 11,
      lineHeight: 15,
      fontWeight: '600',
      color: theme.danger,
    },
  });
}
