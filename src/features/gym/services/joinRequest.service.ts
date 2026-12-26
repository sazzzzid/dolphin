import type { TFunction } from 'i18next';

import { type AppError, toAppError } from '@/core/errors';

import { MEMBER_CODE_PREFIX } from '../constants';
import { type CodeField, type JoinCodes, joinCodesSchema } from '../schemas/joinGym.schema';
import type { JoinRefusal, JoinRequest } from '../types/joinRequest.types';

/** Why the request wasn't sent. */
export type SendProblem = {
  /** A translation key. */
  message: string;
  /** The codes to look at again. Empty when the codes may be fine. */
  fields: readonly CodeField[];
  isOffline?: boolean;
  retryAfterSec?: number;
};

const REFUSAL_PROBLEM: Record<JoinRefusal, SendProblem> = {
  // Never says which of the two is wrong, or codes could be guessed one at a time.
  noMatch: {
    message: 'gym:problem.noMatch',
    fields: ['gymCode', 'memberCode'],
  },
  memberCodeUsed: {
    message: 'gym:problem.memberCodeUsed',
    fields: ['memberCode'],
  },
  gymClosed: {
    message: 'gym:problem.gymClosed',
    fields: [],
  },
};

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
      message: 'gym:problem.offline',
      fields: [],
      isOffline: true,
    };
  }
  if (code === 'RATE_LIMITED') {
    return {
      message: 'errors:rateLimited',
      fields: [],
      retryAfterSec: options.retryAfterSec,
    };
  }
  return { message: 'errors:server', fields: [] };
}

export function toCheckMessage(error: AppError): 'gym:waiting.offline' | 'errors:server' {
  return error.code === 'NETWORK' ? 'gym:waiting.offline' : 'errors:server';
}

/** What the card says, for screen readers. */
export function toCardLabel(
  { gymName, gymCode, memberCode }: JoinRequest,
  t: TFunction<['gym']>,
): string {
  return t('card.label', {
    gymName,
    gymCode,
    memberCode: `${MEMBER_CODE_PREFIX}${memberCode}`,
  });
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
