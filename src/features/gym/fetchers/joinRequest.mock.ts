import { useSessionStore } from '@/core/auth';
import { AppError } from '@/core/errors';

import type { JoinRequest, JoinRequestApi } from '../types/joinRequest.types';

/**
 * Stands in for the backend, which has no join requests yet. It answers straight away and forgets
 * everything when the app closes.
 *
 * The gym code decides what happens when sending. Every other one is accepted.
 *   0000 no match · 0001 MEM code already used · 0002 gym takes no requests
 *   0003 too many attempts · 0004 offline · 0005 server error
 * The MEM code decides what the gym answers. Every other one is approved at the first check.
 *   0001 rejected · 0002 no answer · 0003 no answer, and cancelling fails
 */
const GYM_NAME = 'Iron Temple Fitness';
const MEMBER_NAME = 'Maya Rao';
const OWNER_MESSAGE =
  'This MEM code belongs to someone else. Please ask at the front desk for yours.';
const RETRY_AFTER_SEC = 30;

/** By user, because the real backend knows who is asking. */
const requestByUser = new Map<string, JoinRequest>();

function getUserId(): string {
  const session = useSessionStore.getState();
  return session.status === 'signedIn' ? session.user.id : '';
}

function answer(request: JoinRequest): JoinRequest {
  if (request.status !== 'pending') return request;
  switch (request.memberCode) {
    case '0001':
      return { ...request, status: 'rejected', message: OWNER_MESSAGE };
    case '0002':
    case '0003':
      return request;
    default:
      return { ...request, status: 'approved', memberName: MEMBER_NAME };
  }
}

export const mockJoinRequestApi: JoinRequestApi = {
  fetch: async () => {
    const request = requestByUser.get(getUserId());
    if (!request) return null;
    const answered = answer(request);
    requestByUser.set(getUserId(), answered);
    return answered;
  },

  send: async (codes) => {
    switch (codes.gymCode) {
      case '0000':
        return { status: 'refused', reason: 'noMatch' };
      case '0001':
        return { status: 'refused', reason: 'memberCodeUsed' };
      case '0002':
        return { status: 'refused', reason: 'gymClosed' };
      case '0003':
        throw new AppError('RATE_LIMITED', 'Mock', { retryAfterSec: RETRY_AFTER_SEC });
      case '0004':
        throw new AppError('NETWORK', 'Mock');
      case '0005':
        throw new AppError('SERVER', 'Mock');
    }
    const request: JoinRequest = { ...codes, gymName: GYM_NAME, status: 'pending' };
    requestByUser.set(getUserId(), request);
    return { status: 'accepted', request };
  },

  cancel: async () => {
    if (requestByUser.get(getUserId())?.memberCode === '0003') throw new AppError('SERVER', 'Mock');
    requestByUser.delete(getUserId());
  },
};
