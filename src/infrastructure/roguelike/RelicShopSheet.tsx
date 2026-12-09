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
import {
  STANDARD_SOUND_EFFECTS,
  type IRoguelikePackController,
  type IRoguelikeShopController,
} from '../../application/ports';
import { UI_SOUND_EFFECTS, useSoundEffects } from '../audio';
import { useReducedMotion } from '../motion';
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
import { RelicBoosterPackModal } from './RelicBoosterPackModal';
import { RelicEmblem, RelicVectorIcon } from './RelicSvgIcons';

type TranslateFn = (key: string, params?: Readonly<Record<string, string | number>>) => string;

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
  readonly t: TranslateFn;
  readonly shopController: IRoguelikeShopController;
  readonly packController: IRoguelikePackController;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

function resolveRarityBorder(rarity: string, theme: Theme): string {
  switch (rarity) {
    case 'rare':
      return theme.modeAccents.cyan ?? theme.primary;
    case 'epic':
      return theme.modeAccents.violet ?? theme.primary;
    case 'legendary':
      return theme.modeAccents.amber ?? theme.warning;
    default:
      return theme.borderStrong;
  }
}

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
  t,
  shopController,
  packController,
}: RelicShopSheetProps) {
  const reduceMotion = useReducedMotion();
  const sfx = useSoundEffects();
  const [swappingOfferIndex, setSwappingOfferIndex] = useState<number | null>(null);
  const [confirmSellRelic, setConfirmSellRelic] = useState<RoguelikeRelicDTO | null>(null);
  const [purchasedShowcase, setPurchasedShowcase] = useState<RoguelikeShopRelicDTO | null>(null);

  const [sheetSlide] = useState(() => new Animated.Value(reduceMotion ? 0 : 32));
  const [coinsScale] = useState(() => new Animated.Value(1));
  const [cardsAnim] = useState(() => new Animated.Value(1));
  const [buyScale] = useState(() => new Animated.Value(reduceMotion ? 1 : 0.6));
  const [buyOpacity] = useState(() => new Animated.Value(0));
  const prevCoinsRef = useRef(coins);

  useEffect(() => {
    if (reduceMotion) {
      sheetSlide.setValue(0);
      return;
    }
    Animated.spring(sheetSlide, {
      toValue: 0,
      stiffness: 210,
      damping: 20,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [reduceMotion, sheetSlide]);

  useEffect(() => {
    if (prevCoinsRef.current === coins) return;
    prevCoinsRef.current = coins;
    if (reduceMotion) return;
    coinsScale.setValue(1.18);
    Animated.spring(coinsScale, {
      toValue: 1,
      stiffness: 240,
      damping: 13,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [coins, coinsScale, reduceMotion]);

  const triggerPurchaseShowcase = (offer: RoguelikeShopRelicDTO) => {
    setPurchasedShowcase(offer);
    if (reduceMotion) {
      buyScale.setValue(1);
      buyOpacity.setValue(1);
      setTimeout(() => setPurchasedShowcase(null), 900);
      return;
    }
    buyScale.setValue(0.6);
    buyOpacity.setValue(0);
    Animated.sequence([
      Animated.parallel([
        Animated.spring(buyScale, {
          toValue: 1,
          stiffness: 190,
          damping: 13,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(buyOpacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.delay(800),
      Animated.parallel([
        Animated.timing(buyScale, {
          toValue: 0.85,
          duration: 220,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(buyOpacity, {
          toValue: 0,
          duration: 220,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ]).start(({ finished }) => {
      if (finished) setPurchasedShowcase(null);
    });
  };

  const pulseCards = () => {
    if (reduceMotion) return;
    cardsAnim.setValue(0.9);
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
      sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_CONFIRM);
      setSwappingOfferIndex(null);
      shopController.buyRelic(offer.offerIndex);
      triggerPurchaseShowcase(offer);
      return;
    }
    if (!offer.canSwap) return;
    sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
    setSwappingOfferIndex((prev) =>
      prev === offer.offerIndex ? null : offer.offerIndex,
    );
  };

  const handleEquippedPress = (relic: RoguelikeRelicDTO) => {
    if (swappingOfferIndex !== null && swappingOffer) {
      sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_CONFIRM);
      shopController.swapRelic(swappingOfferIndex, relic.slotIndex);
      triggerPurchaseShowcase(swappingOffer);
      setSwappingOfferIndex(null);
      setConfirmSellRelic(null);
      return;
    }
    sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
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

        <View style={styles.header}>
          <Text style={[TYPOGRAPHY.title2, { color: theme.textPrimary }]}>
            {t('relic.shop_title')}
          </Text>
          <View style={styles.headerActions}>
            <Animated.View
              style={[
                styles.coinsPill,
                {
                  backgroundColor: theme.surfaceSubdued,
                  borderColor: theme.borderDefault,
                  transform: [{ scale: coinsScale }],
                },
              ]}
            >
              <Text style={[styles.coinsText, { color: theme.textPrimary }]}>
                {coins} {t('relic.coins_short')}
              </Text>
            </Animated.View>
            <AppButton
              label={t('relic.shop_reroll', { cost: shop.rerollCost })}
              size="s"
              variant="secondary"
              theme={theme}
              isDark={isDark}
              disabled={!shop.canReroll}
              onPress={() => {
                sfx.playSfx(STANDARD_SOUND_EFFECTS.TRAY_REFILL);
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
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
              {swappingOffer
                ? t('relic.shop_replace_for', { name: swappingOffer.name.toUpperCase() })
                : t('relic.shop_your_relics', {
                    count: equippedRelics.length,
                    max: maxRelics,
                  })}
            </Text>
            {swappingOffer ? (
              <Pressable onPress={() => setSwappingOfferIndex(null)}>
                <Text style={[styles.cancelText, { color: accentColor }]}>
                  {t('relic.cancel')}
                </Text>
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
                  accessibilityLabel={relic.name}
                  style={[
                    styles.equippedMini,
                    {
                      backgroundColor: theme.surface,
                      borderColor: isPendingSell
                        ? theme.warning
                        : swappingOffer && canSwapThis
                          ? theme.primary
                          : theme.borderDefault,
                      opacity: canSwapThis ? 1 : 0.4,
                    },
                  ]}
                >
                  <RelicEmblem
                    iconKey={relic.iconKey}
                    color={relic.accentColor}
                    size={28}
                  />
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
                {t('relic.shop_sell_confirm', {
                  name: confirmSellRelic.name,
                  price: confirmSellRelic.sellPrice,
                })}
              </Text>
              <View style={styles.confirmBtns}>
                <Pressable
                  onPress={() => {
                    sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
                    setConfirmSellRelic(null);
                  }}
                  style={[styles.confirmBtn, { backgroundColor: theme.surfaceSubdued }]}
                >
                  <Text style={[styles.confirmBtnTxt, { color: theme.textSecondary }]}>
                    {t('relic.shop_sell_no')}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    sfx.playSfx(STANDARD_SOUND_EFFECTS.CLEAR);
                    const sold = confirmSellRelic;
                    setConfirmSellRelic(null);
                    shopController.sellRelic(sold.slotIndex);
                  }}
                  style={[styles.confirmBtn, { backgroundColor: theme.warning }]}
                >
                  <Text style={[styles.confirmBtnTxt, { color: theme.primaryFg }]}>
                    {t('relic.shop_sell_yes')}
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
            {t('relic.shop_offers')}
          </Text>
          <Animated.View
            style={[styles.relicCardsRow, { transform: [{ scale: cardsAnim }] }]}
          >
            {shop.relicOffers.map((offer) => {
              const isSwappingThis = swappingOfferIndex === offer.offerIndex;
              const enabled = !offer.sold && (offer.canBuyDirect || offer.canSwap);
              const ctaText = offer.sold
                ? t('relic.shop_sold')
                : offer.canBuyDirect
                  ? `${offer.price} ${t('relic.coins_short')}`
                  : offer.canSwap
                    ? isSwappingThis
                      ? t('relic.shop_pick_above')
                      : t('relic.shop_swap_price', { price: offer.price })
                    : `${offer.price} ${t('relic.coins_short')}`;

              return (
                <View
                  key={`${offer.relicId}-${offer.offerIndex}`}
                  style={[
                    styles.relicCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: isSwappingThis ? theme.primary : theme.borderDefault,
                      opacity: offer.sold ? 0.42 : 1,
                    },
                  ]}
                >
                  <RelicEmblem
                    iconKey={offer.iconKey}
                    color={offer.accentColor}
                    size={40}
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
                        backgroundColor: enabled ? theme.primary : theme.surfaceSubdued,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.cardBuyText,
                        { color: enabled ? theme.primaryFg : theme.textTertiary },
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
            {t('relic.shop_packs')}
          </Text>
          <View style={styles.packsRow}>
            {shop.packOffers.map((pack) => {
              const packColor =
                pack.kind === 'PATTERN_PACK'
                  ? (theme.modeAccents.violet ?? theme.primary)
                  : (theme.modeAccents.amber ?? theme.warning);
              return (
                <Pressable
                  key={`${pack.kind}-${pack.packIndex}`}
                  disabled={!pack.canOpen}
                  onPress={() => {
                    sfx.playSfx(STANDARD_SOUND_EFFECTS.PIECE_SELECT);
                    setConfirmSellRelic(null);
                    setSwappingOfferIndex(null);
                    shopController.openPack(pack.packIndex);
                  }}
                  style={[
                    styles.packCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: pack.canOpen
                        ? blendHex(theme.borderDefault, packColor, TINT_RATIO.strong)
                        : theme.borderDefault,
                      opacity: pack.opened ? 0.42 : pack.canOpen ? 1 : 0.65,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.packBadge,
                      { backgroundColor: blendHex(theme.surface, packColor, TINT_RATIO.subtle) },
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
                        { color: pack.canOpen ? theme.primaryFg : theme.textTertiary },
                      ]}
                    >
                      {pack.opened
                        ? t('relic.shop_pack_opened')
                        : t('relic.shop_pack_open', { price: pack.price })}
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
              ? t('relic.shop_next_boss', { name: nextStageName })
              : t('relic.shop_next_stage', { name: nextStageName })
          }
          size="l"
          fullWidth
          theme={theme}
          isDark={isDark}
          onPress={() => {
            sfx.playSfx(UI_SOUND_EFFECTS.GAME_START);
            setSwappingOfferIndex(null);
            setConfirmSellRelic(null);
            shopController.nextRound();
          }}
        />
      </Animated.View>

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
                borderColor: resolveRarityBorder(purchasedShowcase.rarity, theme),
                opacity: buyOpacity,
                transform: [{ scale: buyScale }],
              },
            ]}
          >
            <Text
              style={[
                styles.buyTag,
                { color: resolveRarityBorder(purchasedShowcase.rarity, theme) },
              ]}
            >
              {t('relic.shop_equipped_tag')}
            </Text>
            <RelicEmblem
              iconKey={purchasedShowcase.iconKey}
              color={purchasedShowcase.accentColor}
              size={72}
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
          t={t}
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
    paddingBottom: Platform.OS === 'android' ? SPACING.s6 : SPACING.s4,
    gap: SPACING.s3,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: RADIUS.full,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.s2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.s2,
  },
  coinsPill: {
    paddingHorizontal: SPACING.s3,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: BORDER_WIDTH.thin,
  },
  coinsText: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  scroll: {
    maxHeight: 480,
  },
  scrollBody: {
    gap: SPACING.s2,
    paddingBottom: SPACING.s2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    fontWeight: TYPOGRAPHY.overline.fontWeight,
    letterSpacing: LETTER_SPACING.overline,
    marginTop: 2,
  },
  cancelText: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    fontWeight: '700',
  },
  equippedStrip: {
    flexDirection: 'row',
    gap: SPACING.s2,
  },
  equippedMini: {
    flex: 1,
    height: 46,
    borderRadius: RADIUS.md,
    borderWidth: BORDER_WIDTH.thin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  equippedMiniEmpty: {
    borderStyle: 'dashed',
    opacity: 0.4,
  },
  confirmBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.md,
    borderWidth: BORDER_WIDTH.thin,
    paddingHorizontal: SPACING.s3,
    paddingVertical: SPACING.s2,
    gap: SPACING.s2,
  },
  confirmText: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    fontWeight: '600',
    flex: 1,
  },
  confirmBtns: {
    flexDirection: 'row',
    gap: SPACING.s2,
  },
  confirmBtn: {
    paddingHorizontal: SPACING.s3,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  confirmBtnTxt: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    fontWeight: '700',
  },
  relicCardsRow: {
    flexDirection: 'row',
    gap: SPACING.s2,
  },
  relicCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: BORDER_WIDTH.thin,
    padding: SPACING.s2,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.s1,
  },
  cardName: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: TYPOGRAPHY.caption.lineHeight,
    fontWeight: '700',
    textAlign: 'center',
  },
  cardDesc: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    textAlign: 'center',
    minHeight: 36,
  },
  cardBuyBtn: {
    width: '100%',
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    alignItems: 'center',
  },
  cardBuyText: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  packsRow: {
    flexDirection: 'row',
    gap: SPACING.s2,
  },
  packCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: BORDER_WIDTH.thin,
    padding: SPACING.s3,
    alignItems: 'center',
    gap: SPACING.s2,
  },
  packBadge: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packName: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: TYPOGRAPHY.caption.lineHeight,
    fontWeight: '700',
    textAlign: 'center',
  },
  packSub: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    textAlign: 'center',
  },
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
  buyTag: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    fontWeight: TYPOGRAPHY.overline.fontWeight,
    letterSpacing: LETTER_SPACING.wide,
  },
});
