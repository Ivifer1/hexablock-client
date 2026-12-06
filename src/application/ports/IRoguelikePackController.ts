export interface IRoguelikePackController {
  pickPackOption(optionIndex: number, replaceSlotIndex?: number): void;
  skipPack(): void;
}
