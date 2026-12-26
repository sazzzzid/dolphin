type Typing = {
  /** What the field showed before this key. */
  before: string;
  /** What the field holds after it. */
  after: string;
  maxLength: number;
  /** True for the first key after tapping the number, which starts a new one. */
  isFirstKey: boolean;
};

/** What is new in `after`, wherever the cursor was. */
function findInserted(before: string, after: string): string {
  let start = 0;
  while (start < before.length && before[start] === after[start]) start += 1;
  let end = 0;
  const maxEnd = Math.min(before.length, after.length) - start;
  while (end < maxEnd && before.at(-1 - end) === after.at(-1 - end)) end += 1;
  return after.slice(start, after.length - end);
}

/**
 * The digits to show after a key. A number that is already full would ignore every key, so the first
 * one replaces it. With room for one digit, the newest one always wins.
 */
export function toTypedDigits({ before, after, maxLength, isFirstKey }: Typing): string {
  const clean = (text: string) => text.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  const digits = clean(after);
  if (digits.length <= maxLength) return digits;
  return isFirstKey || maxLength === 1
    ? clean(findInserted(before, after)).slice(0, maxLength)
    : before;
}
