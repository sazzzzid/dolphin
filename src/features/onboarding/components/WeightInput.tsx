import { type ComponentRef, type ReactElement, useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, StyleSheet, TextInput, View } from 'react-native';

import { useTranslation } from 'react-i18next';

import { Text } from '@/shared/components/ui';
import { useTheme } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

import { formatWeight, parseWeight, toWeightText } from '../services/weight.service';

/** Bigger than this, the number would not fit on a small phone. */
const MAX_FONT_SCALE = 1.2;

const SIZE_CLASS = {
  hero: 'text-heading-hero',
  row: 'text-heading-lg',
} as const;

type WeightInputProps = {
  /** For screen readers, such as "Weight in kilograms". */
  label: string;
  size: keyof typeof SIZE_CLASS;
  /** `null` shows an empty field. */
  value: number | null;
  onChange: (weightKg: number | null) => void;
  onFocus: () => void;
  onBlur: () => void;
};

/** A weight that can be typed, such as 72.5. Tapping it selects it, so typing replaces it. */
export function WeightInput({
  label,
  size,
  value,
  onChange,
  onFocus,
  onBlur,
}: WeightInputProps): ReactElement {
  const { t } = useTranslation(['units']);
  const { colors, colorScheme } = useTheme();
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  /** What is typed right now, because "72." isn't a number yet. `null` while nobody types. */
  const [typedText, setTypedText] = useState<string | null>(null);
  const shownText = typedText ?? (value === null ? '' : formatWeight(value));

  // Android's Back closes the keyboard but leaves the field active. The next tap would then not
  // count as a new one, and would not select the number.
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidHide', () => field.current?.blur());
    return () => subscription.remove();
  }, []);

  const startOver = () => field.current?.setSelection(0, shownText.length);

  const changeText = (after: string) => {
    const text = toWeightText(shownText, after);
    setTypedText(text);
    onChange(parseWeight(text));
  };

  return (
    <View className="flex-row items-end gap-1.5">
      <TextInput
        ref={field}
        value={shownText}
        onChangeText={changeText}
        onFocus={() => {
          startOver();
          onFocus();
        }}
        onBlur={() => {
          setTypedText(null);
          onBlur();
        }}
        onPress={() => {
          if (typedText === null) startOver();
        }}
        placeholder="0"
        placeholderTextColor={colors.muted}
        accessibilityLabel={label}
        keyboardType="decimal-pad"
        keyboardAppearance={colorScheme}
        cursorColor={colors.primary}
        selectionColor={Platform.select({ ios: colors.primary, default: colors.borderStrong })}
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        autoComplete="off"
        style={styles.number}
        className={cn('p-0 text-right font-heading font-bold text-foreground', SIZE_CLASS[size])}
      />
      <Text
        variant="h3"
        accessible={false}
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        className={cn('text-foreground-secondary', size === 'hero' ? 'pb-5' : 'pb-1')}
      >
        {t('symbol.kg')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // All digits as wide as each other, so the number doesn't wobble while the ruler moves.
  number: { fontVariant: ['tabular-nums'] },
});
