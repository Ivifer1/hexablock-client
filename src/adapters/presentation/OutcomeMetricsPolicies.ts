import type {
  DefeatMetricsEvaluation,
  IOutcomeMetricsPolicy,
  VictoryMetricsEvaluation,
} from '../../application/ports';
import type {
  DefeatViewDTO,
  OutcomeStatDTO,
  VictoryViewDTO,
} from '../../application/value-objects';

/**
 * Fallback pass-through strategy: preserves any precomputed metrics on the DTO
 * without imposing mode-specific rules.
 */
export class DefaultOutcomeMetricsPolicy implements IOutcomeMetricsPolicy {
  public evaluateVictory(view: VictoryViewDTO): VictoryMetricsEvaluation {
    return {
      secondaryStats: view.secondaryStats ?? [],
      newBestDelta: view.newBestDelta,
    };
  }

  public evaluateDefeat(view: DefeatViewDTO): DefeatMetricsEvaluation {
    return {
      secondaryStats: view.secondaryStats ?? [],
      remainingGoalsLabel: view.remainingGoalsLabel,
      tipMessage: view.tipMessage,
      showsGridSummary: view.showsGridSummary,
    };
  }
}

/**
 * Strategy for star-based puzzle levels: derives moves and elapsed-time stats
 * from `LEVEL_STARS` summaries when not explicitly overridden.
 */
export class LevelStarsMetricsPolicy implements IOutcomeMetricsPolicy {
  public evaluateVictory(view: VictoryViewDTO): VictoryMetricsEvaluation {
    if (view.secondaryStats && view.secondaryStats.length > 0) {
      return {
        secondaryStats: view.secondaryStats,
        newBestDelta: view.newBestDelta,
      };
    }

    const result = view.result as {
      readonly moves?: unknown;
      readonly elapsedSeconds?: unknown;
    };
    const derived: OutcomeStatDTO[] =
      typeof result.moves === 'number' && typeof result.elapsedSeconds === 'number'
        ? [
            {
              key: 'moves',
              icon: 'MOVES',
              label: { key: 'common.moves' },
              value: result.moves,
              format: 'NUMBER',
            },
            {
              key: 'time',
              icon: 'TIME',
              label: { key: 'common.time' },
              value: result.elapsedSeconds,
              format: 'DURATION_SECONDS',
            },
          ]
        : [];

    return {
      secondaryStats: derived,
      newBestDelta: view.newBestDelta,
    };
  }

  public evaluateDefeat(view: DefeatViewDTO): DefeatMetricsEvaluation {
    return {
      secondaryStats: view.secondaryStats ?? [],
      remainingGoalsLabel: view.remainingGoalsLabel,
      tipMessage: view.tipMessage,
      showsGridSummary: view.showsGridSummary,
    };
  }
}

/**
 * Strategy for endless score-chasing modes: computes distance-to-personal-best
 * feedback dynamically on defeat when the player falls short of their record.
 */
export class ScoreGapMetricsPolicy implements IOutcomeMetricsPolicy {
  public evaluateVictory(view: VictoryViewDTO): VictoryMetricsEvaluation {
    return {
      secondaryStats: view.secondaryStats ?? [],
      newBestDelta: view.newBestDelta,
    };
  }

  public evaluateDefeat(view: DefeatViewDTO): DefeatMetricsEvaluation {
    const computedGap =
      !view.isNewBest && view.bestScore !== null && view.bestScore > view.score
        ? view.bestScore - view.score
        : null;

    const tipMessage =
      view.tipMessage !== undefined
        ? view.tipMessage
        : computedGap !== null
          ? { key: 'defeat.close_to_best', parameters: { value: computedGap } }
          : null;

    return {
      secondaryStats: view.secondaryStats ?? [],
      remainingGoalsLabel: view.remainingGoalsLabel,
      tipMessage,
      showsGridSummary: view.showsGridSummary,
    };
  }
}

/**
 * Strategy for objective-based modes: computes remaining goals count,
 * enables the visual grid summary strip, and supplies tactical feedback.
 */
export class ObjectivesProgressMetricsPolicy implements IOutcomeMetricsPolicy {
  public constructor(
    private readonly remainingKey = 'defeat.sort_remaining',
    private readonly defaultTipKey: string | null = 'defeat.sort_tip',
  ) {}

  public evaluateVictory(view: VictoryViewDTO): VictoryMetricsEvaluation {
    return {
      secondaryStats: view.secondaryStats ?? [],
      newBestDelta: view.newBestDelta,
    };
  }

  public evaluateDefeat(view: DefeatViewDTO): DefeatMetricsEvaluation {
    const hasGoals = view.completedGoals !== null && view.totalGoals !== null;

    return {
      secondaryStats: view.secondaryStats ?? [],
      remainingGoalsLabel: this.resolveRemainingLabel(view),
      tipMessage: this.resolveTipMessage(view),
      showsGridSummary: view.showsGridSummary ?? hasGoals,
    };
  }

  private resolveRemainingLabel(view: DefeatViewDTO) {
    if (view.remainingGoalsLabel !== undefined) {
      return view.remainingGoalsLabel;
    }
    if (view.completedGoals === null || view.totalGoals === null) {
      return null;
    }
    const remaining = Math.max(0, view.totalGoals - view.completedGoals);
    return remaining > 0
      ? { key: this.remainingKey, parameters: { n: remaining } }
      : null;
  }

  private resolveTipMessage(view: DefeatViewDTO) {
    if (view.tipMessage !== undefined) {
      return view.tipMessage;
    }
    return this.defaultTipKey ? { key: this.defaultTipKey } : null;
  }
}
