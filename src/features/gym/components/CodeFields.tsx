import { type ComponentRef, type ReactElement, useEffect, useRef } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { useTranslation } from 'react-i18next';

import { useErrorText } from '@/shared/hooks';

import { useMembershipCard } from '../hooks/useMembershipCard';
import type { CodeField } from '../schemas/joinGym.schema';
import { changeCode } from '../services/codes.service';

const FIELDS = [
  { field: 'gymCode', labelKey: 'code.gym' },
  { field: 'memberCode', labelKey: 'code.member' },
] as const;

/**
 * Real text fields that lie over the digits on the card. They make pasting, a hardware keyboard and
 * screen readers work. The card shows the digits, so the fields themselves are see-through. They
 * don't open the phone's keyboard, because the page has its own keys.
 */
export function CodeFields({ isLocked }: { isLocked: boolean }): ReactElement[] {
  const { t } = useTranslation(['gym']);
  const toErrorText = useErrorText();
  const { draft, changeDraft, problem } = useMembershipCard();
  const inputs = useRef<Partial<Record<CodeField, ComponentRef<typeof TextInput> | null>>>({});
  const { activeField } = draft;

  // Someone who types with a hardware keyboard goes on in the MEM code without a tap.
  useEffect(() => {
    const isTyping = Object.values(inputs.current).some((input) => input?.isFocused());
    if (isTyping) inputs.current[activeField]?.focus();
  }, [activeField]);

  return FIELDS.map(({ field, labelKey }) => (
    <TextInput
      key={field}
      ref={(input) => {
        inputs.current[field] = input;
      }}
      value={draft[field]}
      onChangeText={(text) => {
        if (!isLocked) changeDraft((current) => changeCode(current, field, text));
      }}
      onFocus={() => {
        if (activeField !== field) {
          changeDraft((current) => ({ ...current, activeField: field }));
        }
      }}
      showSoftInputOnFocus={false}
      accessibilityLabel={t(labelKey)}
      accessibilityHint={problem?.fields.includes(field) ? toErrorText(problem.message) : undefined}
      autoComplete="off"
      autoCorrect={false}
      cursorColor="transparent"
      selectionColor="transparent"
      selectionHandleColor="transparent"
      underlineColorAndroid="transparent"
      style={[styles.field, styles[field]]}
    />
  ));
}

const styles = StyleSheet.create({
  field: {
    position: 'absolute',
    top: '40%',
    height: '45%',
    padding: 0,
    fontSize: 16,
    // Android turns a transparent text black. Without any opacity, iOS would ignore touches.
    opacity: 0.02,
  },
  gymCode: { left: '4%', width: '37%' },
  memberCode: { left: '43%', width: '53%' },
});
