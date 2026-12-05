import {
  HEXA_SORT_LEVELS,
  type HexaSortBoardCellCoord,
  type HexaSortColor,
  type HexaSortLevelConfig,
} from '../../domain/variants/hexa-sort';

const FULL_RADIUS_2_CELL_COUNT = 19;

export interface RemoteLevelPayload {
  readonly id?: unknown;
  readonly gameId?: unknown;
  readonly order?: unknown;
  readonly board?: {
    readonly topology?: unknown;
    readonly cells?: unknown;
  };
  readonly sort?: {
    readonly goal?: {
      readonly clearedStacks?: unknown;
    };
    readonly clearThreshold?: unknown;
    readonly colors?: unknown;
    readonly stackHeight?: {
      readonly min?: unknown;
      readonly max?: unknown;
    };
    readonly seed?: unknown;
  };
}

const VALID_SORT_COLORS: readonly HexaSortColor[] = [
  'rose',
  'emerald',
  'blue',
  'amber',
  'violet',
  'cyan',
];

const SEMANTIC_TONE_TO_COLOR: Readonly<Record<string, HexaSortColor>> = {
  'tone-1': 'rose',
  'tone-2': 'emerald',
  'tone-3': 'blue',
  'tone-4': 'amber',
  'tone-5': 'violet',
  'tone-6': 'cyan',
};

function mapColorToken(raw: string, index: number): HexaSortColor {
  const normalized = raw.trim().toLowerCase();
  if ((VALID_SORT_COLORS as readonly string[]).includes(normalized)) {
    return normalized as HexaSortColor;
  }
  const semantic = SEMANTIC_TONE_TO_COLOR[normalized];
  if (semantic) {
    return semantic;
  }
  return VALID_SORT_COLORS[index % VALID_SORT_COLORS.length];
}

function parseSingleBoardCell(item: unknown): HexaSortBoardCellCoord | null {
  if (!Array.isArray(item) || item.length < 2) {
    return null;
  }
  const [q, r] = item as readonly unknown[];
  if (typeof q !== 'number' || typeof r !== 'number') {
    return null;
  }
  if (!Number.isInteger(q) || !Number.isInteger(r)) {
    return null;
  }
  return Object.freeze({ q, r });
}

function parseBoardCells(rawCells: unknown): readonly HexaSortBoardCellCoord[] | undefined {
  if (!Array.isArray(rawCells) || rawCells.length === 0) {
    return undefined;
  }
  const coords: HexaSortBoardCellCoord[] = [];
  for (const item of rawCells) {
    const parsed = parseSingleBoardCell(item);
    if (parsed) {
      coords.push(parsed);
    }
  }
  return coords.length > 0 ? Object.freeze(coords) : undefined;
}

function parsePositiveInt(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 ? value : null;
}

function parseSortColors(rawColors: unknown): readonly HexaSortColor[] | null {
  if (!Array.isArray(rawColors) || rawColors.length < 2) {
    return null;
  }
  const mapped: HexaSortColor[] = [];
  for (let i = 0; i < rawColors.length; i += 1) {
    const token = rawColors[i];
    if (typeof token !== 'string') {
      return null;
    }
    const color = mapColorToken(token, i);
    if (!mapped.includes(color)) {
      mapped.push(color);
    }
  }
  return mapped.length >= 2 ? Object.freeze(mapped) : null;
}

function resolveSeed(rawSeed: unknown, order: number): number {
  return typeof rawSeed === 'number' && Number.isInteger(rawSeed) ? rawSeed : 1000 + order;
}

function parseStackHeightBounds(
  stackHeight: { readonly min?: unknown; readonly max?: unknown } | undefined,
): { readonly minHeight: number; readonly maxHeight: number } | null {
  const minHeight = parsePositiveInt(stackHeight?.min);
  const maxHeight = parsePositiveInt(stackHeight?.max);
  if (minHeight === null || maxHeight === null || maxHeight < minHeight) {
    return null;
  }
  return { minHeight, maxHeight };
}

function resolveBoardOverrides(
  localPreset: HexaSortLevelConfig | undefined,
  boardCells: readonly HexaSortBoardCellCoord[] | undefined,
): Partial<Pick<HexaSortLevelConfig, 'shapeModifiers' | 'initialStacks'>> {
  if (!localPreset) {
    return {};
  }
  const cellCount = boardCells?.length ?? FULL_RADIUS_2_CELL_COUNT;
  const overrides: {
    shapeModifiers?: HexaSortLevelConfig['shapeModifiers'];
    initialStacks?: HexaSortLevelConfig['initialStacks'];
  } = {};
  if (cellCount >= FULL_RADIUS_2_CELL_COUNT && localPreset.shapeModifiers?.length) {
    overrides.shapeModifiers = localPreset.shapeModifiers;
  }
  if (cellCount >= 14 && localPreset.initialStacks?.length) {
    overrides.initialStacks = localPreset.initialStacks;
  }
  return overrides;
}

function resolveLocalDifficultyOverrides(
  order: number,
  remoteClearThreshold: unknown,
  boardCells: readonly HexaSortBoardCellCoord[] | undefined,
): Partial<Pick<HexaSortLevelConfig, 'clearThreshold' | 'shapeModifiers' | 'initialStacks'>> {
  const localPreset = HEXA_SORT_LEVELS.find((level) => level.levelNumber === order);
  const clearThreshold = parsePositiveInt(remoteClearThreshold) ?? localPreset?.clearThreshold;
  const boardOverrides = resolveBoardOverrides(localPreset, boardCells);
  return clearThreshold === undefined ? boardOverrides : { clearThreshold, ...boardOverrides };
}

/**
 * Pure mapper converting a backend Level JSON (level-format.md Hexa Sort section)
 * into the client domain HexaSortLevelConfig.
 */
export function mapRemoteSortLevel(raw: RemoteLevelPayload): HexaSortLevelConfig | null {
  const order = parsePositiveInt(raw.order);
  const sort = raw.sort;
  if (order === null || !sort) {
    return null;
  }

  const clearedStacks = parsePositiveInt(sort.goal?.clearedStacks);
  const bounds = parseStackHeightBounds(sort.stackHeight);
  const colors = parseSortColors(sort.colors);
  if (clearedStacks === null || !bounds || !colors) {
    return null;
  }

  const boardCells = parseBoardCells(raw.board?.cells);
  const overrides = resolveLocalDifficultyOverrides(order, sort.clearThreshold, boardCells);

  return Object.freeze({
    levelNumber: order,
    clearedStacks,
    colors,
    minHeight: bounds.minHeight,
    maxHeight: bounds.maxHeight,
    maxSegmentsPerStack: Math.min(3, Math.max(2, Math.floor(bounds.maxHeight / 2))),
    seed: resolveSeed(sort.seed, order),
    ...(boardCells ? { boardCells } : {}),
    ...overrides,
  });
}
