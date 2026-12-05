/**
 * IVariantLevelSource<TLevelConfig> (Application Output Port - DIP)
 *
 * Generic intent-based port for loading level definitions for any
 * level-based game variant without coupling to HTTP or local fixtures.
 */
export interface IVariantLevelSource<TLevelConfig> {
  loadLevel(levelNumber: number): TLevelConfig | Promise<TLevelConfig>;
  getTotalLevels(): number | Promise<number>;
}
