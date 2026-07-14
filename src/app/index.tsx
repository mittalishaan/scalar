import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { palette } from "@/constants/theme";
import { useAuth } from "@/contexts/auth-context";
import { useConnections } from "@/contexts/connections-context";
import { canvasDataMode } from "@/lib/canvas/provider";

export default function SplashScreen() {
  const { user, loading: authLoading } = useAuth();
  const { connections, loading: connectionsLoading } = useConnections();
  const [startupDeadlineReached, setStartupDeadlineReached] = useState(false);
  const [minimumSplashElapsed, setMinimumSplashElapsed] = useState(false);

  useEffect(() => {
    const deadline = setTimeout(() => setStartupDeadlineReached(true), 7_000);
    const minimum = setTimeout(() => setMinimumSplashElapsed(true), 520);
    return () => { clearTimeout(deadline); clearTimeout(minimum); };
  }, []);

  const ready = startupDeadlineReached || (!authLoading && !connectionsLoading);
  if (minimumSplashElapsed && ready) {
    if (!user) return <Redirect href="/(auth)/sign-in" />;
    if (canvasDataMode() !== "mock" && connections.length === 0) return <Redirect href="/(onboarding)/welcome" />;
    return <Redirect href="/(tabs)/courses" />;
  }

  return (
    <View style={styles.container} accessibilityLabel="Scalar is loading">
      <View style={styles.mark}><AppText style={styles.t}>T</AppText></View>
      <AppText variant="title">Scalar</AppText>
      <AppText variant="caption">Your Canvas work, clearly in view.</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F4F5F7", gap: 12 },
  mark: { width: 68, height: 68, borderRadius: 21, backgroundColor: palette.accent, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  t: { color: palette.white, fontSize: 38, fontWeight: "800", lineHeight: 44 },
});
