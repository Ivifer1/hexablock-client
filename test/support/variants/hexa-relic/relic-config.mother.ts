/** Literal stage/boss arrangements from the existing catalog contract. */
export class RelicConfigMother {
  public static openingRound() { return { stage: 0, boss: undefined }; }
  public static nextLevelOpening() { return { stage: 3, boss: undefined }; }
  public static glacialBoss() { return { stage: 2, boss: 0 }; }
  public static singleHandBoss() { return { stage: 5, boss: 1 }; }
  public static hiddenColorsBoss() { return { stage: 8, boss: 2 }; }
}
