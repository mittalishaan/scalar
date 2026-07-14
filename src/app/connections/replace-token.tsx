import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { AppText, Button, Card, Screen, TextField } from "@/components/ui";
import { institutionById } from "@/constants/institutions";
import { colors, spacing } from "@/constants/theme";
import { useConnections } from "@/contexts/connections-context";

export default function ReplaceTokenScreen() {
  const { institutionId } = useLocalSearchParams<{ institutionId: string }>();
  const institution = institutionById(institutionId);
  const { connect } = useConnections();
  const [token, setToken] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!institution) return null;
  const submit = async () => {
    setBusy(true);
    try { await connect(institution, token); setToken(""); router.back(); } catch (error) { Alert.alert("Couldn’t replace token", error instanceof Error ? error.message : "Try again."); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <View style={styles.heading}><AppText variant="title">Replace {institution.name} token</AppText><AppText style={styles.subtitle}>The previous device-local token is replaced only after Canvas validates the new one.</AppText></View>
      <Card style={styles.notice}><AppText variant="label">Temporary prototype authentication</AppText><AppText variant="caption">Scalar never requests your Canvas password or sends this token to Firebase or the AI service.</AppText></Card>
      <TextField label="New personal access token" value={token} onChangeText={setToken} secureTextEntry={!visible} autoCorrect={false} autoComplete="off" />
      <Button label={visible ? "Hide token" : "Show token"} variant="ghost" onPress={() => setVisible((value) => !value)} />
      <Button label="Paste from clipboard" variant="secondary" onPress={() => void Clipboard.getStringAsync().then((value) => setToken(value.trim()))} />
      <Button label="Validate and replace" loading={busy} disabled={!token.trim()} onPress={() => void submit()} />
      <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({ heading: { gap: spacing.sm }, subtitle: { color: colors.secondaryText }, notice: { gap: spacing.xs, backgroundColor: colors.accentSurface } });
