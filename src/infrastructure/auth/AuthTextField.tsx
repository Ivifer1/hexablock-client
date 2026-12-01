import { useMemo, useState } from 'react';
import {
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
import { EyeIcon, EyeOffIcon } from '../ui-icons/AuthIcons';

export interface AuthTextFieldProps {
  readonly testID: string;
  readonly label: string;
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
  label,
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

  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>

      <View
        style={[
          styles.inputWrapper,
          isFocused && !hasError && styles.inputWrapperFocused,
          hasError && styles.inputWrapperError,
          !editable && styles.inputWrapperDisabled,
        ]}
      >
        <TextInput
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

      {hintText ? <Text style={styles.hint}>{hintText}</Text> : null}

      {errorText ? (
        <Text
          testID={errorTestID}
          accessibilityRole="alert"
          style={styles.error}
        >
          {errorText}
        </Text>
      ) : null}
    </View>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    fieldGroup: {
      gap: SPACING.s2,
    },
    label: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '600',
      color: theme.textPrimary,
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
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      color: theme.textSecondary,
    },
    error: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '600',
      color: theme.danger,
    },
  });
}
