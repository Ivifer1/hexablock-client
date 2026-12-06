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
  RoguelikeShopRelicDTO,
  RoguelikeShopViewDTO,
} from '../../application/dtos';
import type {
  IRoguelikePackController,
  IRoguelikeShopController,
} from '../../application/ports';
import { BORDER_WIDTH, RADIUS, SPACING, TYPOGRAPHY, type Theme } from '../theme';
import { AppButton } from '../ui';
import { RelicBoosterPackModal } from './RelicBoosterPackModal';
import { RelicEmblem, RelicVectorIcon } from './RelicSvgIcons';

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
  readonly packController: IRoguelikePackController;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const RARITY_BORDER: Readonly<Record<string, string>> = {
  common: '#94A3B8',
  rare: '#0891B2',
  epic: '#7C3AED',
  legendary: '#D97706',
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
  packController,
}: RelicShopSheetProps) {
  const [swappingOfferIndex, setSwappingOfferIndex] = useState<number | null>(null);
  const [confirmSellRelic, setConfirmSellRelic] = useState<RoguelikeRelicDTO | null>(null);
  const [purchasedShowcase, setPurchasedShowcase] = useState<RoguelikeShopRelicDTO | null>(null);

  const [sheetSlide] = useState(() => new Animated.Value(40));
  const [coinsScale] = useState(() => new Animated.Value(1));
  const [cardsAnim] = useState(() => new Animated.Value(1));
  const [buyScale] = useState(() => new Animated.Value(0.5));
  const [buyOpacity] = useState(() => new Animated.Value(0));
  const prevCoinsRef = useRef(coins);

  useEffect(() => {
    Animated.spring(sheetSlide, {
      toValue: 0,
      stiffness: 210,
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
      stiffness: 240,
      damping: 12,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [coins, coinsScale]);

  const triggerPurchaseShowcase = (offer: RoguelikeShopRelicDTO) => {
    setPurchasedShowcase(offer);
    buyScale.setValue(0.45);
    buyOpacity.setValue(0);
    Animated.sequence([
      Animated.parallel([
        Animated.spring(buyScale, {
          toValue: 1,
          stiffness: 190,
          damping: 12,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(buyOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.delay(850),
      Animated.parallel([
        Animated.timing(buyScale, {
          toValue: 0.78,
          duration: 260,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(buyOpacity, {
          toValue: 0,
          duration: 260,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ]).start(({ finished }) => {
      if (finished) setPurchasedShowcase(null);
    });
  };

  const pulseCards = () => {
    cardsAnim.setValue(0.86);
    Animated.spring(cardsAnim, {
      toValue: 1,
      stiffness: 200,
      damping: 14,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const swappingOffer =
    swappingOfferIndex !== null ? shop.relicOffers[swappingOfferIndex] : null;

  const handleOfferPress = (offer: RoguelikeShopRelicDTO) => {
    setConfirmSellRelic(null);
    if (offer.canBuyDirect) {
      setSwappingOfferIndex(null);
      shopController.buyRelic(offer.offerIndex);
      triggerPurchaseShowcase(offer);
      return;
    }
    if (!offer.canSwap) return;
    setSwappingOfferIndex((prev) =>
      prev === offer.offerIndex ? null : offer.offerIndex,
    );
  };

  const handleEquippedPress = (relic: RoguelikeRelicDTO) => {
    if (swappingOfferIndex !== null && swappingOffer) {
      shopController.swapRelic(swappingOfferIndex, relic.slotIndex);
      triggerPurchaseShowcase(swappingOffer);
      setSwappingOfferIndex(null);
      setConfirmSellRelic(null);
      return;
    }
    setConfirmSellRelic((prev) =>
      prev?.slotIndex === relic.slotIndex ? null : relic,
    );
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

        {/* Clean Header (No "Ronda superada" clutter) */}
        <View style={styles.header}>
          <Text style={[TYPOGRAPHY.title2, { color: theme.textPrimary }]}>Tienda</Text>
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
                {coins} Hexcoin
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
                setConfirmSellRelic(null);
                shopController.rerollShop();
                pulseCards();
              }}
            />
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollBody}
          showsVerticalScrollIndicator={false}
        >
          {/* 1. Equipped Relics First (Compact + Safe Sell Confirmation) */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
              {swappingOffer
                ? `REEMPLAZAR POR ${swappingOffer.name.toUpperCase()}`
                : `TUS RELIQUIAS (${equippedRelics.length}/${maxRelics})`}
            </Text>
            {swappingOffer ? (
              <Pressable onPress={() => setSwappingOfferIndex(null)}>
                <Text style={[styles.cancelText, { color: accentColor }]}>Cancelar</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.equippedStrip}>
            {Array.from({ length: maxRelics }).map((_, idx) => {
              const relic = equippedRelics[idx];
              if (!relic) {
                return (
                  <View
                    key={`shop-empty-${idx}`}
                    style={[
                      styles.equippedMini,
                      styles.equippedMiniEmpty,
                      {
                        backgroundColor: theme.surfaceSubdued,
                        borderColor: theme.borderDefault,
                      },
                    ]}
                  />
                );
              }
              const canSwapThis =
                !swappingOffer || coins + relic.sellPrice >= swappingOffer.price;
              const isPendingSell = confirmSellRelic?.slotIndex === relic.slotIndex;
              return (
                <Pressable
                  key={`${relic.id}-${relic.slotIndex}`}
                  disabled={!canSwapThis}
                  onPress={() => handleEquippedPress(relic)}
                  style={[
                    styles.equippedMini,
                    {
                      backgroundColor: theme.surface,
                      borderColor: isPendingSell
                        ? theme.warning
                        : swappingOffer
                          ? canSwapThis
                            ? accentColor
                            : theme.borderDefault
                          : relic.accentColor,
                      opacity: canSwapThis ? 1 : 0.4,
                    },
                  ]}
                >
                  <RelicEmblem
                    iconKey={relic.iconKey}
                    color={relic.accentColor}
                    size={28}
                  />
                  <Text
                    style={[styles.eqName, { color: theme.textPrimary }]}
                    numberOfLines={1}
                  >
                    {relic.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {confirmSellRelic ? (
            <View
              style={[
                styles.confirmBar,
                { backgroundColor: theme.surface, borderColor: theme.warning },
              ]}
            >
              <Text style={[styles.confirmText, { color: theme.textPrimary }]}>
                Vender {confirmSellRelic.name} por +{confirmSellRelic.sellPrice} Hexcoin?
              </Text>
              <View style={styles.confirmBtns}>
                <Pressable
                  onPress={() => setConfirmSellRelic(null)}
                  style={[styles.confirmBtn, { backgroundColor: theme.surfaceSubdued }]}
                >
                  <Text style={[styles.confirmBtnTxt, { color: theme.textSecondary }]}>
                    No
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    const sold = confirmSellRelic;
                    setConfirmSellRelic(null);
                    shopController.sellRelic(sold.slotIndex);
                  }}
                  style={[styles.confirmBtn, { backgroundColor: theme.warning }]}
                >
                  <Text style={[styles.confirmBtnTxt, { color: '#FFFFFF' }]}>
                    Vender
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {/* 2. 3 Relic Offers */}
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
            RELIQUIAS EN OFERTA
          </Text>
          <Animated.View
            style={[styles.relicCardsRow, { transform: [{ scale: cardsAnim }] }]}
          >
            {shop.relicOffers.map((offer) => {
              const borderCol = RARITY_BORDER[offer.rarity] ?? theme.borderDefault;
              const isSwappingThis = swappingOfferIndex === offer.offerIndex;
              const enabled = !offer.sold && (offer.canBuyDirect || offer.canSwap);
              const ctaText = offer.sold
                ? 'Vendida'
                : offer.canBuyDirect
                  ? `${offer.price} Hexcoin`
                  : offer.canSwap
                    ? isSwappingThis
                      ? 'Elige arriba'
                      : `Cambiar · ${offer.price}`
                    : `${offer.price} Hexcoin`;

              return (
                <View
                  key={`${offer.relicId}-${offer.offerIndex}`}
                  style={[
                    styles.relicCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: isSwappingThis ? accentColor : borderCol,
                      opacity: offer.sold ? 0.42 : 1,
                    },
                  ]}
                >
                  <RelicEmblem
                    iconKey={offer.iconKey}
                    color={offer.accentColor}
                    size={42}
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
                    onPress={() => handleOfferPress(offer)}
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

          {/* 3. Balatro Booster Packs */}
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
            PAQUETES
          </Text>
          <View style={styles.packsRow}>
            {shop.packOffers.map((pack) => {
              const packColor =
                pack.kind === 'PATTERN_PACK' ? '#7C3AED' : '#D97706';
              return (
                <Pressable
                  key={`${pack.kind}-${pack.packIndex}`}
                  disabled={!pack.canOpen}
                  onPress={() => {
                    setConfirmSellRelic(null);
                    setSwappingOfferIndex(null);
                    shopController.openPack(pack.packIndex);
                  }}
                  style={[
                    styles.packCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: pack.canOpen ? packColor : theme.borderDefault,
                      opacity: pack.opened ? 0.42 : pack.canOpen ? 1 : 0.65,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.packBadge,
                      { backgroundColor: `${packColor}1E` },
                    ]}
                  >
                    <RelicVectorIcon
                      iconKey={pack.kind === 'PATTERN_PACK' ? 'scroll' : 'prism'}
                      color={packColor}
                      size={22}
                    />
                  </View>
                  <Text style={[styles.packName, { color: theme.textPrimary }]}>
                    {pack.name}
                  </Text>
                  <Text
                    style={[styles.packSub, { color: theme.textSecondary }]}
                    numberOfLines={2}
                  >
                    {pack.subtitle}
                  </Text>
                  <View
                    style={[
                      styles.packPricePill,
                      {
                        backgroundColor: pack.canOpen
                          ? packColor
                          : theme.surfaceSubdued,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.cardBuyText,
                        { color: pack.canOpen ? '#FFFFFF' : theme.textTertiary },
                      ]}
                    >
                      {pack.opened ? 'Abierto' : `Abrir · ${pack.price} Hexcoin`}
                    </Text>
                  </View>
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
            setConfirmSellRelic(null);
            shopController.nextRound();
          }}
        />
      </Animated.View>

      {/* Relic Purchase Celebration Overlay */}
      {purchasedShowcase ? (
        <Pressable
          style={[styles.buyOverlay, { backgroundColor: theme.backdrop }]}
          onPress={() => setPurchasedShowcase(null)}
        >
          <Animated.View
            style={[
              styles.buyCard,
              {
                backgroundColor: theme.surface,
                borderColor:
                  RARITY_BORDER[purchasedShowcase.rarity] ?? accentColor,
                opacity: buyOpacity,
                transform: [{ scale: buyScale }],
              },
            ]}
          >
            <Text
              style={[
                styles.buyTag,
                {
                  color:
                    RARITY_BORDER[purchasedShowcase.rarity] ?? accentColor,
                },
              ]}
            >
              RELIQUIA EQUIPADA
            </Text>
            <RelicEmblem
              iconKey={purchasedShowcase.iconKey}
              color={purchasedShowcase.accentColor}
              size={76}
            />
            <Text
              style={[
                TYPOGRAPHY.title2,
                { color: theme.textPrimary, textAlign: 'center' },
              ]}
            >
              {purchasedShowcase.name}
            </Text>
            <Text
              style={[
                TYPOGRAPHY.caption,
                { color: theme.textSecondary, textAlign: 'center' },
              ]}
            >
              {purchasedShowcase.description}
            </Text>
          </Animated.View>
        </Pressable>
      ) : null}

      {shop.openedPack ? (
        <RelicBoosterPackModal
          openedPack={shop.openedPack}
          equippedRelics={equippedRelics}
          isRelicSlotsFull={shop.isRelicSlotsFull}
          accentColor={accentColor}
          theme={theme}
          isDark={isDark}
          packController={packController}
        />
      ) : null}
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
    maxHeight: '88%',
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderTopWidth: BORDER_WIDTH.thin,
    paddingHorizontal: SPACING.s4,
    paddingTop: SPACING.s3,
    paddingBottom: Platform.OS === 'android' ? 22 : SPACING.s4,
    gap: SPACING.s2,
  },
  handle: { width: 40, height: 4, borderRadius: RADIUS.full, alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.s2,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  coinsPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: BORDER_WIDTH.thin,
  },
  coinsText: { fontSize: 12, fontWeight: '800' },
  scroll: { maxHeight: 480 },
  scrollBody: { gap: SPACING.s2, paddingBottom: SPACING.s2 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7, marginTop: 2 },
  cancelText: { fontSize: 11, fontWeight: '800' },
  equippedStrip: { flexDirection: 'row', gap: 6 },
  equippedMini: {
    flex: 1,
    height: 54,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
    gap: 2,
  },
  equippedMiniEmpty: { borderStyle: 'dashed', opacity: 0.4 },
  eqName: { fontSize: 8, fontWeight: '700' },
  confirmBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 8,
  },
  confirmText: { fontSize: 11, fontWeight: '700', flex: 1 },
  confirmBtns: { flexDirection: 'row', gap: 6 },
  confirmBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  confirmBtnTxt: { fontSize: 11, fontWeight: '800' },
  relicCardsRow: { flexDirection: 'row', gap: 7 },
  relicCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    padding: 7,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  cardName: { fontSize: 11, fontWeight: '800', textAlign: 'center' },
  cardDesc: { fontSize: 9.5, textAlign: 'center', lineHeight: 12, minHeight: 34 },
  cardBuyBtn: {
    width: '100%',
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    alignItems: 'center',
  },
  cardBuyText: { fontSize: 10, fontWeight: '800' },
  packsRow: { flexDirection: 'row', gap: 8 },
  packCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    padding: 10,
    alignItems: 'center',
    gap: 5,
  },
  packBadge: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packName: { fontSize: 12, fontWeight: '800', textAlign: 'center' },
  packSub: { fontSize: 10, textAlign: 'center', lineHeight: 13 },
  packPricePill: {
    width: '100%',
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    marginTop: 2,
  },
  buyOverlay: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.s6,
    zIndex: 65,
  },
  buyCard: {
    width: '100%',
    maxWidth: 260,
    borderRadius: RADIUS.xl,
    borderWidth: BORDER_WIDTH.thick,
    padding: SPACING.s5,
    alignItems: 'center',
    gap: SPACING.s2,
  },
  buyTag: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
});
