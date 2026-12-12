import type { OnlineMove, Replay } from '../../../application/dtos/online/match';
import type { IKeyValueStoragePort } from '../../../application/ports/IKeyValueStoragePort';
import type { IOnlineCheckpoint } from '../../../application/ports/online/match';

function key(user: string, id?: string) {
  return 'online.sort.v1:' + encodeURIComponent(user) + ':' + (id ? encodeURIComponent(id) : '');
}

function valid(move: OnlineMove): boolean {
  return move === 'undo' || (Number.isSafeInteger(move.q) && Number.isSafeInteger(move.r));
}

export class OnlineReplayStore implements IOnlineCheckpoint {
  constructor(private readonly storage: IKeyValueStoragePort) {}

  async last(user: string) {
    return (await this.storage.getItem(key(user))) ?? undefined;
  }

  remember(user: string, id: string) {
    return this.storage.setItem(key(user), id);
  }

  async read(user: string, id: string) {
    const value = await this.storage.getItem(key(user, id));
    if (value === null) return null;
    const replay: Replay = JSON.parse(value);
    if (!Array.isArray(replay.moves) || !replay.moves.every(valid)) throw new Error('Invalid replay');
    return replay;
  }

  async write(user: string, id: string, replay: Replay) {
    const record = key(user, id);
    const value = JSON.stringify(replay);
    await this.storage.setItem(record, value);
    // The shared device adapter tolerates quota errors. An online turn must remain recoverable.
    if (await this.storage.getItem(record) !== value) throw new Error('Replay not persisted');
  }

  forget(user: string, id: string) {
    return this.storage.removeItem(key(user, id));
  }
}
