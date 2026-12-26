import { type ComponentRef, type ReactElement, type RefObject, useEffect, useRef } from 'react';
import {
  Keyboard,
  Platform,
  StyleSheet,
  TextInput,
  type TextInputKeyPressEvent,
  View,
} from 'react-native';

import { Text } from '@/shared/components/ui';
import { useTheme } from '@/shared/theme';

import { toTypedDigits } from '../services/typing.service';

/** Bigger than this, the number would run into the ruler. */
const MAX_FONT_SCALE = 1.2;

export type NumberFieldRef = RefObject<ComponentRef<typeof TextInput> | null>;

type BigNumberInputProps = {
  ref?: NumberFieldRef;
  /** For screen readers, such as "Height in centimetres". */
  label: string;
  /** `null` shows an empty field. */
  value: number | null;
  unit: string;
  maxLength: number;
  onChange: (value: number | null) => void;
  onFocus: () => void;
  onBlur: () => void;
};

/** The one number a page is about. Tapping it selects it, so typing replaces it. */
export function BigNumberInput({
  ref,
  label,
  value,
  unit,
  maxLength,
  onChange,
  onFocus,
  onBlur,
}: BigNumberInputProps): ReactElement {
  const { colors, colorScheme } = useTheme();
  const ownRef = useRef<ComponentRef<typeof TextInput>>(null);
  const field = ref ?? ownRef;
  const isFirstKey = useRef(true);
  const text = value === null ? '' : String(value);

  // Android's Back closes the keyboard but leaves the field active. The next tap would then not
  // count as a new one, and would not select the number.
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidHide', () => field.current?.blur());
    return () => subscription.remove();
  }, [field]);

  /**
   * Selects the number, so the next key replaces it. A tap on a field that is already active would
   * only move the cursor. Not with `selectTextOnFocus`: Android then selects again after the first
   * digit, and the second digit replaces it.
   */
  const startOver = () => {
    isFirstKey.current = true;
    field.current?.setSelection(0, text.length);
  };

  const handleFocus = () => {
    startOver();
    onFocus();
  };

  const changeText = (after: string) => {
    const digits = toTypedDigits({
      before: text,
      after,
      maxLength,
      isFirstKey: isFirstKey.current,
    });
    isFirstKey.current = false;
    onChange(digits === '' ? null : Number(digits));
  };

  /**
   * Typing 5 over a 5 changes nothing, so no change is reported, but it still counts as typed. Only
   * for one digit: Android reports the key after the change, and this would undo a second digit.
   */
  const handleKeyPress = ({ nativeEvent }: TextInputKeyPressEvent) => {
    if (maxLength === 1 && nativeEvent.key === text) onChange(value);
  };

  // iOS uses it for the cursor too, and makes the selection lighter by itself. Android doesn't.
  const selectionColor = Platform.select({ ios: colors.primary, default: colors.borderStrong });

  return (
    <View className="flex-row items-end">
      <TextInput
        ref={field}
        value={text}
        onChangeText={changeText}
        onKeyPress={handleKeyPress}
        onFocus={handleFocus}
        onBlur={onBlur}
        onPress={startOver}
        placeholder="0"
        placeholderTextColor={colors.muted}
        accessibilityLabel={label}
        keyboardType="number-pad"
        keyboardAppearance={colorScheme}
        cursorColor={colors.primary}
        selectionColor={selectionColor}
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        autoComplete="off"
        style={styles.number}
        className="p-0 font-heading text-heading-hero font-bold text-foreground"
      />
      <Text
        variant="h3"
        accessible={false}
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        className="pb-2 text-foreground-secondary"
      >
        {unit}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // All digits as wide as each other, so the number doesn't wobble while the ruler moves.
  number: { fontVariant: ['tabular-nums'] },
});
