import { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { SortCellViewDTO } from '../../application/dtos';
import { HexStackBoardSvg } from '../game/HexStackBoardSvg';
import {
  BORDER_WIDTH,
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  type Theme,
} from '../theme';
import { AppButton } from '../ui';

export interface OnlineOpponentBoardCardProps {
  readonly cells: readonly SortCellViewDTO[];
  readonly opponentLabel: string;
  readonly opponentScore: number;
  readonly liveBadgeLabel: string;
  readonly expandLabel: string;
  readonly collapseLabel: string;
  readonly finishedLabel?: string;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
}

const noopPress = () => undefined;

/**
 * Live read-only miniature view of the opponent's Hexa Sort board.
 * Keeps a fixed compact height in-flow so gameplay never shifts, and expands in a modal overlay (SRP).
 */
export function OnlineOpponentBoardCard({
  cells,
  opponentLabel,
  opponentScore,
  liveBadgeLabel,
  expandLabel,
  collapseLabel,
  finishedLabel,
  accentColor,
  theme,
  isDark,
}: OnlineOpponentBoardCardProps) {
  const [expanded, setExpanded] = useState(false);
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <>
      <Pressable
        testID="online-opponent-board-card"
        onPress={() => setExpanded(true)}
        accessibilityRole="button"
        accessibilityLabel={`${opponentLabel} ${expandLabel}`}
        style={[
          styles.card,
          { borderColor: isDark ? 'rgba(56, 189, 248, 0.35)' : theme.borderDefault },
        ]}
      >
        <View style={styles.infoColumn}>
          <View style={styles.titleCluster}>
            <View style={[styles.liveDot, { backgroundColor: theme.success }]} />
            <Text style={[styles.liveText, { color: theme.success }]}>{liveBadgeLabel}</Text>
            <Text style={styles.opponentName} numberOfLines={1}>
              {opponentLabel}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={[styles.scorePill, { color: accentColor }]}>{opponentScore}</Text>
            <Text style={styles.toggleText}>{expandLabel}</Text>
            {finishedLabel ? (
              <Text style={[styles.finishedText, { color: theme.warning }]} numberOfLines={1}>
                · {finishedLabel}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.boardCompact} pointerEvents="none">
          <HexStackBoardSvg
            cells={cells}
            moveCount={0}
            isDark={isDark}
            theme={theme}
            onCellPress={noopPress}
          />
        </View>
      </Pressable>

      {expanded && (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setExpanded(false)}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setExpanded(false)}>
            <Pressable style={styles.modalCard} onPress={noopPress}>
              <View style={styles.modalHeader}>
                <View style={styles.titleCluster}>
                  <View style={[styles.liveDot, { backgroundColor: theme.success }]} />
                  <Text style={[styles.liveText, { color: theme.success }]}>{liveBadgeLabel}</Text>
                  <Text style={styles.opponentName}>{opponentLabel}</Text>
                </View>
                <Text style={[styles.scorePill, { color: accentColor }]}>{opponentScore}</Text>
              </View>

              <View style={styles.boardExpanded} pointerEvents="none">
                <HexStackBoardSvg
                  cells={cells}
                  moveCount={0}
                  isDark={isDark}
                  theme={theme}
                  onCellPress={noopPress}
                />
              </View>

              <AppButton
                theme={theme}
                isDark={isDark}
                variant="secondary"
                size="s"
                label={collapseLabel}
                onPress={() => setExpanded(false)}
              />
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    card: {
      width: '100%',
      height: 68,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: theme.surface,
      borderRadius: RADIUS.lg,
      borderWidth: BORDER_WIDTH.thin,
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s1 + 2,
      gap: SPACING.s2,
      ...theme.shadowLow,
    },
    infoColumn: {
      flex: 1,
      minWidth: 0,
      gap: 4,
    },
    titleCluster: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s1 + 2,
      flexShrink: 1,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
    },
    liveDot: {
      width: 7,
      height: 7,
      borderRadius: RADIUS.full,
    },
    liveText: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: LETTER_SPACING.overline,
      textTransform: 'uppercase',
    },
    opponentName: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '700',
      color: theme.textPrimary,
      flexShrink: 1,
    },
    scorePill: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    toggleText: {
      fontSize: 11,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    finishedText: {
      fontSize: 11,
      fontWeight: '600',
      flexShrink: 1,
    },
    boardCompact: {
      width: 56,
      height: 56,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(15, 23, 42, 0.62)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: SPACING.s5,
    },
    modalCard: {
      width: '100%',
      maxWidth: 340,
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      padding: SPACING.s4,
      alignItems: 'center',
      gap: SPACING.s3,
      ...theme.shadowMedium,
    },
    modalHeader: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    boardExpanded: {
      width: 260,
      height: 260,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
}
