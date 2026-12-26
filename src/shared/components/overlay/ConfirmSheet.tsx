import { type ComponentRef, type ReactElement, useEffect, useEffectEvent, useRef } from 'react';
import { BackHandler, View } from 'react-native';

import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetView,
} from '@gorhom/bottom-sheet';
import { ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TypefaceContext, useTheme, useTypeface } from '@/shared/theme';

import { BannerSlot } from '../feedback/BannerSlot';
import { Button, Text } from '../ui';

function Backdrop(props: BottomSheetBackdropProps): ReactElement {
  return <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.6} />;
}

type ConfirmSheetProps = {
  isOpen: boolean;
  title: string;
  description: string;
  confirmTitle: string;
  cancelTitle: string;
  isConfirming: boolean;
  /** Why the last try failed. The sheet stays open for another one. */
  error: string | null;
  onConfirm: () => void;
  onClose: () => void;
};

/** Asks before something that can't be taken back. */
export function ConfirmSheet({
  isOpen,
  title,
  description,
  confirmTitle,
  cancelTitle,
  isConfirming,
  error,
  onConfirm,
  onClose,
}: ConfirmSheetProps): ReactElement {
  const sheet = useRef<ComponentRef<typeof BottomSheetModal>>(null);
  const typeface = useTypeface();
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();

  // Dismissing a sheet that is closed already would keep it from ever opening again.
  const isPresented = useRef(false);
  const close = useEffectEvent(onClose);
  const dismiss = useEffectEvent(() => {
    if (isPresented.current) sheet.current?.dismiss();
  });

  useEffect(() => {
    if (!isOpen) return undefined;
    sheet.current?.present();
    isPresented.current = true;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => {
      subscription.remove();
      dismiss();
    };
  }, [isOpen]);

  const handleDismiss = () => {
    isPresented.current = false;
    onClose();
  };

  return (
    <BottomSheetModal
      ref={sheet}
      onDismiss={handleDismiss}
      enablePanDownToClose={!isConfirming}
      backdropComponent={Backdrop}
      backgroundStyle={{ backgroundColor: colors.surfaceElevated }}
      handleIndicatorStyle={{ backgroundColor: colors.borderStrong }}
      overrideReduceMotion={ReduceMotion.System}
    >
      <BottomSheetView>
        {/* The sheet is drawn at the top of the app, outside of the page's own typeface. */}
        <TypefaceContext value={typeface}>
          <View style={{ paddingBottom: bottom }} className="px-4 pt-2">
            <Text variant="h2">{title}</Text>
            <Text className="mt-2 text-foreground-secondary">{description}</Text>
            <BannerSlot
              banner={error ? { variant: 'error', message: error } : null}
              className="pt-4"
            />
            <View className="gap-2.5 pb-2 pt-6">
              <Button
                title={confirmTitle}
                variant="destructive"
                isLoading={isConfirming}
                onPress={onConfirm}
              />
              <Button
                title={cancelTitle}
                variant="secondary"
                disabled={isConfirming}
                onPress={onClose}
              />
            </View>
          </View>
        </TypefaceContext>
      </BottomSheetView>
    </BottomSheetModal>
  );
}
