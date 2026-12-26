import type { ReactElement } from 'react';
import { Pressable, View } from 'react-native';

import { Delete } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { haptics } from '@/core/haptics';
import { Text } from '@/shared/components/ui';
import { useFocusRing } from '@/shared/hooks';
import { useTheme } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

import type { CodeKey } from '../services/codes.service';

const ROWS: readonly (readonly (CodeKey | null)[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  [null, '0', 'delete'],
];

/** Bigger digits would not fit on their keys. */
const MAX_FONT_SCALE = 1.3;

type KeyProps = { codeKey: CodeKey; isRoomy: boolean; onPress: (key: CodeKey) => void };

function Key({ codeKey, isRoomy, onPress }: KeyProps): ReactElement {
  const { t } = useTranslation(['gym']);
  const { colors } = useTheme();
  const focusRing = useFocusRing();
  const isDelete = codeKey === 'delete';

  const handlePress = () => {
    haptics.tap();
    onPress(codeKey);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isDelete ? t('code.delete') : codeKey}
      onPress={handlePress}
      {...focusRing}
      className={cn(
        'h-12 flex-1 items-center justify-center rounded-md active:opacity-pressed',
        isRoomy && 'h-14',
        !isDelete && 'bg-surface',
      )}
    >
      {isDelete ? (
        <Delete size={24} color={colors.foreground} />
      ) : (
        <Text
          accessibilityRole="none"
          variant="h2"
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          className="font-semibold"
        >
          {codeKey}
        </Text>
      )}
    </Pressable>
  );
}

type CodeKeypadProps = { isRoomy: boolean; onPress: (key: CodeKey) => void };

export function CodeKeypad({ isRoomy, onPress }: CodeKeypadProps): ReactElement {
  return (
    <View className="gap-1.5 px-2.5 pb-2">
      {ROWS.map((row, rowIndex) => (
        <View key={rowIndex} className="flex-row gap-1.5">
          {row.map((codeKey) =>
            codeKey ? (
              <Key key={codeKey} codeKey={codeKey} isRoomy={isRoomy} onPress={onPress} />
            ) : (
              <View key="empty" className="flex-1" />
            ),
          )}
        </View>
      ))}
    </View>
  );
}
