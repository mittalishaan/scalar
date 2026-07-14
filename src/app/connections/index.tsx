import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { InstitutionBadge } from "@/components/institution-badge";
import { AppText, Button, Card, EmptyState, Screen } from "@/components/ui";
import { colors, spacing } from "@/constants/theme";
import { useConnections } from "@/contexts/connections-context";
import { canvasDataMode } from "@/lib/canvas/provider";
import { formatRelativeSync } from "@/utils/format";

export default function ConnectionsScreen() {
  const { connections, disconnect, refresh, deleteCachedData } = useConnections();
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (id: string, action: () => Promise<void>) => {
    setBusy(id);
    try { await action(); } catch (error) { Alert.alert("Canvas connection", error instanceof Error ? error.message : "Try again."); } finally { setBusy(null); }
  };
  return (
    <Screen>
      <View style={styles.heading}><AppText variant="title">Canvas connections</AppText><AppText style={styles.subtitle}>Course and assignment snapshots sync across your signed-in devices. Canvas tokens remain in each device’s secure credential storage, so a new device must reconnect before it can refresh Canvas.</AppText></View>
      {canvasDataMode() === "mock" ? <Card style={styles.prototype}><AppText variant="label">Scalar preview</AppText><AppText variant="caption">These connections use mock data and do not contain access tokens.</AppText></Card> : null}
      {connections.length ? connections.map((connection) => (
        <Card key={connection.institutionId} style={styles.connection}>
          <InstitutionBadge name={connection.institutionName} />
          <View style={styles.meta}><AppText variant="label">{connection.canvasUserName ?? "Canvas student"}</AppText><AppText variant="caption">{formatRelativeSync(connection.lastSuccessfulSync)}</AppText></View>
          <View style={styles.actions}>
            <Button label="Refresh" variant="secondary" loading={busy === `refresh-${connection.institutionId}`} onPress={() => void run(`refresh-${connection.institutionId}`, () => refresh(connection.institutionId))} />
            <Button label="Replace token" variant="ghost" onPress={() => router.push({ pathname: "/connections/replace-token", params: { institutionId: connection.institutionId } })} />
            <Button label="Open Canvas" variant="ghost" onPress={() => void WebBrowser.openBrowserAsync(connection.canvasBaseUrl)} />
            <Button label="Delete locally cached data" variant="ghost" onPress={() => Alert.alert("Delete cached data?", "Scalar will retain the secure Canvas token but remove cached courses, assignments, and grade snapshots for this institution.", [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: () => void run(`cache-${connection.institutionId}`, () => deleteCachedData(connection.institutionId)) }])} />
            <Button label="Disconnect" variant="danger" onPress={() => Alert.alert(`Disconnect ${connection.institutionName} Canvas?`, "This removes the locally stored access token and stops future synchronization.", [{ text: "Cancel", style: "cancel" }, { text: "Disconnect", style: "destructive", onPress: () => void run(`disconnect-${connection.institutionId}`, () => disconnect(connection.institutionId)) }])} />
          </View>
        </Card>
      )) : <EmptyState icon="link" title="No Canvas connections" message="Connect an institution to see its courses in Scalar." />}
      <Button label="Add Canvas institution" onPress={() => router.push("/(onboarding)/institutions")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: spacing.sm }, subtitle: { color: colors.secondaryText }, prototype: { backgroundColor: colors.accentSurface, gap: spacing.xs },
  connection: { gap: spacing.md }, meta: { gap: spacing.xs }, actions: { gap: spacing.sm },
});
