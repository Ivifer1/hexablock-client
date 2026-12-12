import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
 * Live read-only miniature view of the opponent's Hexa Sort board with tap-to-expand (SRP).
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
    <Pressable
      testID="online-opponent-board-card"
      onPress={() => setExpanded(prev => !prev)}
      accessibilityRole="button"
      accessibilityLabel={`${opponentLabel} ${expanded ? collapseLabel : expandLabel}`}
      style={[
        styles.card,
        expanded ? styles.cardExpanded : styles.cardCompact,
        { borderColor: isDark ? 'rgba(56, 189, 248, 0.35)' : theme.borderDefault },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.titleCluster}>
          <View style={[styles.liveDot, { backgroundColor: theme.success }]} />
          <Text style={[styles.liveText, { color: theme.success }]}>{liveBadgeLabel}</Text>
          <Text style={styles.opponentName} numberOfLines={1}>
            {opponentLabel}
          </Text>
        </View>
        <View style={styles.rightCluster}>
          <Text style={[styles.scorePill, { color: accentColor }]}>
            {opponentScore}
          </Text>
          <Text style={styles.toggleText}>
            {expanded ? collapseLabel : expandLabel}
          </Text>
        </View>
      </View>

      {finishedLabel ? (
        <Text style={[styles.finishedText, { color: theme.warning }]}>
          {finishedLabel}
        </Text>
      ) : null}

      <View
        style={[
          styles.boardWrap,
          expanded ? styles.boardExpanded : styles.boardCompact,
        ]}
        pointerEvents="none"
      >
        <HexStackBoardSvg
          cells={cells}
          moveCount={0}
          isDark={isDark}
          theme={theme}
          onCellPress={noopPress}
        />
      </View>
    </Pressable>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    card: {
      width: '100%',
      backgroundColor: theme.surface,
      borderRadius: RADIUS.lg,
      borderWidth: BORDER_WIDTH.thin,
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s2,
      gap: SPACING.s2,
      ...theme.shadowLow,
    },
    cardCompact: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    cardExpanded: {
      flexDirection: 'column',
      alignItems: 'center',
    },
    headerRow: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.s2,
      width: '100%',
    },
    titleCluster: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s1 + 2,
      flexShrink: 1,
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
    rightCluster: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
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
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '600',
      alignSelf: 'flex-start',
    },
    boardWrap: {
      aspectRatio: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    boardCompact: {
      width: 96,
      height: 96,
    },
    boardExpanded: {
      width: 240,
      height: 240,
    },
  });
}
