import type {
  FriendActionErrorCode,
  FriendActionResult,
  FriendSummaryDTO,
  FriendsOverviewDTO,
} from '../../application/dtos';
import type { IFriendsGateway } from '../../application/ports';
import type { HttpClient, HttpResponse } from './http-client';

interface RemoteErrorBody {
  readonly message?: string;
}

function mapHttpError(status: number, body: RemoteErrorBody | null): {
  readonly code: FriendActionErrorCode;
  readonly message: string;
} {
  const message = body?.message ?? 'Request failed';
  if (status === 401) {
    return { code: 'UNAUTHENTICATED', message };
  }
  if (status === 403) {
    return { code: 'FORBIDDEN', message };
  }
  if (status === 404) {
    return {
      code: message.toLowerCase().includes('user') ? 'USER_NOT_FOUND' : 'NOT_FOUND',
      message,
    };
  }
  if (status === 409) {
    return { code: 'ALREADY_EXISTS', message };
  }
  if (status === 400) {
    return {
      code: message.toLowerCase().includes('yourself') ? 'SELF_INVITE' : 'INVALID_USERNAME',
      message,
    };
  }
  return { code: 'NETWORK_ERROR', message };
}

function failFromResponse<T>(response: HttpResponse<unknown>): FriendActionResult<T> {
  const mapped = mapHttpError(response.status, response.data as RemoteErrorBody | null);
  return { ok: false, code: mapped.code, message: mapped.message };
}

export class HttpFriendsGateway implements IFriendsGateway {
  public constructor(private readonly http: HttpClient) {}

  public async listFriends(): Promise<FriendActionResult<FriendsOverviewDTO>> {
    try {
      const response = await this.http.get<FriendsOverviewDTO>('/api/v1/friends');
      if (!response.ok || !response.data) {
        return failFromResponse(response);
      }
      return { ok: true, data: response.data };
    } catch {
      return { ok: false, code: 'NETWORK_ERROR', message: 'Network error' };
    }
  }

  public async sendInvitation(
    username: string,
  ): Promise<FriendActionResult<FriendSummaryDTO>> {
    try {
      const response = await this.http.post<FriendSummaryDTO>(
        '/api/v1/friends/invitations',
        { username },
      );
      if (!response.ok || !response.data) {
        return failFromResponse(response);
      }
      return { ok: true, data: response.data };
    } catch {
      return { ok: false, code: 'NETWORK_ERROR', message: 'Network error' };
    }
  }

  public async acceptInvitation(
    friendshipId: string,
  ): Promise<FriendActionResult<void>> {
    try {
      const response = await this.http.post<unknown>(
        `/api/v1/friends/invitations/${encodeURIComponent(friendshipId)}/accept`,
        {},
      );
      if (!response.ok) {
        return failFromResponse(response);
      }
      return { ok: true, data: undefined };
    } catch {
      return { ok: false, code: 'NETWORK_ERROR', message: 'Network error' };
    }
  }

  public async declineInvitation(
    friendshipId: string,
  ): Promise<FriendActionResult<void>> {
    try {
      const response = await this.http.post<unknown>(
        `/api/v1/friends/invitations/${encodeURIComponent(friendshipId)}/decline`,
        {},
      );
      if (!response.ok) {
        return failFromResponse(response);
      }
      return { ok: true, data: undefined };
    } catch {
      return { ok: false, code: 'NETWORK_ERROR', message: 'Network error' };
    }
  }

  public async removeFriend(friendshipId: string): Promise<FriendActionResult<void>> {
    try {
      const response = await this.http.delete<unknown>(
        `/api/v1/friends/${encodeURIComponent(friendshipId)}`,
      );
      if (!response.ok) {
        return failFromResponse(response);
      }
      return { ok: true, data: undefined };
    } catch {
      return { ok: false, code: 'NETWORK_ERROR', message: 'Network error' };
    }
  }
}
