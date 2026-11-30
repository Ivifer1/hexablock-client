import type {
  IGameModeCatalog,
  IOutcomeMetricsPolicyRegistry,
} from '../../application/ports';
import type { IDefeatOutputPort } from '../../application/ports/output';
import type { DefeatViewDTO } from '../../application/value-objects';
import { OutcomeMetricsPolicyRegistry } from './OutcomeMetricsPolicyRegistry';

export interface IDefeatPresenter {
  present(view: DefeatViewDTO): void;
}

export class DefeatPresenter implements IDefeatPresenter {
  public constructor(
    private readonly output: IDefeatOutputPort,
    private readonly catalog: IGameModeCatalog,
    private readonly metricsPolicies: IOutcomeMetricsPolicyRegistry = new OutcomeMetricsPolicyRegistry(),
  ) {}

  public present(view: DefeatViewDTO): void {
    const descriptor = this.catalog.findById(view.gameId);
    const metrics = this.metricsPolicies.resolve(view.gameId).evaluateDefeat(view);

    this.output.presentDefeat({
      ...view,
      modeName: view.modeName ?? (descriptor ? { key: descriptor.nameKey } : undefined),
      scoreUnit: view.scoreUnit ?? { key: 'common.pts' },
      accentColor: view.accentColor ?? descriptor?.accentColor,
      secondaryStats: metrics.secondaryStats,
      remainingGoalsLabel: metrics.remainingGoalsLabel,
      tipMessage: metrics.tipMessage,
      showsGridSummary: metrics.showsGridSummary,
      tone: view.tone ?? 'DEFEAT',
    });
  }
}
