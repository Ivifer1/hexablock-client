import { ModeNavigationRegistry } from '../../src/infrastructure/modeNavigationRegistry';

describe('ModeNavigationRegistry', () => {
  it('should_resolve_primary_id_and_aliases_when_mode_is_registered', () => {
    // Arrange
    const calls: string[] = [];
    const registry = new ModeNavigationRegistry().register(
      'merge',
      {
        screen: 'MERGE_GAME',
        openGame: (id) => calls.push(`open:${id}`),
        restart: (id) => calls.push(`restart:${id}`),
      },
      ['hexa-merge'],
    );

    // Act
    registry.resolve('merge')?.openGame?.('merge');
    registry.resolve('hexa-merge')?.restart('hexa-merge');

    // Assert
    expect(calls).toEqual(['open:merge', 'restart:hexa-merge']);
  });

  it('should_support_adding_a_fifth_variant_with_a_custom_screen_key_when_registered', () => {
    // Arrange
    const calls: string[] = [];
    const registry = new ModeNavigationRegistry().register('custom-5th', {
      screen: 'FILL_GAME',
      openLevel: (level) => calls.push(`level:${level}`),
      restart: () => calls.push('restart'),
      nextLevel: () => calls.push('next'),
    });

    // Act
    const handler = registry.resolve('custom-5th');
    handler?.openLevel?.(3);
    handler?.restart('custom-5th');
    handler?.nextLevel?.();

    // Assert
    expect(handler?.screen).toBe('FILL_GAME');
    expect(calls).toEqual(['level:3', 'restart', 'next']);
    expect(registry.resolve('unknown')).toBeNull();
  });
});
