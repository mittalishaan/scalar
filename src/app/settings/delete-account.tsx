import { router } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { AppText, Button, Card, Screen, TextField } from "@/components/ui";
import { colors, spacing } from "@/constants/theme";
import { useAuth } from "@/contexts/auth-context";

export default function DeleteAccountScreen() {
  const { deleteAccount } = useAuth();
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try { await deleteAccount(); router.replace("/(auth)/sign-in"); } catch (error) { Alert.alert("Couldn’t delete account", error instanceof Error ? error.message : "Try again."); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <View style={styles.heading}><AppText variant="title">Delete your Scalar account?</AppText><AppText style={styles.subtitle}>This action cannot be undone.</AppText></View>
      <Card style={styles.warning}>
        <AppText variant="label">What Scalar removes</AppText>
        <AppText>• Your Scalar authentication account</AppText>
        <AppText>• Every locally stored Canvas token for this account</AppText>
        <AppText>• Cached courses, assignments, submissions, and grade snapshots</AppText>
      </Card>
      <AppText variant="caption">This does not delete or change your institution’s Canvas account.</AppText>
      <TextField label="Type DELETE to confirm" value={confirmation} onChangeText={setConfirmation} autoCapitalize="characters" />
      <Button label="Permanently delete account" variant="danger" loading={busy} disabled={confirmation !== "DELETE"} onPress={() => void submit()} />
      <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({ heading: { gap: spacing.sm }, subtitle: { color: colors.secondaryText }, warning: { gap: spacing.md, backgroundColor: colors.accentSurface } });
