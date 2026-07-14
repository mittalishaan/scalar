import { router } from "expo-router";
import { Platform, Pressable, StyleSheet, View } from "react-native";

import { InstitutionBadge } from "@/components/institution-badge";
import { AppIcon, AppText, Button, Card, Screen } from "@/components/ui";
import { colors, spacing } from "@/constants/theme";
import { supportedInstitutions } from "@/constants/institutions";

export default function InstitutionSelectorScreen() {
  if (Platform.OS === "web") {
    return (
      <Screen contentContainerStyle={styles.webContent}>
        <View style={styles.heading}>
          <AppText variant="title">Connect Canvas on your iPhone</AppText>
          <AppText style={styles.subtitle}>Scalar does not store Canvas personal access tokens in a browser. Connect an institution in the iPhone app, then sign in here with the same Scalar account.</AppText>
        </View>
        <Card style={styles.future}>
          <View style={styles.futureCopy}>
            <AppText variant="label">Why mobile first?</AppText>
            <AppText variant="caption">The preliminary connection uses operating-system secure credential storage. Browser-based Canvas connection will be enabled after Scalar receives an OAuth developer key.</AppText>
          </View>
        </Card>
        <Button label="Back to grades" onPress={() => router.replace("/(tabs)/courses")} />
      </Screen>
    );
  }
  return (
    <Screen>
      <View style={styles.heading}>
        <AppText variant="title">Choose your Canvas institution</AppText>
        <AppText style={styles.subtitle}>Scalar keeps each institution separate while presenting your work together.</AppText>
      </View>
      <View style={styles.list}>
        {supportedInstitutions.map((institution) => (
          <Pressable
            key={institution.id}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: "/(onboarding)/token-instructions", params: { institutionId: institution.id } })}
            style={({ pressed }) => pressed && { opacity: 0.68 }}
          >
            <Card style={styles.row}>
              <InstitutionBadge name={institution.name} />
              <AppIcon name="chevron.right" color={String(colors.secondaryText)} />
            </Card>
          </Pressable>
        ))}
      </View>
      <Card style={styles.future}>
        <View style={styles.futureCopy}>
          <AppText variant="label">Another Canvas institution?</AppText>
          <AppText variant="caption">Custom Canvas domains are represented by the institution model and can be enabled after domain verification and OAuth rollout.</AppText>
        </View>
      </Card>
      <AppText variant="caption" style={styles.safety}>Select only the institution where you normally sign in to Canvas.</AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: spacing.sm, marginBottom: spacing.sm },
  subtitle: { color: colors.secondaryText },
  list: { gap: spacing.md },
  row: { minHeight: 72, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  future: { flexDirection: "row", gap: spacing.md, backgroundColor: colors.accentSurface },
  futureCopy: { flex: 1, gap: spacing.xs },
  safety: { textAlign: "center" },
  webContent: { maxWidth: 640 },
});
