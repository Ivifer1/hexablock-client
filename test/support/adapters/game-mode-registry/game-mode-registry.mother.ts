import type { GameModeDescriptor } from '../../../../src/application/modes';
export class GameModeRegistryMother {
  public static lines(): GameModeDescriptor {
    return {
      id: 'hexa-lines', nameKey: 'games.lines.name', descriptionKey: 'games.lines.description',
      entryKind: 'LEVELS', progressDescriptor: 'stars', previewKey: 'lines', iconKey: 'lines',
      accentColor: '#0891B2', hudComponents: ['score'], controls: ['pause'],
    };
  }
  public static merge(): GameModeDescriptor { return { ...this.lines(), id: 'hexa-merge', entryKind: 'DIRECT' }; }
  public static fifth(): GameModeDescriptor { return { ...this.lines(), id: 'hexa-fill', entryKind: 'DIRECT' }; }
  public static entry(entryKind: 'DIRECT' | 'LEVELS'): GameModeDescriptor {
    return { ...this.lines(), id: `mode-${entryKind.toLowerCase()}`, entryKind };
  }
}
