import { useEffect, useMemo, useState } from 'react';

export interface BoardCellTransitionsOptions<TCell> {
  readonly cells: readonly TCell[];
  readonly getKey: (cell: TCell) => string;
  readonly isOccupied: (cell: TCell) => boolean;
  readonly getVisualSignature?: (cell: TCell) => string;
  readonly enterDurationMs?: number;
  readonly exitDurationMs?: number;
  readonly reduceMotion?: boolean;
}

export interface BoardCellTransitions<TCell> {
  readonly enteringCells: readonly TCell[];
  readonly enteringKeys: ReadonlySet<string>;
  readonly exitingCells: readonly TCell[];
  readonly enterEpoch: number;
  readonly exitEpoch: number;
}

const DEFAULT_ENTER_DURATION_MS = 160;
const DEFAULT_EXIT_DURATION_MS = 210;

function buildOccupiedMap<TCell>(
  cells: readonly TCell[],
  getKey: (cell: TCell) => string,
  isOccupied: (cell: TCell) => boolean,
  getVisualSignature?: (cell: TCell) => string,
): ReadonlyMap<string, { readonly cell: TCell; readonly sig: string }> {
  const map = new Map<string, { readonly cell: TCell; readonly sig: string }>();
  for (const cell of cells) {
    if (!isOccupied(cell)) continue;
    const key = getKey(cell);
    const sig = getVisualSignature ? getVisualSignature(cell) : key;
    map.set(key, { cell, sig });
  }
  return map;
}

function buildBoardSignature<TCell>(
  occupied: ReadonlyMap<string, { readonly cell: TCell; readonly sig: string }>,
): string {
  const parts: string[] = [];
  for (const [key, entry] of occupied.entries()) {
    parts.push(`${key}=${entry.sig}`);
  }
  return parts.join('|');
}

/**
 * Generic, variant-agnostic cell enter/exit transition tracker (DRY / OCP).
 *
 * Diffs the occupied cells between renders so placement, piece removal,
 * undo, redo, and board reset all produce coherent enter and exit overlays
 * without coupling the board renderer to any variant's move counter or rules.
 */
export function useBoardCellTransitions<TCell>({
  cells,
  getKey,
  isOccupied,
  getVisualSignature,
  enterDurationMs = DEFAULT_ENTER_DURATION_MS,
  exitDurationMs = DEFAULT_EXIT_DURATION_MS,
  reduceMotion = false,
}: BoardCellTransitionsOptions<TCell>): BoardCellTransitions<TCell> {
  const currentOccupied = useMemo(
    () => buildOccupiedMap(cells, getKey, isOccupied, getVisualSignature),
    [cells, getKey, isOccupied, getVisualSignature],
  );
  const currentSignature = useMemo(
    () => buildBoardSignature(currentOccupied),
    [currentOccupied],
  );

  const [trackedSignature, setTrackedSignature] = useState(currentSignature);
  const [prevOccupied, setPrevOccupied] = useState(currentOccupied);
  const [enteringCells, setEnteringCells] = useState<readonly TCell[]>([]);
  const [exitingCells, setExitingCells] = useState<readonly TCell[]>([]);
  const [enterEpoch, setEnterEpoch] = useState(0);
  const [exitEpoch, setExitEpoch] = useState(0);

  if (currentSignature !== trackedSignature) {
    const entering: TCell[] = [];
    const exiting: TCell[] = [];

    if (!reduceMotion) {
      for (const [key, nextEntry] of currentOccupied.entries()) {
        const prevEntry = prevOccupied.get(key);
        if (!prevEntry || prevEntry.sig !== nextEntry.sig) {
          entering.push(nextEntry.cell);
        }
      }
      for (const [key, prevEntry] of prevOccupied.entries()) {
        if (!currentOccupied.has(key)) {
          exiting.push(prevEntry.cell);
        }
      }
    }

    setTrackedSignature(currentSignature);
    setPrevOccupied(currentOccupied);

    if (entering.length > 0) {
      setEnteringCells(entering);
      setEnterEpoch((prev) => prev + 1);
    } else if (enteringCells.length > 0) {
      setEnteringCells([]);
    }

    if (exiting.length > 0) {
      setExitingCells(exiting);
      setExitEpoch((prev) => prev + 1);
    }
  }

  useEffect(() => {
    if (enteringCells.length === 0) return undefined;
    const timer = setTimeout(() => setEnteringCells([]), enterDurationMs + 20);
    return () => clearTimeout(timer);
  }, [enteringCells, enterDurationMs]);

  useEffect(() => {
    if (exitingCells.length === 0) return undefined;
    const timer = setTimeout(() => setExitingCells([]), exitDurationMs + 20);
    return () => clearTimeout(timer);
  }, [exitingCells, exitDurationMs]);

  const enteringKeys = useMemo(
    () => new Set(enteringCells.map(getKey)),
    [enteringCells, getKey],
  );

  return {
    enteringCells,
    enteringKeys,
    exitingCells,
    enterEpoch,
    exitEpoch,
  };
}
