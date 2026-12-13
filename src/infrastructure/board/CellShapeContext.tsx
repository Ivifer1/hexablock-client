import { createContext, useContext, type ReactNode } from 'react';
import { HexCellShapeStrategy } from './HexCellShapeStrategy';
import type { ICellGeometryShapeStrategy } from './ICellGeometryShapeStrategy';

const DEFAULT_CELL_SHAPE_STRATEGY: ICellGeometryShapeStrategy = new HexCellShapeStrategy();

const CellShapeContext = createContext<ICellGeometryShapeStrategy>(
  DEFAULT_CELL_SHAPE_STRATEGY,
);

export interface CellShapeProviderProps {
  readonly strategy: ICellGeometryShapeStrategy;
  readonly children: ReactNode;
}

/**
 * CellShapeProvider (Infrastructure Layer)
 *
 * Distributes the single active `ICellGeometryShapeStrategy` configured in
 * `CompositionRoot` to all board views, tile primitives, overlays, and minimaps.
 */
export function CellShapeProvider({ strategy, children }: CellShapeProviderProps) {
  return <CellShapeContext.Provider value={strategy}>{children}</CellShapeContext.Provider>;
}

export function useCellShape(): ICellGeometryShapeStrategy {
  return useContext(CellShapeContext);
}
