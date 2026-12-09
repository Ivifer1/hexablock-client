import { render } from '@testing-library/react-native';
import {
  EndlessFeedbackBanner,
  MilestoneMedalBadge,
  resolveEndlessComboTier,
} from '../../../src/infrastructure/game/EndlessFeedbackBanner';
import { LIGHT_THEME } from '../../../src/infrastructure/theme';

const LABELS = {
  singleLabel: 'FUSIÓN',
  comboLabel: 'COMBO',
  superComboLabel: 'SUPER',
  megaComboLabel: 'MEGA',
  newBestLabel: '¡Nuevo récord!',
  milestoneTitle: '¡Meta 2048 alcanzada!',
  milestoneSubtitle: 'Sigue jugando en modo infinito',
};

describe('EndlessFeedbackBanner', () => {
  it('scales combo labels cleanly from x1 up through x5 and x6+ while keeping tier-4 MEGA styling', () => {
    const tier1 = resolveEndlessComboTier(1, '#0891B2', LIGHT_THEME, LABELS);
    const tier2 = resolveEndlessComboTier(2, '#0891B2', LIGHT_THEME, LABELS);
    const tier3 = resolveEndlessComboTier(3, '#0891B2', LIGHT_THEME, LABELS);
    const tier4 = resolveEndlessComboTier(4, '#0891B2', LIGHT_THEME, LABELS);
    const tier5 = resolveEndlessComboTier(5, '#0891B2', LIGHT_THEME, LABELS);
    const tier6 = resolveEndlessComboTier(6, '#0891B2', LIGHT_THEME, LABELS);

    expect(tier1.headline).toBe('FUSIÓN');
    expect(tier2.headline).toBe('×2 COMBO');
    expect(tier3.headline).toBe('×3 SUPER');
    expect(tier3.showHexRing).toBe(true);
    expect(tier4.headline).toBe('×4 MEGA');
    expect(tier5.headline).toBe('×5 MEGA');
    expect(tier6.headline).toBe('×6 MEGA');
    expect(tier5.color).toBe(tier4.color);
    expect(tier6.color).toBe(tier4.color);
  });

  it('renders the kinetic combo headline and points for x6 chains', async () => {
    const screen = await render(
      <EndlessFeedbackBanner
        triggerKey={8}
        comboMultiplier={6}
        pointsEarned={1120}
        accentColor="#D97706"
        theme={LIGHT_THEME}
        labels={LABELS}
        comboTestID="merge-points-badge"
      />,
    );

    expect(screen.getByTestId('merge-points-badge')).toBeTruthy();
    expect(screen.getByText('×6 MEGA')).toBeTruthy();
    expect(screen.getByText('+1120')).toBeTruthy();
  });

  it('prioritizes the New Best badge over regular combos on the record-breaking turn', async () => {
    const screen = await render(
      <EndlessFeedbackBanner
        triggerKey={5}
        comboMultiplier={2}
        pointsEarned={120}
        accentColor="#D97706"
        theme={LIGHT_THEME}
        labels={LABELS}
        showNewBestBadge
        newBestTriggerKey={1}
      />,
    );

    expect(screen.getByTestId('new-best-badge')).toBeTruthy();
    expect(screen.getByText('★ ¡Nuevo récord!')).toBeTruthy();
  });

  it('prioritizes the 2048 milestone banner and renders the persistent header medal', async () => {
    const screen = await render(
      <>
        <MilestoneMedalBadge value={2048} theme={LIGHT_THEME} />
        <EndlessFeedbackBanner
          triggerKey={12}
          comboMultiplier={3}
          pointsEarned={2048}
          accentColor="#D97706"
          theme={LIGHT_THEME}
          labels={LABELS}
          showNewBestBadge
          newBestTriggerKey={1}
          milestoneValue={2048}
          milestoneTestID="merge-milestone-banner"
        />
      </>,
    );

    expect(screen.getByTestId('merge-milestone-banner')).toBeTruthy();
    expect(screen.getByText('¡Meta 2048 alcanzada!')).toBeTruthy();
    expect(screen.getByTestId('milestone-header-medal')).toBeTruthy();
  });
});
