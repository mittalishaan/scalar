import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { SettingsRow } from "@/components/settings-row";
import { AppText, Card, Screen, SectionHeader } from "@/components/ui";
import { colors, spacing } from "@/constants/theme";

export default function SettingsScreen() {
  return (
    <Screen>
      <View style={styles.heading}>
        <AppText variant="title">Settings</AppText>
        <AppText style={styles.subtitle}>Choose a setting to open it.</AppText>
      </View>
      <Card style={styles.menu}>
        <SettingsRow icon="bell.badge.fill" title="Notifications" subtitle="Due dates and reminders" onPress={() => router.push("/settings/notifications")} />
        <View style={styles.divider} />
        <SettingsRow icon="externaldrive.fill" title="Canvas data" subtitle="Connections, cache, and refresh" onPress={() => router.push("/settings/canvas-data")} />
        <View style={styles.divider} />
        <SettingsRow icon="circle.lefthalf.filled" title="Appearance" subtitle="System display preferences" onPress={() => router.push("/settings/appearance")} />
        <View style={styles.divider} />
        <SettingsRow icon="hand.raised.fill" title="Privacy" subtitle="Tokens and AI metadata" onPress={() => router.push("/settings/privacy")} />
        <View style={styles.divider} />
        <SettingsRow icon="doc.text.fill" title="Legal & support" subtitle="Privacy policy, terms, and help" onPress={() => router.push("/settings/legal")} />
      </Card>
      <SectionHeader title="Account" />
      <Card>
        <SettingsRow icon="person.2.fill" title="Sign-in methods" subtitle="Email, Google, Apple, and phone" onPress={() => router.push("/settings/sign-in-methods")} />
        <View style={styles.divider} />
        <SettingsRow icon="trash.fill" title="Delete Scalar account" destructive onPress={() => router.push("/settings/delete-account")} />
      </Card>
      <AppText variant="caption" style={styles.footer}>Scalar 0.1.0 · Preliminary testing build</AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: spacing.sm }, subtitle: { color: colors.secondaryText },
  menu: { paddingVertical: 0 }, divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 46 },
  footer: { textAlign: "center" },
});
