import type { ProfileAnswers } from '../schemas/answers.schema';
import type { Profile } from '../schemas/profile.schema';

export type SaveState =
  /** Everything is saved. */
  | 'saved'
  | 'saving'
  /** Too many requests. It goes on by itself after the time the backend asked for. */
  | 'waiting'
  /** Kept on the phone. Tried again with the next answer, or when the app comes to the front. */
  | 'failed';

export type SaveQueueState = {
  /** The backend may not have these yet. */
  unsaved: ProfileAnswers;
  /** The backend doesn't accept these. They are asked again, and never sent again as they are. */
  refused: ProfileAnswers;
  saveState: SaveState;
};

/** What the queue needs from the network, the cache and the phone. */
export type SaveQueuePorts = {
  send: (answers: ProfileAnswers) => Promise<Profile>;
  /** The answers the backend had when it was last asked. */
  getSaved: () => ProfileAnswers;
  setSaved: (profile: Profile) => Promise<void>;
  /** Asks the backend for the answers again. */
  reload: () => void;
  /** Keeps the unsaved answers on the phone. */
  keep: (unsaved: ProfileAnswers) => void;
};
