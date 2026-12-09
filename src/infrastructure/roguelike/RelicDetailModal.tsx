import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { RoguelikeRelicDTO } from '../../application/dtos';
import {
  AnimatedFade,
  MOTION_SPRINGS,
  MOTION_TIMINGS,
  useReducedMotion,
} from '../motion';
import {
  blendHex,
  BORDER_WIDTH,
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TINT_RATIO,
  TYPOGRAPHY,
  type Theme,
} from '../theme';
import { AppButton } from '../ui';
import { RelicEmblem } from './RelicSvgIcons';

type TranslateFn = (key: string, params?: Readonly<Record<string, string | number>>) => string;

interface RelicDetailModalProps {
  readonly relic: RoguelikeRelicDTO;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly t: TranslateFn;
  readonly onClose: () => void;
}

const RARITY_KEYS: Readonly<Record<RoguelikeRelicDTO['rarity'], string>> = {
  common: 'relic.rarity_common',
  rare: 'relic.rarity_rare',
  epic: 'relic.rarity_epic',
  legendary: 'relic.rarity_legendary',
};

function resolveRarityColor(rarity: RoguelikeRelicDTO['rarity'], theme: Theme): string {
  switch (rarity) {
    case 'rare':
      return theme.modeAccents.cyan ?? theme.primary;
    case 'epic':
      return theme.modeAccents.violet ?? theme.primary;
    case 'legendary':
      return theme.modeAccents.amber ?? theme.warning;
    default:
      return theme.textSecondary;
  }
}

export function RelicDetailModal({
  relic,
  theme,
  isDark,
  t,
  onClose,
}: RelicDetailModalProps) {
  const rarityColor = resolveRarityColor(relic.rarity, theme);
  const reduceMotion = useReducedMotion();
  const [isClosing, setIsClosing] = useState(false);

  const handleClose = () => {
    if (isClosing) return;
    setIsClosing(true);
  };

  return (
    <AnimatedFade
      triggerKey={`relic-detail-backdrop-${relic.id}`}
      visible={!isClosing}
      onExited={onClose}
      animateOnMount
      fromOpacity={0}
      durationMs={MOTION_TIMINGS.modalBackdrop.durationMs}
      exitDurationMs={MOTION_TIMINGS.modalExit.durationMs}
      reduceMotion={reduceMotion}
      style={[styles.backdrop, { backgroundColor: theme.backdrop }]}
    >
      <Pressable style={styles.backdropHit} onPress={handleClose}>
        <AnimatedFade
          triggerKey={`relic-detail-card-${relic.id}`}
          visible={!isClosing}
          animateOnMount
          fromOpacity={0}
          fromScale={0.9}
          fromTranslateY={14}
          exitScale={0.95}
          exitTranslateY={6}
          spring={MOTION_SPRINGS.modal}
          durationMs={MOTION_TIMINGS.modalFade.durationMs}
          exitDurationMs={MOTION_TIMINGS.modalExit.durationMs}
          reduceMotion={reduceMotion}
          style={styles.cardAnimWrap}
        >
          <Pressable
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: rarityColor },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
        <View
          style={[
            styles.rarityBadge,
            {
              backgroundColor: blendHex(theme.surface, rarityColor, TINT_RATIO.subtle),
              borderColor: rarityColor,
            },
          ]}
        >
          <Text style={[styles.rarityText, { color: rarityColor }]}>
            {t(RARITY_KEYS[relic.rarity])}
          </Text>
        </View>

        <View style={styles.emblemWrap}>
          <RelicEmblem iconKey={relic.iconKey} color={relic.accentColor} size={72} />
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
            {t('relic.detail_passive')}
          </Text>
          <Text style={[TYPOGRAPHY.bodyLg, { color: theme.textPrimary, textAlign: 'center' }]}>
            {relic.description}
          </Text>
        </View>

        <Text style={[styles.sellLine, { color: theme.textSecondary }]}>
          {t('relic.detail_sell_value')}{' '}
          <Text style={[styles.sellValue, { color: theme.warning }]}>
            +{relic.sellPrice} {t('relic.coins_short')}
          </Text>
        </Text>

        <AppButton
          label={t('relic.close')}
          size="m"
          variant="secondary"
          fullWidth
          theme={theme}
          isDark={isDark}
          onPress={handleClose}
        />
          </Pressable>
        </AnimatedFade>
      </Pressable>
    </AnimatedFade>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    inset: 0,
    zIndex: 60,
  },
  backdropHit: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.s6,
  },
  cardAnimWrap: {
    width: '100%',
    maxWidth: 310,
  },
  card: {
    width: '100%',
    borderRadius: RADIUS.xl,
    borderWidth: BORDER_WIDTH.thick,
    padding: SPACING.s5,
    alignItems: 'center',
    gap: SPACING.s3,
  },
  rarityBadge: {
    paddingHorizontal: SPACING.s3,
    paddingVertical: SPACING.s1,
    borderRadius: RADIUS.full,
    borderWidth: BORDER_WIDTH.thin,
  },
  rarityText: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    fontWeight: TYPOGRAPHY.overline.fontWeight,
    letterSpacing: LETTER_SPACING.wide,
  },
  emblemWrap: {
    marginVertical: 2,
  },
  effectBox: {
    width: '100%',
    borderRadius: RADIUS.lg,
    borderWidth: BORDER_WIDTH.thin,
    padding: SPACING.s3,
    alignItems: 'center',
    gap: SPACING.s1,
  },
  effectTitle: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    fontWeight: TYPOGRAPHY.overline.fontWeight,
    letterSpacing: LETTER_SPACING.overline,
  },
  sellLine: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: TYPOGRAPHY.caption.lineHeight,
    fontWeight: '600',
  },
  sellValue: {
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
