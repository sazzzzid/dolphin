import { Image as ExpoImage } from "expo-image";
import { cssInterop } from "nativewind";
import { GestureHandlerRootView as GestureRoot } from "react-native-gesture-handler";
import { SafeAreaView as SafeArea } from "react-native-safe-area-context";

export const Image = cssInterop(ExpoImage, { className: "style" });

export const GestureHandlerRootView = cssInterop(GestureRoot, {
  className: "style",
});

export const SafeAreaView = cssInterop(SafeArea, { className: "style" });
