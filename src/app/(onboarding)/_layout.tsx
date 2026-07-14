import { Stack } from "expo-router";

import { nativeBackOptions } from "@/lib/navigation/native-back";

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        animation: "slide_from_right",
        headerBackButtonDisplayMode: "minimal",
        headerShadowVisible: false,
        headerTitle: "",
        headerTintColor: "#007AFF",
        ...nativeBackOptions("/(auth)/sign-in"),
      }}
    >
      <Stack.Screen name="welcome" />
    </Stack>
  );
}
