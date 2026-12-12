import { FriendsLeaderboardTestAPI } from '../_support/friends-leaderboard-test-api';

describe('UC-009 Friends and Generic Leaderboard Use Cases', () => {
  it('should_load_friends_leaderboard_for_any_registered_mode_when_requested', async () => {
    // Given (Arrange)
    const api = new FriendsLeaderboardTestAPI();
    api.leaderboardGateway.seed('hexa-lines', 'friends', [
      { rank: 1, username: 'ivifer', score: 12450, achievedAt: '2026-12-10T10:00:00Z' },
      { rank: 2, username: 'sebas', score: 9820, achievedAt: '2026-12-10T11:00:00Z' },
    ]);

    // When (Act)
    const result = await api.loadLeaderboard.execute({
      gameId: 'lines',
      audience: 'friends',
    });

    // Then (Assert)
    expect(result.remoteGameId).toBe('hexa-lines');
    expect(result.audience).toBe('friends');
    expect(result.entries.map((entry) => entry.username)).toEqual(['ivifer', 'sebas']);
  });

  it('should_support_newly_registered_mode_without_changing_use_case_when_loading_leaderboard', async () => {
    // Given (Arrange)
    const api = new FriendsLeaderboardTestAPI([
      { id: 'blitz', remoteGameId: 'hexa-blitz' },
    ]);
    api.leaderboardGateway.seed('hexa-blitz', 'friends', [
      { rank: 1, username: 'sebas', score: 5000, achievedAt: '2026-12-10T12:00:00Z' },
    ]);

    // When (Act)
    const result = await api.loadLeaderboard.execute({
      gameId: 'blitz',
      audience: 'friends',
    });

    // Then (Assert)
    expect(result.remoteGameId).toBe('hexa-blitz');
    expect(result.entries).toHaveLength(1);
  });

  it('should_submit_score_using_remote_game_id_when_game_finishes', async () => {
    // Given (Arrange)
    const api = new FriendsLeaderboardTestAPI();

    // When (Act)
    await api.submitScore.execute({
      gameId: 'fit',
      score: 1850.9,
      levelId: 'hexa-fit-level-01',
    });

    // Then (Assert)
    expect(api.leaderboardGateway.submissions).toEqual([
      {
        remoteGameId: 'hexa-fit',
        score: 1850,
        levelId: 'hexa-fit-level-01',
      },
    ]);
  });

  it('should_skip_score_submission_when_score_is_zero_or_negative', async () => {
    // Given (Arrange)
    const api = new FriendsLeaderboardTestAPI();

    // When (Act)
    await api.submitScore.execute({ gameId: 'lines', score: 0 });
    await api.submitScore.execute({ gameId: 'lines', score: -10 });

    // Then (Assert)
    expect(api.leaderboardGateway.submissions).toHaveLength(0);
  });

  it('should_send_accept_decline_and_remove_friends_when_invoked', async () => {
    // Given (Arrange)
    const api = new FriendsLeaderboardTestAPI();
    const incomingAccept = api.friendsGateway.seedIncoming('ivifer');
    const incomingDecline = api.friendsGateway.seedIncoming('stranger');

    // When (Act)
    const sent = await api.manageFriends.sendInvitation('  mateo  ');
    await api.manageFriends.acceptInvitation(incomingAccept.friendshipId);
    await api.manageFriends.declineInvitation(incomingDecline.friendshipId);
    const overviewAfterAccept = await api.manageFriends.list();
    await api.manageFriends.removeFriend(incomingAccept.friendshipId);
    const overviewAfterRemove = await api.manageFriends.list();

    // Then (Assert)
    expect(sent.ok).toBe(true);
    expect(overviewAfterAccept.ok).toBe(true);
    if (overviewAfterAccept.ok) {
      expect(overviewAfterAccept.data.friends.map((f) => f.username)).toEqual(['ivifer']);
      expect(overviewAfterAccept.data.incomingRequests).toHaveLength(0);
      expect(overviewAfterAccept.data.outgoingRequests.map((f) => f.username)).toEqual(['mateo']);
    }
    expect(overviewAfterRemove.ok).toBe(true);
    if (overviewAfterRemove.ok) {
      expect(overviewAfterRemove.data.friends).toHaveLength(0);
    }
  });

  it('should_reject_blank_username_when_sending_friend_invitation', async () => {
    // Given (Arrange)
    const api = new FriendsLeaderboardTestAPI();

    // When (Act)
    const result = await api.manageFriends.sendInvitation('   ');

    // Then (Assert)
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('INVALID_USERNAME');
    }
  });
});
