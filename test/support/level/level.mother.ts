export class LevelMother {
  public static matchingIdentifier(): { variantId: string; levelNumber: number } {
    return { variantId: 'mode-puzzle', levelNumber: 2 };
  }

  public static blankGoal(): { type: string; target: number } {
    return { type: '   ', target: 3 };
  }

  public static goalWithTarget(target: number): { type: string; target: number } {
    return { type: 'CLEAR_STACKS', target };
  }
}
