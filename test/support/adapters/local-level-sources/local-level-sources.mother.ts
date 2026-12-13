import { LocalFitLevelSource, LocalSortLevelSource } from '../../../../src/adapters/http';
export class LocalLevelSourcesMother {
  public static fit() { return { source: new LocalFitLevelSource(), levelNumber: 3 }; }
  public static sort() { return { source: new LocalSortLevelSource(), levelNumber: 2 }; }
}
