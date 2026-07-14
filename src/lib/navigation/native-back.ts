import type { NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { router, type Href } from "expo-router";
import { Platform } from "react-native";

const systemBlue = "#007AFF";

export function returnFromScreen(fallback: Href) {
  if (router.canDismiss()) {
    router.dismiss();
    return;
  }

  // Deep links, reloads, and restored routes may not have a previous stack
  // entry. dismissTo replaces the current route when the fallback is absent.
  router.dismissTo(fallback);
}

export function nativeBackOptions(fallback: Href): NativeStackNavigationOptions {
  if (Platform.OS !== "ios") return {};

  return {
    unstable_headerLeftItems: () => [
      {
        type: "button",
        label: "",
        icon: { type: "sfSymbol", name: "chevron.backward" },
        tintColor: systemBlue,
        accessibilityLabel: "Back",
        onPress: () => returnFromScreen(fallback),
      },
    ],
  };
}
