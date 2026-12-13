import { HexCoord } from '../../../../src/domain/topology/hex-coord';
import {
  ColorStack,
  HEXA_SORT_LEVELS,
  HexaSortVariantFactory,
  type HexaSortColor,
  type HexaSortLevelConfig,
} from '../../../../src/domain/variants/hexa-sort';

export interface SortExample {
  readonly level: HexaSortLevelConfig;
  readonly offered: ColorStack;
  readonly next: ColorStack;
  readonly target: HexCoord;
  readonly goals?: number;
}

/** Fresh game arrangements; no transfer, scoring or completion logic. */
export class SortMother {
  public static stack(color: HexaSortColor, count: number): ColorStack {
    return ColorStack.of(Array.from({ length: count }, () => color));
  }
  public static mixedStack(): ColorStack {
    return ColorStack.of(['amber', 'amber', 'emerald', 'rose', 'rose', 'rose']);
  }
  public static transferStack(): ColorStack {
    return ColorStack.of(['amber', 'emerald', 'emerald']);
  }
  public static firstLevel(): HexaSortLevelConfig {
    return this.officialLevels()[0];
  }
  public static officialLevels(): HexaSortLevelConfig[] {
    return HEXA_SORT_LEVELS.map((level) => ({
      ...level,
      colors: [...level.colors],
      boardCells: level.boardCells?.map((cell) => ({ ...cell })),
      shapeModifiers: level.shapeModifiers
        ? [...level.shapeModifiers]
        : undefined,
      initialStacks: level.initialStacks?.map((stack) => ({
        ...stack,
        tiles: [...stack.tiles],
      })),
    }));
  }
  public static emptyCell(): SortExample {
    return {
      level: {
        ...this.firstLevel(),
        boardCells: undefined,
        shapeModifiers: undefined,
        initialStacks: [],
      },
      offered: this.stack('cyan', 2),
      next: this.stack('violet', 2),
      target: new HexCoord(0, 0),
    };
  }
  public static occupiedCell(): SortExample {
    const example = this.emptyCell();
    return {
      ...example,
      offered: this.stack('amber', 2),
      level: {
        ...example.level,
        initialStacks: [{ q: 0, r: 0, tiles: ['rose', 'rose'] }],
      },
    };
  }
  public static outsideCell(): SortExample {
    return { ...this.occupiedCell(), target: new HexCoord(5, 5) };
  }
  public static largerNeighbor(): SortExample {
    const example = this.emptyCell();
    return {
      ...example,
      target: new HexCoord(1, 0),
      next: this.stack('amber', 1),
      level: {
        ...example.level,
        initialStacks: [{ q: 0, r: 0, tiles: this.stack('cyan', 4).tiles }],
      },
    };
  }
  public static equalNeighbor(): SortExample {
    const example = this.largerNeighbor();
    return {
      ...example,
      offered: this.stack('rose', 3),
      level: {
        ...example.level,
        initialStacks: [{ q: 0, r: 0, tiles: this.stack('rose', 3).tiles }],
      },
    };
  }
  public static exposedColors(): SortExample {
    const example = this.emptyCell();
    return {
      ...example,
      target: new HexCoord(1, 0),
      offered: this.stack('rose', 3),
      level: {
        ...example.level,
        initialStacks: [
          { q: -1, r: 0, tiles: this.stack('emerald', 3).tiles },
          { q: 0, r: 0, tiles: ['emerald', 'emerald', 'rose', 'rose'] },
        ],
      },
    };
  }
  public static mixedPileAtTen(): SortExample {
    const example = this.emptyCell();
    return {
      ...example,
      target: new HexCoord(1, 0),
      offered: this.stack('cyan', 4),
      level: {
        ...example.level,
        clearedStacks: 3,
        initialStacks: [
          {
            q: 0,
            r: 0,
            tiles: ['amber', 'amber', ...this.stack('cyan', 6).tiles],
          },
        ],
      },
    };
  }
  public static lastGoal(): SortExample {
    const example = this.emptyCell();
    return {
      ...example,
      target: new HexCoord(1, 0),
      offered: this.stack('emerald', 4),
      goals: 2,
      level: {
        ...example.level,
        clearedStacks: 3,
        initialStacks: [{ q: 0, r: 0, tiles: this.stack('emerald', 6).tiles }],
      },
    };
  }
  public static lastFreeCell(): SortExample {
    const example = this.emptyCell();
    const coords = [
      ...new HexaSortVariantFactory({ level: example.level })
        .createBoardShape()
        .allCoords(),
    ];
    const target = coords.pop();
    if (!target) throw new Error('The fixture needs a board');
    const palette: readonly HexaSortColor[] = ['cyan', 'amber', 'emerald'];
    return {
      ...example,
      target,
      offered: this.stack('violet', 1),
      level: {
        ...example.level,
        clearedStacks: 5,
        initialStacks: coords.map((coord) => ({
          q: coord.q,
          r: coord.r,
          tiles: [palette[(((coord.q - coord.r) % 3) + 3) % 3]],
        })),
      },
    };
  }
  public static centerHole(): SortExample {
    return { ...this.emptyCell(), level: this.officialLevels()[1] };
  }
  public static laterLevelAtTen(): SortExample {
    const level = this.officialLevels()[4];
    return {
      ...this.emptyCell(),
      offered: this.stack('rose', 3),
      level: {
        ...level,
        initialStacks: [{ q: 1, r: 0, tiles: this.stack('rose', 7).tiles }],
      },
    };
  }
  public static laterLevelAtTwelve(): SortExample {
    return { ...this.laterLevelAtTen(), offered: this.stack('rose', 5) };
  }
  public static officialSession(): SortExample {
    return { ...this.emptyCell(), level: this.firstLevel() };
  }
}
