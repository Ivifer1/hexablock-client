import type { ICoord } from '../../topology/icoord';
import type { LinesPiece } from './hexa-lines-types';

/**
 * IPieceCatalogFactory<TCoord> (GoF Factory Method / Abstract Factory)
 *
 * Encapsulates how a piece catalog is created (standard hex, hard mode,
 * triangular pieces, JSON-loaded pieces) without coupling variant rules or
 * factories to a single static list (OCP).
 */
export interface IPieceCatalogFactory<TCoord extends ICoord> {
  createCatalog(): readonly LinesPiece<TCoord>[];
}
