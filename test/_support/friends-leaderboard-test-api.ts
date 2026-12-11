import { GameModeRegistry } from '../../src/adapters/GameModeRegistry';
import type {
  FriendActionResult,
  FriendSummaryDTO,
  FriendsOverviewDTO,
  LeaderboardEntryDTO,
} from '../../src/application/dtos';
import type { GameModeDescriptor } from '../../src/application/modes/game-mode-descriptor';
import type {
  IFriendsGateway,
  ILeaderboardGateway,
  RemoteLeaderboardQuery,
  RemoteScoreSubmission,
} from '../../src/application/ports';
import { LoadLeaderboardUseCase } from '../../src/application/use-cases/load-leaderboard.use-case';
import { ManageFriendsUseCase } from '../../src/application/use-cases/manage-friends.use-case';
import { SubmitGameScoreUseCase } from '../../src/application/use-cases/submit-game-score.use-case';

class InMemoryLeaderboardGateway implements ILeaderboardGateway {
  readonly queries: RemoteLeaderboardQuery[] = [];
  readonly submissions: RemoteScoreSubmission[] = [];
  private readonly entriesByKey = new Map<string, readonly LeaderboardEntryDTO[]>();

  seed(
    remoteGameId: string,
    audience: 'friends' | 'global',
    entries: readonly LeaderboardEntryDTO[],
  ): void {
    this.entriesByKey.set(`${remoteGameId}:${audience}`, entries);
  }

  async fetchLeaderboard(
    query: RemoteLeaderboardQuery,
  ): Promise<readonly LeaderboardEntryDTO[]> {
    this.queries.push(query);
    return this.entriesByKey.get(`${query.remoteGameId}:${query.audience}`) ?? [];
  }

  async submitScore(submission: RemoteScoreSubmission): Promise<void> {
    this.submissions.push(submission);
  }
}

class InMemoryFriendsGateway implements IFriendsGateway {
  private counter = 0;
  private friends: FriendSummaryDTO[] = [];
  private incoming: FriendSummaryDTO[] = [];
  private outgoing: FriendSummaryDTO[] = [];

  seedIncoming(username: string): FriendSummaryDTO {
    this.counter += 1;
    const item: FriendSummaryDTO = {
      friendshipId: `f-${this.counter}`,
      username,
      status: 'pending',
      createdAt: '2026-12-10T12:00:00.000Z',
      acceptedAt: null,
    };
    this.incoming.push(item);
    return item;
  }

  async listFriends(): Promise<FriendActionResult<FriendsOverviewDTO>> {
    return {
      ok: true,
      data: {
        friends: [...this.friends],
        incomingRequests: [...this.incoming],
        outgoingRequests: [...this.outgoing],
      },
    };
  }

  async sendInvitation(
    username: string,
  ): Promise<FriendActionResult<FriendSummaryDTO>> {
    this.counter += 1;
    const created: FriendSummaryDTO = {
      friendshipId: `f-${this.counter}`,
      username,
      status: 'pending',
      createdAt: '2026-12-10T12:00:00.000Z',
      acceptedAt: null,
    };
    this.outgoing.push(created);
    return { ok: true, data: created };
  }

  async acceptInvitation(friendshipId: string): Promise<FriendActionResult<void>> {
    const found = this.incoming.find((r) => r.friendshipId === friendshipId);
    if (!found) {
      return { ok: false, code: 'NOT_FOUND', message: 'Not found' };
    }
    this.incoming = this.incoming.filter((r) => r.friendshipId !== friendshipId);
    this.friends.push({
      ...found,
      status: 'accepted',
      acceptedAt: '2026-12-10T12:05:00.000Z',
    });
    return { ok: true, data: undefined };
  }

  async declineInvitation(friendshipId: string): Promise<FriendActionResult<void>> {
    this.incoming = this.incoming.filter((r) => r.friendshipId !== friendshipId);
    return { ok: true, data: undefined };
  }

  async removeFriend(friendshipId: string): Promise<FriendActionResult<void>> {
    this.friends = this.friends.filter((r) => r.friendshipId !== friendshipId);
    this.outgoing = this.outgoing.filter((r) => r.friendshipId !== friendshipId);
    return { ok: true, data: undefined };
  }
}

function buildModeDescriptor(id: string, remoteGameId: string): GameModeDescriptor {
  return {
    id,
    remoteGameId,
    nameKey: `mode.${id}.name`,
    shortNameKey: `mode.${id}.short`,
    descriptionKey: `mode.${id}.desc`,
    entryKind: 'DIRECT',
    progressDescriptor: 'best',
    showsStars: false,
    previewKey: id,
    iconKey: id,
    accentColor: 'cyan',
    hudComponents: [],
    controls: [],
  };
}

export class FriendsLeaderboardTestAPI {
  readonly leaderboardGateway = new InMemoryLeaderboardGateway();
  readonly friendsGateway = new InMemoryFriendsGateway();
  readonly modeRegistry: GameModeRegistry;
  readonly loadLeaderboard: LoadLeaderboardUseCase;
  readonly submitScore: SubmitGameScoreUseCase;
  readonly manageFriends: ManageFriendsUseCase;

  constructor(extraModes: readonly { id: string; remoteGameId: string }[] = []) {
    const descriptors = [
      buildModeDescriptor('lines', 'hexa-lines'),
      buildModeDescriptor('fit', 'hexa-fit'),
      buildModeDescriptor('merge', 'hexa-merge'),
      ...extraModes.map((m) => buildModeDescriptor(m.id, m.remoteGameId)),
    ];
    this.modeRegistry = new GameModeRegistry(descriptors);
    this.loadLeaderboard = new LoadLeaderboardUseCase(
      this.modeRegistry,
      this.leaderboardGateway,
    );
    this.submitScore = new SubmitGameScoreUseCase(
      this.modeRegistry,
      this.leaderboardGateway,
    );
    this.manageFriends = new ManageFriendsUseCase(this.friendsGateway);
  }
}
