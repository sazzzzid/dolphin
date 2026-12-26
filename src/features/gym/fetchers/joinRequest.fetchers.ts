import { env } from '@/core/config';
import { AppError } from '@/core/errors';

import type { JoinRequestApi } from '../types/joinRequest.types';
import { mockJoinRequestApi } from './joinRequest.mock';

const refuse = async (): Promise<never> => {
  throw new AppError('SERVER', 'Join requests have no backend yet');
};

/** The mock would let anyone "join" any gym, so it must never reach real users. */
const missingJoinRequestApi: JoinRequestApi = {
  fetch: async () => null,
  send: refuse,
  cancel: refuse,
};

/** Replace this with calls to `apiClient` once `dolphin-backend` has join requests. */
export const joinRequestApi: JoinRequestApi =
  env.EXPO_PUBLIC_APP_ENV === 'production' ? missingJoinRequestApi : mockJoinRequestApi;
