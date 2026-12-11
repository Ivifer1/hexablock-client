import type {
  FriendActionResult,
  FriendSummaryDTO,
  FriendsOverviewDTO,
} from '../dtos';
import type { IFriendsGateway } from '../ports/IFriendsGateway';

/**
 * Orchestrates friend listing, invitations, responses, and removals while
 * enforcing basic input guards before reaching the remote gateway.
 */
export class ManageFriendsUseCase {
  public constructor(private readonly gateway: IFriendsGateway) {}

  public list(): Promise<FriendActionResult<FriendsOverviewDTO>> {
    return this.gateway.listFriends();
  }

  public async sendInvitation(
    rawUsername: string,
  ): Promise<FriendActionResult<FriendSummaryDTO>> {
    const trimmed = rawUsername.trim();
    if (trimmed.length === 0) {
      return {
        ok: false,
        code: 'INVALID_USERNAME',
        message: 'Username is required',
      };
    }
    return this.gateway.sendInvitation(trimmed);
  }

  public acceptInvitation(friendshipId: string): Promise<FriendActionResult<void>> {
    return this.gateway.acceptInvitation(friendshipId);
  }

  public declineInvitation(friendshipId: string): Promise<FriendActionResult<void>> {
    return this.gateway.declineInvitation(friendshipId);
  }

  public removeFriend(friendshipId: string): Promise<FriendActionResult<void>> {
    return this.gateway.removeFriend(friendshipId);
  }
}
