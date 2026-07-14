import { router } from "expo-router";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import { InstitutionBadge } from "@/components/institution-badge";
import { SettingsRow } from "@/components/settings-row";
import { AppIcon, AppText, Button, Card, Screen, SectionHeader } from "@/components/ui";
import { colors, palette, spacing } from "@/constants/theme";
import { useAuth } from "@/contexts/auth-context";
import { useConnections } from "@/contexts/connections-context";
import { formatRelativeSync } from "@/utils/format";

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const { connections } = useConnections();
  const initials = user?.displayName.split(" ").map((part) => part[0]).slice(0, 2).join("") ?? "T";
  return (
    <Screen>
      <AppText variant="title">Profile</AppText>
      <Card style={styles.profile}>
        <View style={styles.avatar}><AppText variant="heading" color={palette.white}>{initials}</AppText></View>
        <View style={styles.copy}><AppText variant="heading" numberOfLines={1}>{user?.displayName}</AppText><AppText variant="caption" numberOfLines={1}>{user?.email}</AppText></View>
      </Card>
      <SectionHeader title="Canvas institutions" action="Manage" onAction={() => router.push("/connections")} />
      <Card>
        {connections.map((connection, index) => (
          <Pressable key={connection.institutionId} onPress={() => router.push("/connections")} style={[styles.connection, index > 0 && styles.divider]}>
            <View style={styles.connectionInfo}>
              <InstitutionBadge name={connection.institutionName} />
              <AppText variant="caption" numberOfLines={1}>{formatRelativeSync(connection.lastSuccessfulSync)}</AppText>
            </View>
            <AppIcon name="chevron.right" size={14} color={String(colors.secondaryText)} />
          </Pressable>
        ))}
      </Card>
      <SectionHeader title="Settings" />
      <Card style={styles.settings}>
        <SettingsRow icon="bell.badge.fill" title="Notifications" subtitle="Due dates and reminders" onPress={() => router.push("/settings/notifications")} />
        <View style={styles.settingsDivider} />
        <SettingsRow icon="externaldrive.fill" title="Canvas data" subtitle="Connections, cache, and refresh" onPress={() => router.push("/settings/canvas-data")} />
        <View style={styles.settingsDivider} />
        <SettingsRow icon="circle.lefthalf.filled" title="Appearance" subtitle="System display preferences" onPress={() => router.push("/settings/appearance")} />
        <View style={styles.settingsDivider} />
        <SettingsRow icon="hand.raised.fill" title="Privacy" subtitle="Tokens and AI metadata" onPress={() => router.push("/settings/privacy")} />
        <View style={styles.settingsDivider} />
        <SettingsRow icon="doc.text.fill" title="Legal & support" subtitle="Privacy policy, terms, and help" onPress={() => router.push("/settings/legal")} />
        <View style={styles.settingsDivider} />
        <SettingsRow icon="person.2.fill" title="Sign-in methods" subtitle="Email, Google, Apple, and phone" onPress={() => router.push("/settings/sign-in-methods")} />
        <View style={styles.settingsDivider} />
        <SettingsRow icon="trash.fill" title="Delete Scalar account" destructive onPress={() => router.push("/settings/delete-account")} />
      </Card>
      <Button
        label="Sign out"
        variant="danger"
        onPress={() => Alert.alert("Sign out of Scalar?", "Canvas tokens remain securely on this device until you disconnect or delete the account.", [
          { text: "Cancel", style: "cancel" },
          { text: "Sign out", style: "destructive", onPress: () => void signOut().then(() => router.replace("/(auth)/sign-in")) },
        ])}
      />
      <AppText variant="caption" style={styles.footer}>Scalar · Preliminary build 0.1.0</AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: "row", alignItems: "center", gap: spacing.md }, avatar: { width: 58, height: 58, borderRadius: 29, backgroundColor: palette.accent, alignItems: "center", justifyContent: "center" },
  copy: { flex: 1, minWidth: 0, gap: 2 }, connection: { minHeight: 68, flexDirection: "row", alignItems: "center", gap: spacing.md },
  connectionInfo: { flex: 1, minWidth: 0, gap: spacing.xs },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }, footer: { textAlign: "center" },
  settings: { paddingVertical: 0 },
  settingsDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 46 },
});
