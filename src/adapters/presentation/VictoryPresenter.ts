import type {
  IGameModeCatalog,
  IOutcomeMetricsPolicyRegistry,
} from '../../application/ports';
import type { IVictoryOutputPort } from '../../application/ports/output';
import type { VictoryViewDTO } from '../../application/value-objects';
import { OutcomeMetricsPolicyRegistry } from './OutcomeMetricsPolicyRegistry';

export interface IVictoryPresenter {
  present(view: VictoryViewDTO): void;
}

export class VictoryPresenter implements IVictoryPresenter {
  public constructor(
    private readonly output: IVictoryOutputPort,
    private readonly catalog: IGameModeCatalog,
    private readonly metricsPolicies: IOutcomeMetricsPolicyRegistry = new OutcomeMetricsPolicyRegistry(),
  ) {}

  public present(view: VictoryViewDTO): void {
    const descriptor = this.catalog.findById(view.gameId);
    const filteredActions = view.availableActions.filter((action) => {
      if (action === 'NEXT_LEVEL' && !view.hasNextLevel) return false;
      if (action === 'KEEP_PLAYING' && !view.canKeepPlaying) return false;
      return true;
    });
    const showsAllDoneNotice =
      view.showsAllDoneNotice ??
      (!view.hasNextLevel && filteredActions.includes('REPLAY_LEVEL'));

    const metrics = this.metricsPolicies.resolve(view.gameId).evaluateVictory(view);

    this.output.presentVictory({
      ...view,
      modeName: view.modeName ?? (descriptor ? { key: descriptor.nameKey } : undefined),
      scoreUnit: view.scoreUnit ?? { key: 'common.pts' },
      accentColor: view.accentColor ?? descriptor?.accentColor,
      secondaryStats: metrics.secondaryStats,
      newBestDelta: metrics.newBestDelta,
      showsAllDoneNotice,
      availableActions: filteredActions,
    });
  }
}
