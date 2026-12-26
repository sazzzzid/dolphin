import { type ReactElement, useEffect, useState } from 'react';
import { View } from 'react-native';

import { CloudOff } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Fold } from '@/shared/components/layout/Fold';
import { Button, Spinner, Text } from '@/shared/components/ui';
import { useAnnounce } from '@/shared/hooks';
import { useTheme } from '@/shared/theme';
import { type SaveState, useProfile } from '@/features/profile';

/** Most saves are faster than this, and a line that only flashes up would be noise. */
const SLOW_SAVE_MS = 700;

const MESSAGE_KEY = {
  saving: 'saveState.saving',
  waiting: 'saveState.waiting',
  failed: 'saveState.failed',
} as const satisfies Record<Exclude<SaveState, 'saved'>, string>;

function useIsSlow(isSaving: boolean): boolean {
  const [isSlow, setIsSlow] = useState(false);
  if (!isSaving && isSlow) setIsSlow(false);

  useEffect(() => {
    if (!isSaving) return undefined;
    const timer = setTimeout(() => setIsSlow(true), SLOW_SAVE_MS);
    return () => clearTimeout(timer);
  }, [isSaving]);

  return isSlow;
}

type StatusLineProps = { state: keyof typeof MESSAGE_KEY; onRetry: () => void };

function StatusLine({ state, onRetry }: StatusLineProps): ReactElement {
  const { t } = useTranslation(['onboarding', 'common']);
  const { colors } = useTheme();
  const message = t(MESSAGE_KEY[state]);

  useAnnounce(message);

  return (
    <View className="min-h-12 flex-row items-center gap-3 pb-2">
      {state === 'saving' ? (
        <Spinner color={colors.foregroundSecondary} />
      ) : (
        <CloudOff size={20} color={colors.warning} />
      )}
      <Text variant="bodySm" className="flex-1 text-foreground-secondary">
        {message}
      </Text>
      {state === 'failed' ? (
        <Button title={t('common:tryAgain')} variant="ghost" onPress={onRetry} className="px-0" />
      ) : null}
    </View>
  );
}

/** Says that answers aren't saved yet. Takes no space when all of them are. */
export function SaveStatus(): ReactElement {
  const { saveState, retry } = useProfile();
  const isSlow = useIsSlow(saveState === 'saving');
  const shown = saveState === 'saved' || (saveState === 'saving' && !isSlow) ? null : saveState;

  return (
    <Fold isOpen={shown !== null}>
      {shown ? <StatusLine state={shown} onRetry={retry} /> : null}
    </Fold>
  );
}
