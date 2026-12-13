import { useEffect, useState, type ReactNode } from 'react';
import {
  Animated,
  PanResponder,
  Platform,
  Pressable,
  StatusBar as RNStatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
  type DimensionValue,
  type LayoutChangeEvent,
} from 'react-native';
import { computeHomeLayoutMetrics } from '../homeLayout';
import { useReducedMotion } from '../motion';
import {
  COMPONENT_SIZE,
  RADIUS,
  SPACING,
  type Theme,
} from '../theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const DISMISS_DRAG_THRESHOLD_PX = 76;
const DISMISS_VELOCITY_THRESHOLD = 0.65;
const EXIT_DURATION_MS = 190;

export interface BottomSheetRenderControls {
  readonly close: () => void;
}

export interface BottomSheetModalProps {
  readonly theme: Theme;
  readonly isDark?: boolean;
  readonly onClose: () => void;
  readonly dismissible?: boolean;
  readonly maxHeight?: DimensionValue;
  readonly zIndex?: number;
  readonly testID?: string;
  readonly backdropTestID?: string;
  readonly overlay?: ReactNode;
  readonly children: ReactNode | ((controls: BottomSheetRenderControls) => ReactNode);
}

function createBottomSheetController(initialReduceMotion: boolean, initialOnClose: () => void, initialDismissible: boolean) {
  const translateY = new Animated.Value(initialReduceMotion ? 0 : 48);
  const backdropOpacity = new Animated.Value(initialReduceMotion ? 1 : 0);
  let sheetHeight = 360;
  let isClosing = false;
  let reduceMotion = initialReduceMotion;
  let onClose = initialOnClose;
  let dismissible = initialDismissible;

  const animateClose = () => {
    if (isClosing) return;
    isClosing = true;
    if (reduceMotion) {
      onClose();
      return;
    }
    const exitDistance = Math.max(sheetHeight + 32, 360);
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: exitDistance,
        duration: EXIT_DURATION_MS,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: EXIT_DURATION_MS,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const springBack = () => {
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        stiffness: 240,
        damping: 22,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => dismissible,
    onMoveShouldSetPanResponder: (_evt, gestureState) =>
      dismissible && gestureState.dy > 4,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_evt, gestureState) => {
      const dy = Math.max(0, gestureState.dy);
      translateY.setValue(dy);
      const denom = Math.max(sheetHeight, 260);
      backdropOpacity.setValue(Math.max(0, 1 - dy / denom));
    },
    onPanResponderRelease: (_evt, gestureState) => {
      if (
        gestureState.dy > DISMISS_DRAG_THRESHOLD_PX ||
        gestureState.vy > DISMISS_VELOCITY_THRESHOLD
      ) {
        animateClose();
      } else {
        springBack();
      }
    },
    onPanResponderTerminate: () => {
      springBack();
    },
  });

  const controls: BottomSheetRenderControls = { close: animateClose };

  return {
    translateY,
    backdropOpacity,
    panResponder,
    controls,
    animateClose,
    syncProps(nextReduceMotion: boolean, nextOnClose: () => void, nextDismissible: boolean) {
      reduceMotion = nextReduceMotion;
      onClose = nextOnClose;
      dismissible = nextDismissible;
    },
    setSheetHeight(h: number) {
      if (h > 0) {
        sheetHeight = h;
      }
    },
  };
}

/**
 * Shared, responsive bottom-sheet container for HexaBlock overlays
 * (GameTutorialSheet, RelicShopSheet, RelicPatternsSheet, RelicRoadmapSheet).
 *
 * Features a borderless elevated surface, tap-outside dismissal, drag-down
 * handle dismissal with fluid animation, responsive max-width centering, and
 * comfortable bottom safe-area breathing room.
 */
export function BottomSheetModal({
  theme,
  isDark = false,
  onClose,
  dismissible = true,
  maxHeight = '84%',
  zIndex = 60,
  testID = 'bottom-sheet-modal',
  backdropTestID = 'bottom-sheet-backdrop',
  overlay,
  children,
}: BottomSheetModalProps) {
  const reduceMotion = useReducedMotion();
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();
  const layout = computeHomeLayoutMetrics(
    viewportWidth,
    viewportHeight,
    Platform.OS,
    Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 0) : 0,
  );

  const [sheet] = useState(() =>
    createBottomSheetController(reduceMotion, onClose, dismissible),
  );

  useEffect(() => {
    sheet.syncProps(reduceMotion, onClose, dismissible);
  }, [sheet, reduceMotion, onClose, dismissible]);

  useEffect(() => {
    if (reduceMotion) {
      sheet.translateY.setValue(0);
      sheet.backdropOpacity.setValue(1);
      return undefined;
    }
    const anim = Animated.parallel([
      Animated.timing(sheet.backdropOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(sheet.translateY, {
        toValue: 0,
        stiffness: 220,
        damping: 22,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [sheet, reduceMotion]);

  const handleSheetLayout = (event: LayoutChangeEvent) => {
    sheet.setSheetHeight(event.nativeEvent.layout.height);
  };

  const bottomPadding = Math.max(layout.bottomSafeInset, SPACING.s3) + SPACING.s5;

  return (
    <View style={[styles.root, { zIndex }]} pointerEvents="box-none">
      <Animated.View
        style={[
          styles.backdrop,
          { backgroundColor: theme.backdrop, opacity: sheet.backdropOpacity },
        ]}
      >
        <Pressable
          testID={backdropTestID}
          style={styles.backdropPress}
          onPress={() => {
            if (dismissible) {
              sheet.animateClose();
            }
          }}
        />
      </Animated.View>

      <View style={styles.sheetHost} pointerEvents="box-none">
        <Animated.View
          testID={testID}
          onLayout={handleSheetLayout}
          style={[
            styles.sheet,
            {
              backgroundColor: theme.bg,
              maxHeight,
              paddingBottom: bottomPadding,
              shadowOpacity: isDark ? 0.45 : 0.14,
              transform: [{ translateY: sheet.translateY }],
            },
          ]}
        >
          <View
            testID="bottom-sheet-handle"
            style={styles.handleTouchArea}
            {...sheet.panResponder.panHandlers}
          >
            <View style={[styles.handle, { backgroundColor: theme.borderStrong }]} />
          </View>

          {typeof children === 'function' ? children(sheet.controls) : children}
        </Animated.View>
      </View>

      {overlay ?? null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    inset: 0,
  },
  backdrop: {
    position: 'absolute',
    inset: 0,
  },
  backdropPress: {
    flex: 1,
  },
  sheetHost: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: COMPONENT_SIZE.cardMaxWidth,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: SPACING.s5,
    paddingTop: SPACING.s1,
    gap: SPACING.s3,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -8 },
    shadowRadius: 20,
    elevation: 18,
  },
  handleTouchArea: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.s3,
    cursor: 'grab',
  } as Record<string, unknown>,
  handle: {
    width: 40,
    height: 4,
    borderRadius: RADIUS.full,
  },
});
