import { type ComponentRef, type ReactElement, useRef } from 'react';
import { type TextInput, View } from 'react-native';

import { type HeightUnit, IN_PER_FT, splitInches } from '@/shared/utils';

import { BigNumberInput } from './BigNumberInput';

type HeightInputProps = {
  /** Whole centimetres, or whole inches for `ft`. `null` when the field is empty. */
  amount: number | null;
  unit: HeightUnit;
  onChange: (amount: number | null) => void;
  onFocus: () => void;
  onBlur: () => void;
};

/** The height as a number to type: one for centimetres, two for feet and inches. */
export function HeightInput({
  amount,
  unit,
  onChange,
  ...focusHandlers
}: HeightInputProps): ReactElement {
  const inchesField = useRef<ComponentRef<typeof TextInput>>(null);

  if (unit === 'cm') {
    return (
      <BigNumberInput
        label="Height in centimetres"
        value={amount}
        unit="cm"
        maxLength={3}
        onChange={onChange}
        {...focusHandlers}
      />
    );
  }

  const { feet, inches } = splitInches(amount ?? 0);

  const changeFeet = (nextFeet: number | null) => {
    onChange((nextFeet ?? 0) * IN_PER_FT + inches);
    // Feet are one digit, so "5", "1", "1" reads as 5 ft 11 in.
    if (nextFeet) inchesField.current?.focus();
  };
  const changeInches = (nextInches: number | null) => {
    // 12 inches would turn into another foot while typing.
    if ((nextInches ?? 0) < IN_PER_FT) onChange(feet * IN_PER_FT + (nextInches ?? 0));
  };

  return (
    <View className="flex-row gap-2">
      <BigNumberInput
        label="Feet"
        value={feet}
        unit="ft"
        maxLength={1}
        onChange={changeFeet}
        {...focusHandlers}
      />
      <BigNumberInput
        ref={inchesField}
        label="Inches"
        value={inches}
        unit="in"
        maxLength={2}
        onChange={changeInches}
        {...focusHandlers}
      />
    </View>
  );
}
