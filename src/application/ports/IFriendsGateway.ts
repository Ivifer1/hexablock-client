import type {
  FriendActionResult,
  FriendSummaryDTO,
  FriendsOverviewDTO,
} from '../dtos';

/**
 * Output port for managing friend invitations and accepted friendships.
 */
export interface IFriendsGateway {
  listFriends(): Promise<FriendActionResult<FriendsOverviewDTO>>;
  sendInvitation(username: string): Promise<FriendActionResult<FriendSummaryDTO>>;
  acceptInvitation(friendshipId: string): Promise<FriendActionResult<void>>;
  declineInvitation(friendshipId: string): Promise<FriendActionResult<void>>;
  removeFriend(friendshipId: string): Promise<FriendActionResult<void>>;
}
