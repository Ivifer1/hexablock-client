import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type {
  RoguelikeRelicDTO,
  RoguelikeShopViewDTO,
} from '../../application/dtos';
import type { IRoguelikeShopController } from '../../application/ports';
import { BORDER_WIDTH, RADIUS, SPACING, TYPOGRAPHY, type Theme } from '../theme';
import { AppButton } from '../ui';
import { MiniPatternDiagram, RelicEmblem } from './RelicSvgIcons';

interface RelicShopSheetProps {
  readonly shop: RoguelikeShopViewDTO;
  readonly equippedRelics: readonly RoguelikeRelicDTO[];
  readonly coins: number;
  readonly maxRelics: number;
  readonly nextStageName: string;
  readonly nextStageIsBoss: boolean;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly shopController: IRoguelikeShopController;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const RARITY_BORDER: Readonly<Record<string, string>> = {
  common: '#94A3B8',
  rare: '#0891B2',
  epic: '#7C3AED',
  legendary: '#D97706',
};

const RARITY_TEXT: Readonly<Record<string, string>> = {
  common: 'COMUN',
  rare: 'RARA',
  epic: 'EPICA',
  legendary: 'LEGENDARIA',
};

export function RelicShopSheet({
  shop,
  equippedRelics,
  coins,
  maxRelics,
  nextStageName,
  nextStageIsBoss,
  accentColor,
  theme,
  isDark,
  shopController,
}: RelicShopSheetProps) {
  const [swappingOfferIndex, setSwappingOfferIndex] = useState<number | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    readonly text: string;
    readonly tone: 'buy' | 'sell';
  } | null>(null);

  const [sheetSlide] = useState(() => new Animated.Value(40));
  const [coinsScale] = useState(() => new Animated.Value(1));
  const [cardsAnim] = useState(() => new Animated.Value(1));
  const prevCoinsRef = useRef(coins);

  useEffect(() => {
    Animated.spring(sheetSlide, {
      toValue: 0,
      stiffness: 220,
      damping: 20,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [sheetSlide]);

  useEffect(() => {
    if (prevCoinsRef.current === coins) return;
    prevCoinsRef.current = coins;
    coinsScale.setValue(1.24);
    Animated.spring(coinsScale, {
      toValue: 1,
      stiffness: 260,
      damping: 12,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [coins, coinsScale]);

  useEffect(() => {
    if (!feedbackBanner) return;
    const t = setTimeout(() => setFeedbackBanner(null), 1600);
    return () => clearTimeout(t);
  }, [feedbackBanner]);

  const pulseCards = () => {
    cardsAnim.setValue(0.86);
    Animated.spring(cardsAnim, {
      toValue: 1,
      stiffness: 220,
      damping: 14,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const swappingOffer =
    swappingOfferIndex !== null ? shop.relicOffers[swappingOfferIndex] : null;

  const handleOfferPress = (offerIndex: number, canBuyDirect: boolean, name: string, price: number) => {
    if (canBuyDirect) {
      setSwappingOfferIndex(null);
      shopController.buyRelic(offerIndex);
      setFeedbackBanner({ text: `Comprada: ${name} (-${price} Hexas)`, tone: 'buy' });
      return;
    }
    setSwappingOfferIndex((prev) => (prev === offerIndex ? null : offerIndex));
  };

  const handleEquippedPress = (relic: RoguelikeRelicDTO) => {
    if (swappingOfferIndex !== null && swappingOffer) {
      shopController.swapRelic(swappingOfferIndex, relic.slotIndex);
      setFeedbackBanner({
        text: `Intercambiada por ${swappingOffer.name}`,
        tone: 'buy',
      });
      setSwappingOfferIndex(null);
      return;
    }
    shopController.sellRelic(relic.slotIndex);
    setFeedbackBanner({
      text: `Vendida: ${relic.name} (+${relic.sellPrice} Hexas)`,
      tone: 'sell',
    });
  };

  return (
    <View style={[styles.backdrop, { backgroundColor: theme.backdrop }]}>
      <Animated.View
        style={[
          styles.sheet,
          {
            backgroundColor: theme.bg,
            borderColor: theme.borderStrong,
            transform: [{ translateY: sheetSlide }],
          },
        ]}
      >
        <View style={[styles.handle, { backgroundColor: theme.borderStrong }]} />

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={[TYPOGRAPHY.title2, { color: theme.textPrimary }]}>Tienda</Text>
            {shop.lastRewardCoins > 0 ? (
              <Text style={[styles.rewardTag, { color: theme.success }]}>
                Ronda superada · +{shop.lastRewardCoins} Hexas
              </Text>
            ) : null}
          </View>
          <View style={styles.headerActions}>
            <Animated.View
              style={[
                styles.coinsPill,
                {
                  backgroundColor: `${theme.warning}1E`,
                  borderColor: theme.warning,
                  transform: [{ scale: coinsScale }],
                },
              ]}
            >
              <Text style={[styles.coinsText, { color: theme.warning }]}>
                {coins} Hexas
              </Text>
            </Animated.View>
            <AppButton
              label={`Reroll · ${shop.rerollCost}`}
              size="s"
              variant="secondary"
              theme={theme}
              isDark={isDark}
              disabled={!shop.canReroll}
              onPress={() => {
                setSwappingOfferIndex(null);
                shopController.rerollShop();
                pulseCards();
                setFeedbackBanner({
                  text: `Ofertas renovadas (-${shop.rerollCost} Hexas)`,
                  tone: 'buy',
                });
              }}
            />
          </View>
        </View>

        {feedbackBanner ? (
          <View
            style={[
              styles.feedbackPill,
              {
                backgroundColor:
                  feedbackBanner.tone === 'sell'
                    ? `${theme.success}22`
                    : `${accentColor}1E`,
                borderColor:
                  feedbackBanner.tone === 'sell' ? theme.success : accentColor,
              },
            ]}
          >
            <Text
              style={[
                styles.feedbackText,
                {
                  color:
                    feedbackBanner.tone === 'sell' ? theme.success : accentColor,
                },
              ]}
            >
              {feedbackBanner.text}
            </Text>
          </View>
        ) : null}

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollBody}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
            RELIQUIAS DISPONIBLES
          </Text>
          <Animated.View
            style={[styles.relicCardsRow, { transform: [{ scale: cardsAnim }] }]}
          >
            {shop.relicOffers.map((offer) => {
              const borderCol = RARITY_BORDER[offer.rarity] ?? theme.borderDefault;
              const isSwappingThis = swappingOfferIndex === offer.offerIndex;
              const enabled = !offer.sold && (offer.canBuyDirect || offer.canSwap);
              const ctaText = offer.sold
                ? 'Adquirida'
                : offer.canBuyDirect
                  ? `${offer.price} Hexas`
                  : offer.canSwap
                    ? isSwappingThis
                      ? 'Elige abajo'
                      : `Cambiar · ${offer.price}`
                    : `${offer.price} Hexas`;

              return (
                <View
                  key={`${offer.relicId}-${offer.offerIndex}`}
                  style={[
                    styles.relicCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: isSwappingThis ? accentColor : borderCol,
                      opacity: offer.sold ? 0.45 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.rarityMini, { color: borderCol }]}>
                    {RARITY_TEXT[offer.rarity]}
                  </Text>
                  <RelicEmblem
                    iconKey={offer.iconKey}
                    color={offer.accentColor}
                    size={50}
                  />
                  <Text
                    style={[styles.cardName, { color: theme.textPrimary }]}
                    numberOfLines={1}
                  >
                    {offer.name}
                  </Text>
                  <Text
                    style={[styles.cardDesc, { color: theme.textSecondary }]}
                    numberOfLines={3}
                  >
                    {offer.description}
                  </Text>
                  <Pressable
                    disabled={!enabled}
                    onPress={() =>
                      handleOfferPress(
                        offer.offerIndex,
                        offer.canBuyDirect,
                        offer.name,
                        offer.price,
                      )
                    }
                    style={[
                      styles.cardBuyBtn,
                      {
                        backgroundColor: enabled ? accentColor : theme.surfaceSubdued,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.cardBuyText,
                        { color: enabled ? '#FFFFFF' : theme.textTertiary },
                      ]}
                    >
                      {ctaText}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </Animated.View>

          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
            MEJORAS DE PATRON
          </Text>
          <View style={styles.upgradesCol}>
            {shop.extraOffers.map((extra) => (
              <View
                key={`${extra.name}-${extra.offerIndex}`}
                style={[
                  styles.upgradeRow,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.borderDefault,
                    opacity: extra.sold ? 0.45 : 1,
                  },
                ]}
              >
                <View
                  style={[
                    styles.diagramWrap,
                    { backgroundColor: theme.surfaceSubdued },
                  ]}
                >
                  <MiniPatternDiagram
                    patternKey={extra.iconKey}
                    accentColor={accentColor}
                  />
                </View>
                <View style={styles.upgradeInfo}>
                  <Text style={[styles.upgradeName, { color: theme.textPrimary }]}>
                    Subir nivel: {extra.name}
                  </Text>
                  <Text style={[styles.upgradeDesc, { color: theme.textSecondary }]}>
                    {extra.description}
                  </Text>
                </View>
                <Pressable
                  disabled={!extra.canBuy}
                  onPress={() => {
                    shopController.buyExtra(extra.offerIndex);
                    setFeedbackBanner({
                      text: `Mejora aplicada: ${extra.name} (-${extra.price} Hexas)`,
                      tone: 'buy',
                    });
                  }}
                  style={[
                    styles.upgradeBuyBtn,
                    {
                      backgroundColor: extra.canBuy
                        ? theme.primary
                        : theme.surfaceSubdued,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.cardBuyText,
                      { color: extra.canBuy ? '#FFFFFF' : theme.textTertiary },
                    ]}
                  >
                    {extra.sold ? 'Listo' : `${extra.price}`}
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>

          <View style={styles.equippedHeader}>
            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
              {swappingOffer
                ? `REEMPLAZAR POR ${swappingOffer.name.toUpperCase()}`
                : `TUS RELIQUIAS (${equippedRelics.length}/${maxRelics}) · TOCA PARA VENDER`}
            </Text>
            {swappingOffer ? (
              <Pressable onPress={() => setSwappingOfferIndex(null)}>
                <Text style={[styles.cancelText, { color: accentColor }]}>Cancelar</Text>
              </Pressable>
            ) : null}
          </View>
          <View style={styles.equippedStrip}>
            {equippedRelics.map((relic) => {
              const canSwapThis =
                !swappingOffer || coins + relic.sellPrice >= swappingOffer.price;
              return (
                <Pressable
                  key={`${relic.id}-${relic.slotIndex}`}
                  disabled={!canSwapThis}
                  onPress={() => handleEquippedPress(relic)}
                  style={[
                    styles.equippedCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: swappingOffer
                        ? canSwapThis
                          ? accentColor
                          : theme.borderDefault
                        : theme.borderDefault,
                      opacity: canSwapThis ? 1 : 0.4,
                    },
                  ]}
                >
                  <RelicEmblem
                    iconKey={relic.iconKey}
                    color={relic.accentColor}
                    size={34}
                  />
                  <Text
                    style={[styles.eqName, { color: theme.textPrimary }]}
                    numberOfLines={1}
                  >
                    {relic.name}
                  </Text>
                  <Text
                    style={[
                      styles.eqAction,
                      { color: swappingOffer ? accentColor : theme.warning },
                    ]}
                  >
                    {swappingOffer
                      ? `Cambiar +${relic.sellPrice}`
                      : `Vender +${relic.sellPrice}`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <AppButton
          label={
            nextStageIsBoss
              ? `Enfrentar Jefe: ${nextStageName}`
              : `Ir a ${nextStageName}`
          }
          size="l"
          fullWidth
          theme={theme}
          isDark={isDark}
          onPress={() => {
            setSwappingOfferIndex(null);
            shopController.nextRound();
          }}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    inset: 0,
    justifyContent: 'flex-end',
    zIndex: 40,
  },
  sheet: {
    maxHeight: '90%',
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
    gap: SPACING.s2,
  },
  headerLeft: { flex: 1 },
  rewardTag: { fontSize: 11, fontWeight: '700', marginTop: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  coinsPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: BORDER_WIDTH.thin,
  },
  coinsText: { fontSize: 12, fontWeight: '800' },
  feedbackPill: {
    borderRadius: RADIUS.md,
    borderWidth: BORDER_WIDTH.thin,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  feedbackText: { fontSize: 12, fontWeight: '800' },
  scroll: { maxHeight: 470 },
  scrollBody: { gap: SPACING.s3, paddingBottom: SPACING.s2 },
  sectionTitle: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  relicCardsRow: { flexDirection: 'row', gap: 8 },
  relicCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },
  rarityMini: { fontSize: 8, fontWeight: '800', letterSpacing: 0.6 },
  cardName: { fontSize: 11, fontWeight: '800', textAlign: 'center' },
  cardDesc: { fontSize: 10, textAlign: 'center', lineHeight: 13, minHeight: 39 },
  cardBuyBtn: {
    width: '100%',
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    alignItems: 'center',
  },
  cardBuyText: { fontSize: 11, fontWeight: '800' },
  upgradesCol: { gap: 8 },
  upgradeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: RADIUS.lg,
    borderWidth: BORDER_WIDTH.thin,
  },
  diagramWrap: {
    width: 48,
    height: 40,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upgradeInfo: { flex: 1 },
  upgradeName: { fontSize: 13, fontWeight: '800' },
  upgradeDesc: { fontSize: 11, marginTop: 1 },
  upgradeBuyBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  equippedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cancelText: { fontSize: 11, fontWeight: '800' },
  equippedStrip: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  equippedCard: {
    width: '31.5%',
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    padding: 7,
    alignItems: 'center',
    gap: 3,
  },
  eqName: { fontSize: 10, fontWeight: '700' },
  eqAction: { fontSize: 9, fontWeight: '800' },
});
