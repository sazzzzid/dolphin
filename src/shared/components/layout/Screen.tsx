import type { ReactElement, ReactNode } from "react";
import { View } from "react-native";
import type { Edges } from "react-native-safe-area-context";

import { SafeAreaView } from "@/shared/theme/interop";
import { cn } from "@/shared/utils/cn";

type ScreenProps = {
  children?: ReactNode;
  edges?: Edges;
  accessibilityLabel?: string;
  className?: string;
};

export function Screen({
  children,
  edges = ["top", "bottom"],
  accessibilityLabel,
  className,
}: ScreenProps): ReactElement {
  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={edges} className="flex-1">
        <View
          accessibilityLabel={accessibilityLabel}
          className={cn("flex-1", className)}
        >
          {children}
        </View>
      </SafeAreaView>
    </View>
  );
}
