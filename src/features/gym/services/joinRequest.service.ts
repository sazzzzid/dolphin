import { type AppError, toAppError } from '@/core/errors';

import { MEMBER_CODE_PREFIX } from '../constants';
import { type CodeField, type JoinCodes, joinCodesSchema } from '../schemas/joinGym.schema';
import type { JoinRefusal, JoinRequest } from '../types/joinRequest.types';

/** Why the request wasn't sent. */
export type SendProblem = {
  message: string;
  /** The codes to look at again. Empty when the codes may be fine. */
  fields: readonly CodeField[];
  isOffline?: boolean;
  retryAfterSec?: number;
};

const REFUSAL_PROBLEM: Record<JoinRefusal, SendProblem> = {
  // Never says which of the two is wrong, or codes could be guessed one at a time.
  noMatch: {
    message: 'These codes don’t match a member. Check both with your gym and try again.',
    fields: ['gymCode', 'memberCode'],
  },
  memberCodeUsed: {
    message: 'This code is already linked to another account. Ask your gym to check it.',
    fields: ['memberCode'],
  },
  gymClosed: {
    message: 'This gym isn’t taking requests in the app right now. Ask at the front desk.',
    fields: [],
  },
};

const SERVER_MESSAGE = 'Something went wrong on our side. Please try again.';

export const toRefusalProblem = (reason: JoinRefusal): SendProblem => REFUSAL_PROBLEM[reason];

/** `null` when both codes are complete. */
export function findCodeProblem(codes: JoinCodes): SendProblem | null {
  const issues = joinCodesSchema.safeParse(codes).error?.issues ?? [];
  const [first] = issues;
  if (!first) return null;
  const fields = (['gymCode', 'memberCode'] as const).filter((field) =>
    issues.some(({ path }) => path[0] === field),
  );
  return { message: first.message, fields };
}

export function toSendProblem(error: unknown): SendProblem {
  const { code, options } = toAppError(error);
  if (code === 'NETWORK') {
    return {
      message: 'You’re offline. Your codes are still here. Try again when you’re connected.',
      fields: [],
      isOffline: true,
    };
  }
  if (code === 'RATE_LIMITED') {
    return {
      message: 'Too many attempts. Try again later.',
      fields: [],
      retryAfterSec: options.retryAfterSec,
    };
  }
  return { message: SERVER_MESSAGE, fields: [] };
}

export function toCheckMessage(error: AppError): string {
  return error.code === 'NETWORK'
    ? 'You’re offline. Your request is still with the gym.'
    : SERVER_MESSAGE;
}

/** What the card says, for screen readers. */
export function toCardLabel({ gymName, gymCode, memberCode }: JoinRequest): string {
  return `Your card for ${gymName}. Gym code ${gymCode}, MEM code ${MEMBER_CODE_PREFIX}${memberCode}`;
}

type RequestWith<Status extends JoinRequest['status']> = Extract<JoinRequest, { status: Status }>;

/** The page to show. */
export type JoinStep =
  | { step: 'codes' }
  | { step: 'waiting'; request: RequestWith<'pending'> }
  | { step: 'approved'; request: RequestWith<'approved'> }
  | { step: 'rejected'; request: RequestWith<'rejected'> };

export function toJoinStep(request: JoinRequest | null, isTryingAgain: boolean): JoinStep {
  switch (request?.status) {
    case undefined:
      return { step: 'codes' };
    case 'pending':
      return { step: 'waiting', request };
    case 'approved':
      return { step: 'approved', request };
    case 'rejected':
      return isTryingAgain ? { step: 'codes' } : { step: 'rejected', request };
  }
}
