import { AppError } from '@/core/errors';

import {
  findCodeProblem,
  toJoinStep,
  toRefusalProblem,
  toSendProblem,
} from '../services/joinRequest.service';
import type { JoinRequest } from '../types/joinRequest.types';

const DETAILS = { gymCode: '0427', memberCode: '0163', gymName: 'Iron Temple Fitness' };
const REJECTED: JoinRequest = { ...DETAILS, status: 'rejected', message: null };

it('never says which code is wrong', () => {
  expect(toRefusalProblem('noMatch').fields).toEqual(['gymCode', 'memberCode']);
});

it('names the first problem, and marks every code that is incomplete', () => {
  expect(findCodeProblem({ gymCode: '04', memberCode: '' })).toEqual({
    message: 'Enter all 4 digits of the gym code.',
    fields: ['gymCode', 'memberCode'],
  });
  expect(findCodeProblem({ gymCode: '0427', memberCode: '0163' })).toBeNull();
});

it.each([
  [new AppError('NETWORK', 'x'), 'You’re offline.'],
  [new AppError('RATE_LIMITED', 'x'), 'Too many attempts.'],
  [new AppError('SERVER', 'x'), 'Something went wrong on our side.'],
  [new AppError('TIMEOUT', 'x'), 'Something went wrong on our side.'],
])('doesn’t blame the codes for %s', (error, message) => {
  expect(toSendProblem(error).message).toContain(message);
  expect(toSendProblem(error).fields).toEqual([]);
});

it.each([
  [null, false, 'codes'],
  [{ ...DETAILS, status: 'pending' } as const, false, 'waiting'],
  [{ ...DETAILS, status: 'approved', memberName: null } as const, false, 'approved'],
  [REJECTED, false, 'rejected'],
  [REJECTED, true, 'codes'],
])('opens the right page for %o', (request, isTryingAgain, step) => {
  expect(toJoinStep(request, isTryingAgain).step).toBe(step);
});
