import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { RoguelikePatternInfoDTO } from '../../application/dtos';
import { BORDER_WIDTH, RADIUS, SPACING, TYPOGRAPHY, type Theme } from '../theme';
import { MiniPatternDiagram } from './RelicSvgIcons';

interface RelicPatternsSheetProps {
  readonly patterns: readonly RoguelikePatternInfoDTO[];
  readonly accentColor: string;
  readonly theme: Theme;
  readonly onClose: () => void;
}

export function RelicPatternsSheet({
  patterns,
  accentColor,
  theme,
  onClose,
}: RelicPatternsSheetProps) {
  return (
    <Pressable
      style={[styles.backdrop, { backgroundColor: theme.backdrop }]}
      onPress={onClose}
    >
      <Pressable
        style={[
          styles.sheet,
          { backgroundColor: theme.bg, borderColor: theme.borderStrong },
        ]}
        onPress={(e) => e.stopPropagation()}
      >
        <View style={[styles.handle, { backgroundColor: theme.borderStrong }]} />
        <View style={styles.header}>
          <Text style={[TYPOGRAPHY.title2, { color: theme.textPrimary }]}>
            Patrones
          </Text>
          <Pressable
            onPress={onClose}
            style={[
              styles.closeBtn,
              { backgroundColor: theme.surface, borderColor: theme.borderDefault },
            ]}
          >
            <Text style={{ color: theme.textPrimary, fontWeight: '800' }}>✕</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {patterns.map((pat) => (
            <View
              key={pat.key}
              style={[
                styles.row,
                { backgroundColor: theme.surface, borderColor: theme.borderDefault },
              ]}
            >
              <View style={[styles.diagram, { backgroundColor: theme.surfaceSubdued }]}>
                <MiniPatternDiagram patternKey={pat.key} accentColor={accentColor} />
              </View>
              <View style={styles.nameWrap}>
                <Text style={[styles.name, { color: theme.textPrimary }]}>{pat.name}</Text>
                <Text style={[styles.lvl, { color: accentColor }]}>Nv.{pat.level}</Text>
              </View>
              <Text style={styles.score}>
                <Text style={{ color: '#0891B2' }}>{pat.baseChips}</Text>
                <Text style={{ color: theme.textTertiary }}> × </Text>
                <Text style={{ color: accentColor }}>{pat.baseMult}</Text>
              </Text>
            </View>
          ))}
        </ScrollView>
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    inset: 0,
    justifyContent: 'flex-end',
    zIndex: 50,
  },
  sheet: {
    maxHeight: '76%',
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderTopWidth: BORDER_WIDTH.thin,
    padding: SPACING.s4,
    gap: SPACING.s3,
  },
  handle: { width: 40, height: 4, borderRadius: RADIUS.full, alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    borderWidth: BORDER_WIDTH.thin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { gap: 6, paddingBottom: SPACING.s2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: RADIUS.md,
    borderWidth: BORDER_WIDTH.thin,
  },
  diagram: {
    width: 46,
    height: 36,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 13, fontWeight: '800' },
  lvl: { fontSize: 10, fontWeight: '800' },
  score: { fontSize: 13, fontWeight: '800' },
});
