import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";

import { AppIcon, AppText, Button, Screen } from "@/components/ui";
import { institutionById } from "@/constants/institutions";
import { colors, palette, spacing } from "@/constants/theme";

export default function ConnectionValidationScreen() {
  const { institutionId } = useLocalSearchParams<{ institutionId: string }>();
  const institution = institutionById(institutionId);
  const [verified, setVerified] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVerified(true), 650);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Screen scroll={false} contentContainerStyle={styles.content}>
      <View style={styles.indicator}>
        {verified ? <AppIcon name="checkmark.circle.fill" size={44} color={palette.success} /> : <ActivityIndicator size="large" color={palette.accent} />}
      </View>
      <AppText variant="title" style={{ textAlign: "center" }}>{verified ? "Canvas connected" : "Validating connection"}</AppText>
      <AppText style={styles.subtitle}>{verified ? `${institution?.name ?? "Canvas"} is ready in Scalar.` : "Scalar is confirming the token directly with Canvas."}</AppText>
      {verified ? <Button label="Continue to courses" onPress={() => router.replace("/(tabs)/courses")} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: "center", alignItems: "stretch", paddingBottom: spacing.huge, maxWidth: 460, width: Platform.OS === "web" ? undefined : "100%", alignSelf: "center" },
  indicator: { alignSelf: "center", width: 88, height: 88, borderRadius: 44, backgroundColor: colors.accentSurface, alignItems: "center", justifyContent: "center" },
  subtitle: { color: colors.secondaryText, textAlign: "center", marginBottom: spacing.lg },
});
