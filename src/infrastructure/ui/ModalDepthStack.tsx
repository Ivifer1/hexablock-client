import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  AnimatedFade,
  MOTION_SPRINGS,
  MOTION_TIMINGS,
} from '../motion';

export interface ModalDepthStackProps<TChild> {
  readonly isOpen: boolean;
  readonly childData: TChild | null;
  readonly childKey: string;
  readonly reduceMotion?: boolean;
  readonly renderParent: () => ReactNode;
  readonly renderChild: (child: TChild) => ReactNode;
}

const SWAP_EXIT_MS = 35;
const SWAP_ENTER_MS = 75;
const SWAP_SPRING = {
  stiffness: 420,
  damping: 28,
  mass: 0.65,
} as const;

/**
 * Reusable sequential transition container for cascading modals (parent <-> child).
 * Guarantees that only one card is mounted at a time so cards of different heights
 * never overlap or produce shadow/border ghost rectangles during transitions:
 * - Initial open: enters with the standard modal pop (scale 0.92, translateY 12).
 * - Parent -> Child: parent exits quickly (85ms), then child pops forward.
 * - Child -> Parent (Cancel): child exits downward (85ms), then parent returns
 *   gently into focus (scale 0.97 -> 1, translateY 0) without replaying a fresh
 *   bottom-up modal entrance.
 */
export function ModalDepthStack<TChild>({
  isOpen,
  childData,
  childKey,
  reduceMotion = false,
  renderParent,
  renderChild,
}: ModalDepthStackProps<TChild>) {
  const wantsChild = childData !== null;
  const [displayedLayer, setDisplayedLayer] = useState<'parent' | 'child'>(
    wantsChild ? 'child' : 'parent',
  );
  const [cachedChild, setCachedChild] = useState<TChild | null>(childData);
  const [parentReturnFromChild, setParentReturnFromChild] = useState(false);

  if (wantsChild && cachedChild !== childData) {
    setCachedChild(childData);
  }

  if (!isOpen && parentReturnFromChild) {
    setParentReturnFromChild(false);
  }

  const isSwappingToChild = isOpen && wantsChild && displayedLayer === 'parent';
  const isSwappingToParent = isOpen && !wantsChild && displayedLayer === 'child';

  if (reduceMotion) {
    if (isSwappingToChild) {
      setDisplayedLayer('child');
    } else if (isSwappingToParent) {
      setDisplayedLayer('parent');
      setCachedChild(null);
      setParentReturnFromChild(false);
    }
  }

  const activeChild = childData ?? cachedChild;

  return (
    <View style={styles.stackRoot} pointerEvents="box-none">
      {displayedLayer === 'parent' ? (
        <AnimatedFade
          key="modal-depth-parent"
          triggerKey={parentReturnFromChild ? 'parent-return' : 'parent-open'}
          visible={isOpen && !isSwappingToChild}
          onExited={() => {
            if (isSwappingToChild) {
              setDisplayedLayer('child');
            }
          }}
          animateOnMount
          fromOpacity={0}
          fromScale={parentReturnFromChild ? 0.975 : 0.92}
          fromTranslateY={parentReturnFromChild ? 0 : 12}
          exitScale={isSwappingToChild ? 0.97 : 0.95}
          exitTranslateY={isSwappingToChild ? 0 : 6}
          spring={parentReturnFromChild ? SWAP_SPRING : MOTION_SPRINGS.modal}
          durationMs={
            parentReturnFromChild ? SWAP_ENTER_MS : MOTION_TIMINGS.modalFade.durationMs
          }
          exitDurationMs={
            isSwappingToChild ? SWAP_EXIT_MS : MOTION_TIMINGS.modalExit.durationMs
          }
          reduceMotion={reduceMotion}
          style={styles.layer}
        >
          {renderParent()}
        </AnimatedFade>
      ) : activeChild !== null ? (
        <AnimatedFade
          key={`modal-depth-child-${childKey}`}
          triggerKey={childKey}
          visible={isOpen && !isSwappingToParent}
          onExited={() => {
            if (isSwappingToParent) {
              setParentReturnFromChild(true);
              setDisplayedLayer('parent');
              setCachedChild(null);
            }
          }}
          animateOnMount
          fromOpacity={0}
          fromScale={0.96}
          fromTranslateY={6}
          exitScale={0.97}
          exitTranslateY={5}
          spring={SWAP_SPRING}
          durationMs={SWAP_ENTER_MS}
          exitDurationMs={
            isSwappingToParent ? SWAP_EXIT_MS : MOTION_TIMINGS.modalExit.durationMs
          }
          reduceMotion={reduceMotion}
          style={styles.layer}
        >
          {renderChild(activeChild)}
        </AnimatedFade>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stackRoot: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  layer: {
    width: '100%',
    alignItems: 'center',
  },
});
