import type { JoinCodes } from '../schemas/joinGym.schema';

type RequestDetails = JoinCodes & {
  /** Only known once the backend has accepted the request, so codes can't be used to find gyms. */
  gymName: string;
};

/** What the app needs to know. The real reply isn't designed yet, and then needs a Zod schema. */
export type JoinRequest =
  | (RequestDetails & { status: 'pending' })
  | (RequestDetails & {
      status: 'approved';
      /** From the gym's record, when it has one. */
      memberName: string | null;
    })
  | (RequestDetails & {
      status: 'rejected';
      /** Written by the gym owner. */
      message: string | null;
    });

export type JoinRefusal = 'noMatch' | 'memberCodeUsed' | 'gymClosed';

export type SendReply =
  { status: 'accepted'; request: JoinRequest } | { status: 'refused'; reason: JoinRefusal };

export type JoinRequestApi = {
  /** `null` when nothing was sent, or it was cancelled. */
  fetch: (signal?: AbortSignal) => Promise<JoinRequest | null>;
  send: (codes: JoinCodes) => Promise<SendReply>;
  cancel: () => Promise<void>;
};
