export interface IRoguelikeShopController {
  buyRelic(offerIndex: number): void;
  sellRelic(slotIndex: number): void;
  swapRelic(offerIndex: number, replaceSlotIndex: number): void;
  buyExtra(offerIndex: number): void;
  rerollShop(): void;
  nextRound(): void;
}
