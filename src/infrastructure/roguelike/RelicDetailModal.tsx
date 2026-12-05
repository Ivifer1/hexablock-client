import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { RoguelikeRelicDTO } from '../../application/dtos';
import { BORDER_WIDTH, RADIUS, SPACING, TYPOGRAPHY, type Theme } from '../theme';
import { AppButton } from '../ui';
import { RelicEmblem } from './RelicSvgIcons';

interface RelicDetailModalProps {
  readonly relic: RoguelikeRelicDTO;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onClose: () => void;
}

const RARITY_LABELS: Readonly<Record<RoguelikeRelicDTO['rarity'], string>> = {
  common: 'COMUN',
  rare: 'RARA',
  epic: 'EPICA',
  legendary: 'LEGENDARIA',
};

const RARITY_COLORS: Readonly<Record<RoguelikeRelicDTO['rarity'], string>> = {
  common: '#64748B',
  rare: '#0891B2',
  epic: '#7C3AED',
  legendary: '#D97706',
};

export function RelicDetailModal({
  relic,
  theme,
  isDark,
  onClose,
}: RelicDetailModalProps) {
  const rarityColor = RARITY_COLORS[relic.rarity];

  return (
    <Pressable
      style={[styles.backdrop, { backgroundColor: theme.backdrop }]}
      onPress={onClose}
    >
      <Pressable
        style={[
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: rarityColor,
          },
        ]}
        onPress={(e) => e.stopPropagation()}
      >
        <View
          style={[
            styles.rarityBadge,
            { backgroundColor: `${rarityColor}1E`, borderColor: rarityColor },
          ]}
        >
          <Text style={[styles.rarityText, { color: rarityColor }]}>
            {RARITY_LABELS[relic.rarity]}
          </Text>
        </View>

        <View style={styles.emblemWrap}>
          <RelicEmblem iconKey={relic.iconKey} color={relic.accentColor} size={82} />
        </View>

        <Text style={[TYPOGRAPHY.title1, { color: theme.textPrimary, textAlign: 'center' }]}>
          {relic.name}
        </Text>

        <View
          style={[
            styles.effectBox,
            { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderDefault },
          ]}
        >
          <Text style={[styles.effectTitle, { color: theme.textSecondary }]}>
            EFECTO PASIVO
          </Text>
          <Text style={[TYPOGRAPHY.bodyLg, { color: theme.textPrimary, textAlign: 'center' }]}>
            {relic.description}
          </Text>
        </View>

        <View style={styles.metaRow}>
          <View
            style={[
              styles.metaPill,
              { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderDefault },
            ]}
          >
            <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>
              Ranura
            </Text>
            <Text style={[styles.metaVal, { color: theme.textPrimary }]}>
              #{relic.slotIndex + 1}
            </Text>
          </View>
          <View
            style={[
              styles.metaPill,
              { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderDefault },
            ]}
          >
            <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>
              Valor de venta
            </Text>
            <Text style={[styles.metaVal, { color: theme.warning }]}>
              +{relic.sellPrice} Hexas
            </Text>
          </View>
        </View>

        <AppButton
          label="Cerrar"
          size="m"
          variant="secondary"
          fullWidth
          theme={theme}
          isDark={isDark}
          onPress={onClose}
        />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.s6,
    zIndex: 60,
  },
  card: {
    width: '100%',
    maxWidth: 330,
    borderRadius: RADIUS.xl,
    borderWidth: BORDER_WIDTH.thick,
    padding: SPACING.s5,
    alignItems: 'center',
    gap: SPACING.s3,
  },
  rarityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: BORDER_WIDTH.thin,
  },
  rarityText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.9 },
  emblemWrap: { marginVertical: 4 },
  effectBox: {
    width: '100%',
    borderRadius: RADIUS.lg,
    borderWidth: BORDER_WIDTH.thin,
    padding: SPACING.s3,
    alignItems: 'center',
    gap: 4,
  },
  effectTitle: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  metaRow: { flexDirection: 'row', width: '100%', gap: SPACING.s2 },
  metaPill: {
    flex: 1,
    borderRadius: RADIUS.md,
    borderWidth: BORDER_WIDTH.thin,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 2,
  },
  metaLabel: { fontSize: 10, fontWeight: '600' },
  metaVal: { fontSize: 13, fontWeight: '800' },
});
