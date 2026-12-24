import "react-native-gesture-handler";
import "../../global.css";

import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import type { ReactElement } from "react";
import { useEffect } from "react";

import { AppProviders } from "@/providers";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout(): ReactElement {
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  return (
    <AppProviders>
      <Stack screenOptions={{ headerShown: false }} />
    </AppProviders>
  );
}
