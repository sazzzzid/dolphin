import { z } from 'zod';

import { CODE_LENGTH } from '../constants';

const codeSchema = (empty: string, short: string) =>
  z.string().min(1, { message: empty, abort: true }).length(CODE_LENGTH, short);

/**
 * Digits only, and they can start with 0. "MEM-" is printed on the card and is the same for everyone.
 * Whether the codes exist is up to the backend.
 */
export const joinCodesSchema = z.object({
  gymCode: codeSchema('gym:codeError.gymMissing', 'gym:codeError.gymShort'),
  memberCode: codeSchema('gym:codeError.memberMissing', 'gym:codeError.memberShort'),
});

export type JoinCodes = z.output<typeof joinCodesSchema>;
export type CodeField = keyof JoinCodes;
