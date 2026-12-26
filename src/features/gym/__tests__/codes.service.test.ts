import {
  changeCode,
  type CodeDraft,
  type CodeKey,
  EMPTY_DRAFT,
  pressKey,
  toCodeDigits,
} from '../services/codes.service';

const press = (keys: string, draft: CodeDraft = EMPTY_DRAFT) =>
  [...keys].reduce(
    (current, key) => pressKey(current, key === '<' ? 'delete' : (key as CodeKey)),
    draft,
  );

describe('the keypad', () => {
  it('goes on to the MEM code after the fourth digit', () => {
    expect(press('0427')).toEqual({ gymCode: '0427', memberCode: '', activeField: 'memberCode' });
    expect(press('04270163')).toMatchObject({ gymCode: '0427', memberCode: '0163' });
  });

  it('ignores more digits than fit', () => {
    expect(press('0427016399')).toEqual(press('04270163'));
  });

  it('deletes back into the gym code', () => {
    expect(press('042701<<<')).toEqual({ gymCode: '042', memberCode: '', activeField: 'gymCode' });
    expect(press('<')).toEqual(EMPTY_DRAFT);
  });

  it('stays in the gym code when the MEM code is already there', () => {
    const draft: CodeDraft = { gymCode: '042', memberCode: '0163', activeField: 'gymCode' };
    expect(press('7', draft)).toEqual({ ...draft, gymCode: '0427' });
  });
});

describe('typed and pasted text', () => {
  it.each([
    ['', 'MEM-0163', '0163'],
    ['', 'mem-0163', '0163'],
    ['', 'MEM 0163 ', '0163'],
    ['', '0163', '0163'],
    // Pasted behind digits that were there already.
    ['01', '01MEM-0163', '0163'],
    ['04', '040163', '0163'],
    // Typed.
    ['016', '0163', '0163'],
    ['0163', '01639', '0163'],
    ['0163', '016', '016'],
    ['', 'x', ''],
  ])('turns "%s" → "%s" into "%s"', (before, after, expected) => {
    expect(toCodeDigits(before, after)).toBe(expected);
  });

  it('goes on to the MEM code after a pasted gym code', () => {
    expect(changeCode(EMPTY_DRAFT, 'gymCode', '0427').activeField).toBe('memberCode');
  });
});
