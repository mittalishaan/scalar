import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DarkTheme, DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { AuthProvider } from "@/contexts/auth-context";
import { ConnectionsProvider } from "@/contexts/connections-context";
import { nativeBackOptions } from "@/lib/navigation/native-back";

export const unstable_settings = {
  initialRouteName: "index",
};

export default function RootLayout() {
  const scheme = useColorScheme();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, gcTime: 1000 * 60 * 60 * 24 },
          mutations: { retry: 0 },
        },
      }),
  );
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={scheme === "dark" ? DarkTheme : DefaultTheme}>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <ConnectionsProvider>
              <Stack
                screenOptions={{
                  headerBackButtonDisplayMode: "minimal",
                  headerShadowVisible: false,
                  headerTitleAlign: "center",
                  headerTintColor: "#007AFF",
                }}
              >
                <Stack.Screen name="index" options={{ headerShown: false, title: "Scalar" }} />
                <Stack.Screen name="(auth)" options={{ headerShown: false }} />
                <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="course/[courseId]" options={{ title: "Course", ...nativeBackOptions("/(tabs)/courses") }} />
                <Stack.Screen name="assignment/[assignmentId]" options={{ title: "Assignment", ...nativeBackOptions("/(tabs)/assignments") }} />
                <Stack.Screen
                  name="calculator/[courseId]"
                  options={{
                    title: "Final grade calculator",
                    presentation: "formSheet",
                    sheetGrabberVisible: true,
                    ...nativeBackOptions("/(tabs)/courses"),
                  }}
                />
                <Stack.Screen name="connections/index" options={{ title: "Canvas connections", ...nativeBackOptions("/(tabs)/profile") }} />
                <Stack.Screen name="connections/replace-token" options={{ title: "Replace token", presentation: "modal", ...nativeBackOptions("/connections") }} />
                <Stack.Screen name="settings/index" options={{ title: "Settings", ...nativeBackOptions("/(tabs)/profile") }} />
                <Stack.Screen name="settings/notifications" options={{ title: "Notifications", presentation: "formSheet", sheetGrabberVisible: true, ...nativeBackOptions("/(tabs)/profile") }} />
                <Stack.Screen name="settings/canvas-data" options={{ title: "Canvas data", presentation: "formSheet", sheetGrabberVisible: true, ...nativeBackOptions("/(tabs)/profile") }} />
                <Stack.Screen name="settings/privacy" options={{ title: "Privacy", presentation: "formSheet", sheetGrabberVisible: true, ...nativeBackOptions("/(tabs)/profile") }} />
                <Stack.Screen name="settings/legal" options={{ title: "Legal & support", presentation: "formSheet", sheetGrabberVisible: true, ...nativeBackOptions("/(tabs)/profile") }} />
                <Stack.Screen name="settings/appearance" options={{ title: "Appearance", presentation: "formSheet", sheetGrabberVisible: true, ...nativeBackOptions("/(tabs)/profile") }} />
                <Stack.Screen name="settings/delete-account" options={{ title: "Delete account", presentation: "modal", ...nativeBackOptions("/(tabs)/profile") }} />
                <Stack.Screen name="error" options={{ title: "Something went wrong", presentation: "modal", ...nativeBackOptions("/(tabs)/courses") }} />
              </Stack>
              <StatusBar style="auto" />
            </ConnectionsProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
