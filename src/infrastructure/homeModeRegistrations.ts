import type { GameModeDescriptor } from '../application/modes';
import type { IOutcomeMetricsPolicy } from '../application/ports';
import {
  HEXA_FIT_PREVIEW_SVG,
  HEXA_LINES_PREVIEW_SVG,
  HEXA_MERGE_PREVIEW_SVG,
  HEXA_RELIC_PREVIEW_SVG,
  HEXA_SORT_PREVIEW_SVG,
  SvgHomePreview,
  type IHomePreview,
} from './home-previews';
import {
  FitIcon,
  LinesIcon,
  MergeIcon,
  RelicIcon,
  SortIcon,
  type ModeIconComponent,
} from './mode-icons';

export interface GameModeRegistration {
  readonly descriptor: GameModeDescriptor;
  readonly icon: ModeIconComponent;
  readonly preview: IHomePreview;
  readonly metricsPolicyKey?: string;
  readonly metricsPolicy?: IOutcomeMetricsPolicy;
}

/**
 * Unified variant registrations: each variant defines its descriptor, icon, preview,
 * and metrics policy in one place (OCP).
 * Registered in launch order; the first entry becomes the initial default selection (BR-005-14).
 */
export const DEFAULT_HOME_MODE_REGISTRATIONS: readonly GameModeRegistration[] = [
  {
    descriptor: {
      id: 'lines',
      remoteGameId: 'hexa-lines',
      nameKey: 'game.lines.name',
      shortNameKey: 'game.lines.short_name',
      descriptionKey: 'game.lines.desc',
      entryKind: 'DIRECT',
      progressDescriptor: 'best',
      previewKey: 'lines',
      iconKey: 'lines',
      accentColor: 'cyan',
      hudComponents: ['score'],
      controls: ['pause'],
    },
    icon: LinesIcon,
    preview: new SvgHomePreview(HEXA_LINES_PREVIEW_SVG),
    metricsPolicyKey: 'score_gap',
  },
  {
    descriptor: {
      id: 'merge',
      remoteGameId: 'hexa-merge',
      nameKey: 'game.merge.name',
      shortNameKey: 'game.merge.short_name',
      descriptionKey: 'game.merge.desc',
      entryKind: 'DIRECT',
      progressDescriptor: 'best',
      previewKey: 'merge',
      iconKey: 'merge',
      accentColor: 'emerald',
      hudComponents: ['score'],
      controls: ['pause'],
    },
    icon: MergeIcon,
    preview: new SvgHomePreview(HEXA_MERGE_PREVIEW_SVG),
    metricsPolicyKey: 'score_gap',
  },
  {
    descriptor: {
      id: 'sort',
      remoteGameId: 'hexa-sort',
      nameKey: 'game.sort.name',
      shortNameKey: 'game.sort.short_name',
      descriptionKey: 'game.sort.desc',
      entryKind: 'LEVELS',
      progressDescriptor: 'levels',
      totalLevels: 10,
      previewKey: 'sort',
      iconKey: 'sort',
      accentColor: 'violet',
      hudComponents: ['score'],
      controls: ['pause'],
    },
    icon: SortIcon,
    preview: new SvgHomePreview(HEXA_SORT_PREVIEW_SVG),
    metricsPolicyKey: 'objectives',
  },
  {
    descriptor: {
      id: 'fit',
      remoteGameId: 'hexa-fit',
      nameKey: 'game.fit.name',
      shortNameKey: 'game.fit.short_name',
      descriptionKey: 'game.fit.desc',
      entryKind: 'LEVELS',
      progressDescriptor: 'levels',
      totalLevels: 15,
      showsStars: true,
      previewKey: 'fit',
      iconKey: 'fit',
      accentColor: 'amber',
      hudComponents: ['score'],
      controls: ['pause'],
    },
    icon: FitIcon,
    preview: new SvgHomePreview(HEXA_FIT_PREVIEW_SVG),
    metricsPolicyKey: 'level_stars',
  },
  {
    descriptor: {
      id: 'relic',
      remoteGameId: 'hexa-relic',
      nameKey: 'game.relic.name',
      shortNameKey: 'game.relic.short_name',
      descriptionKey: 'game.relic.desc',
      entryKind: 'ROGUELIKE',
      progressDescriptor: 'best',
      previewKey: 'relic',
      iconKey: 'relic',
      accentColor: 'rose',
      hudComponents: ['score'],
      controls: ['pause'],
    },
    icon: RelicIcon,
    preview: new SvgHomePreview(HEXA_RELIC_PREVIEW_SVG),
    metricsPolicyKey: 'score_gap',
  },
];
