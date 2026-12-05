import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { AnimatedScale, MOTION_SPRINGS, useReducedMotion } from '../motion';
import { SPACING } from '../theme';

export const HEADER_ACTION_ICON_SIZE = 26;

export interface HeaderIconButtonProps {
  readonly testID?: string;
  readonly accessibilityLabel: string;
  readonly onPress: () => void;
  readonly children: ReactNode;
}

/**
 * Shared borderless, background-free icon button for top headers (back, pause, etc.).
 * Keeps a full 44x44 touch target while rendering only the icon with snappy press feedback.
 */
export function HeaderIconButton({
  testID,
  accessibilityLabel,
  onPress,
  children,
}: HeaderIconButtonProps) {
  const [isPressed, setIsPressed] = useState(false);
  const reduceMotion = useReducedMotion();

  return (
    <AnimatedScale
      scale={isPressed ? 0.9 : 1}
      spring={MOTION_SPRINGS.snappy}
      reduceMotion={reduceMotion}
    >
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
        hitSlop={8}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
      >
        {children}
      </Pressable>
    </AnimatedScale>
  );
}

const styles = StyleSheet.create({
  button: {
    width: SPACING.touchTargetMin,
    height: SPACING.touchTargetMin,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  buttonPressed: {
    opacity: 0.65,
  },
});
