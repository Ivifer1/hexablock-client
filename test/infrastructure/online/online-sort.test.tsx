import { StaticTextCatalog } from '../../../src/adapters/i18n';
import { APP_TEXT_CATALOG } from '../../../src/infrastructure/i18n/settingsTranslations';
import { fireEvent, render } from '@testing-library/react-native';
import { OnlineSortPanel } from '../../../src/infrastructure/online/OnlineSortPanel';
import { LIGHT_THEME } from '../../../src/infrastructure/theme';
import { MatchTestAPI } from '../../support/online/MatchTestAPI';

describe('Online Sort entry', () => {
  it('should_show_an_accepted_friend_and_open_the_match_when_invited', async () => {
    // Given
    const api = new MatchTestAPI();
    const screen = await render(
      <OnlineSortPanel
        textCatalog={new StaticTextCatalog(APP_TEXT_CATALOG)}
        create={() => api.controller}
        friends={[{ friendshipId: 'friendship', username: 'Luis', status: 'accepted', createdAt: '', acceptedAt: '' }]}
        theme={LIGHT_THEME}
        isDark={false}
        locale="es"
      />,
    );

    // When
    await fireEvent.press(screen.getByText('Hexa Sort en línea'));
    await fireEvent.press(await screen.findByText('Retar a Luis'));

    // Then
    api.thenInvitationSent();
    expect(await screen.findByText('03:00')).toBeTruthy();
    expect(screen.queryByText('Pausa')).toBeNull();
  });
});
