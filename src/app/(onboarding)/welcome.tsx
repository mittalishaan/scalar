import { router } from "expo-router";
import { Platform, StyleSheet, View } from "react-native";

import { AppIcon, AppText, Button, Card, Screen } from "@/components/ui";
import { colors, palette, radii, spacing } from "@/constants/theme";
import { useConnections } from "@/contexts/connections-context";

const benefits = [
  ["book.closed.fill", "All your courses", "See multiple Canvas institutions in one calm view."],
  ["checklist", "The week ahead", "Keep assignments, submissions, and due dates together."],
  ["lock.shield.fill", "Device-local tokens", "Prototype Canvas tokens remain in this device’s secure storage."],
] as const;

export default function WelcomeScreen() {
  const { reload } = useConnections();
  const isWeb = Platform.OS === "web";
  const checkCloudSync = async () => {
    await reload();
    router.replace("/");
  };
  return (
    <Screen contentContainerStyle={styles.content}>
      <View style={styles.wordmark}><View style={styles.mark}><AppText style={styles.markText}>S</AppText></View><AppText variant="heading">Scalar</AppText></View>
      <View style={styles.hero}>
        <AppText variant="hero">One clear view of Canvas.</AppText>
        <AppText style={styles.subtitle}>A clean, unified Canvas grade and assignment tracker for students.</AppText>
      </View>
      <Card style={styles.benefits}>
        {benefits.map(([icon, title, copy], index) => (
          <View key={title} style={[styles.benefit, index > 0 && styles.divider]}>
            <View style={styles.icon}><AppIcon name={icon} /></View>
            <View style={styles.copy}><AppText variant="label">{title}</AppText><AppText variant="caption">{copy}</AppText></View>
          </View>
        ))}
      </Card>
      <View style={styles.notice}>
        <AppText variant="label">Prototype connection method</AppText>
        <AppText variant="caption">{isWeb
          ? "Connect Canvas securely in Scalar on your iPhone, then sign in here with the same Scalar account to view the synced dashboard."
          : "This preliminary build uses personal access tokens. Scalar never asks for or stores your Canvas password."}</AppText>
      </View>
      <Button
        label={isWeb ? "Check for synced Canvas data" : "Connect a Canvas account"}
        onPress={() => isWeb ? void checkCloudSync() : router.push("/(onboarding)/institutions")}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { maxWidth: 560, width: Platform.OS === "web" ? undefined : "100%", alignSelf: "center", paddingTop: spacing.xl },
  wordmark: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  mark: { width: 34, height: 34, borderRadius: radii.sm, backgroundColor: palette.accent, alignItems: "center", justifyContent: "center" },
  markText: { color: palette.white, fontWeight: "800", fontSize: 20 },
  hero: { gap: spacing.md, marginTop: spacing.xl },
  subtitle: { color: colors.secondaryText, fontSize: 18, lineHeight: 27 },
  benefits: { paddingVertical: spacing.sm },
  benefit: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  icon: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: colors.accentSurface },
  copy: { flex: 1, gap: 2 },
  notice: { padding: spacing.lg, gap: spacing.xs, borderRadius: radii.md, backgroundColor: colors.accentSurface },
});
