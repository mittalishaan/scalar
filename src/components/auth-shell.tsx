import { Platform, StyleSheet, View } from "react-native";

import { AppText, Screen } from "@/components/ui";
import { palette, radii, spacing } from "@/constants/theme";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <Screen contentContainerStyle={styles.content}>
      <View style={styles.wordmark}>
        <View style={styles.mark}><AppText style={styles.markText}>S</AppText></View>
        <AppText variant="heading">Scalar</AppText>
      </View>
      <View style={styles.heading}>
        <AppText variant="title">{title}</AppText>
        <AppText style={styles.subtitle}>{subtitle}</AppText>
      </View>
      {children}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.huge, maxWidth: 520, width: Platform.OS === "web" ? undefined : "100%", alignSelf: "center" },
  wordmark: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  mark: { width: 34, height: 34, borderRadius: radii.sm, backgroundColor: palette.accent, alignItems: "center", justifyContent: "center" },
  markText: { color: palette.white, fontWeight: "800", fontSize: 20 },
  heading: { gap: spacing.sm, marginTop: spacing.xl },
  subtitle: { color: "#68707D" },
});
