import { CODE_LENGTH } from '../constants';
import type { CodeField, JoinCodes } from '../schemas/joinGym.schema';

/** The codes while they are typed. `activeField` gets the next digit. */
export type CodeDraft = JoinCodes & { activeField: CodeField };

export type CodeKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'delete';

export const EMPTY_DRAFT: CodeDraft = { gymCode: '', memberCode: '', activeField: 'gymCode' };

const isFull = (code: string): boolean => code.length === CODE_LENGTH;

/** Goes on to the MEM code once the gym code is complete. */
function withNextField(draft: CodeDraft): CodeDraft {
  const isDone = draft.activeField === 'gymCode' && isFull(draft.gymCode);
  return isDone && !isFull(draft.memberCode) ? { ...draft, activeField: 'memberCode' } : draft;
}

export function pressKey(draft: CodeDraft, key: CodeKey): CodeDraft {
  if (key !== 'delete') {
    const code = draft[draft.activeField];
    return isFull(code) ? draft : withNextField({ ...draft, [draft.activeField]: code + key });
  }
  // From an empty MEM code, deleting goes on in the gym code.
  const field = draft.memberCode === '' ? 'gymCode' : draft.activeField;
  return { ...draft, activeField: field, [field]: draft[field].slice(0, -1) };
}

/** The digits in typed or pasted text, such as "MEM-0163", "mem-0163" or "0163". */
export function toCodeDigits(before: string, after: string): string {
  const digits = after.replace(/^.*MEM/i, '').replace(/\D/g, '');
  // A whole code that was pasted behind other digits replaces them.
  const isPasted = after.length - before.length >= CODE_LENGTH;
  return isPasted ? digits.slice(-CODE_LENGTH) : digits.slice(0, CODE_LENGTH);
}

export function changeCode(draft: CodeDraft, field: CodeField, text: string): CodeDraft {
  return withNextField({
    ...draft,
    activeField: field,
    [field]: toCodeDigits(draft[field], text),
  });
}
