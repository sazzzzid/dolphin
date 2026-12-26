import { type ReactElement, useState } from 'react';
import { Pressable, TextInput, type TextInputProps, View } from 'react-native';

import { Eye, EyeOff } from 'lucide-react-native';
import { type Control, type FieldValues, type Path, useController } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { Text } from '@/shared/components/ui';
import { useErrorText, useFocusRing } from '@/shared/hooks';
import { useTheme } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

import { FormError } from './FormError';

type FormInputProps<Input extends FieldValues, Output> = Omit<
  TextInputProps,
  'value' | 'defaultValue' | 'onChangeText' | 'onFocus' | 'onBlur'
> & {
  control: Control<Input, unknown, Output>;
  name: Path<Input>;
  label: string;
  /** Starts with the password visible. Only for choosing a new one. */
  startsRevealed?: boolean;
};

/** A labelled text field for React Hook Form. With `secureTextEntry` it gets a show/hide button. */
export function FormInput<Input extends FieldValues, Output>({
  control,
  name,
  label,
  secureTextEntry = false,
  startsRevealed = false,
  editable = true,
  ...rest
}: FormInputProps<Input, Output>): ReactElement {
  const { colors, colorScheme } = useTheme();
  const { t } = useTranslation();
  const toErrorText = useErrorText();
  const revealFocusRing = useFocusRing();
  const {
    field: { ref, value, onChange, onBlur },
    fieldState,
  } = useController({ control, name });
  const [isRevealed, setIsRevealed] = useState(startsRevealed);
  const [isFocused, setIsFocused] = useState(false);
  const error = toErrorText(fieldState.error?.message);
  const RevealIcon = isRevealed ? EyeOff : Eye;

  return (
    <View>
      <View className="gap-2">
        <Text variant="label">{label}</Text>
        <View
          className={cn(
            'min-h-12 flex-row items-center rounded-md border border-border-strong bg-surface',
            !editable && 'border-border bg-surface-muted',
            error && 'border-destructive',
          )}
        >
          <TextInput
            ref={ref}
            value={value}
            onChangeText={onChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => {
              setIsFocused(false);
              onBlur();
            }}
            editable={editable}
            secureTextEntry={secureTextEntry && !isRevealed}
            accessibilityLabel={label}
            accessibilityHint={error}
            keyboardAppearance={colorScheme}
            selectionColor={colors.primary}
            className={cn(
              'min-h-11 flex-1 px-4 text-body text-foreground',
              !editable && 'text-foreground-secondary',
            )}
            {...rest}
          />
          {secureTextEntry ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isRevealed ? t('password.hide') : t('password.show')}
              onPress={() => setIsRevealed((wasRevealed) => !wasRevealed)}
              {...revealFocusRing}
              className="w-12 items-center justify-center self-stretch rounded-md active:opacity-pressed"
            >
              <RevealIcon size={20} color={colors.foregroundSecondary} />
            </Pressable>
          ) : null}
          {isFocused ? (
            // Drawn on top, so the thicker line doesn't move the text.
            <View
              pointerEvents="none"
              className={cn(
                'absolute -inset-px rounded-md border-2 border-primary',
                error && 'border-destructive',
              )}
            />
          ) : null}
        </View>
      </View>
      <FormError message={error} />
    </View>
  );
}
