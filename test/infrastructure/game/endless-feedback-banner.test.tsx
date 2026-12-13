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
  it('should_scale_combo_labels_and_retain_mega_styling_when_multiplier_grows', () => {
    // Arrange
    const accent = '#0891B2';

    // Act
    const tier1 = resolveEndlessComboTier(1, accent, LIGHT_THEME, LABELS);
    const tier2 = resolveEndlessComboTier(2, accent, LIGHT_THEME, LABELS);
    const tier3 = resolveEndlessComboTier(3, accent, LIGHT_THEME, LABELS);
    const tier4 = resolveEndlessComboTier(4, accent, LIGHT_THEME, LABELS);
    const tier5 = resolveEndlessComboTier(5, accent, LIGHT_THEME, LABELS);
    const tier6 = resolveEndlessComboTier(6, accent, LIGHT_THEME, LABELS);

    // Assert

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

  it('should_render_kinetic_combo_headline_and_points_when_x6_chain_triggers', async () => {
    // Arrange & Act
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

    // Assert

    expect(screen.getByTestId('merge-points-badge')).toBeTruthy();
    expect(screen.getByText('×6 MEGA')).toBeTruthy();
    expect(screen.getByText('+1120')).toBeTruthy();
  });

  it('should_prioritize_new_best_badge_over_combo_when_record_is_broken', async () => {
    // Arrange & Act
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

    // Assert

    expect(screen.getByTestId('new-best-badge')).toBeTruthy();
    expect(screen.getByText('★ ¡Nuevo récord!')).toBeTruthy();
  });

  it('should_prioritize_milestone_banner_and_render_header_medal_when_2048_is_reached', async () => {
    // Arrange & Act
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

    // Assert

    expect(screen.getByTestId('merge-milestone-banner')).toBeTruthy();
    expect(screen.getByText('¡Meta 2048 alcanzada!')).toBeTruthy();
    expect(screen.getByTestId('milestone-header-medal')).toBeTruthy();
  });
});
