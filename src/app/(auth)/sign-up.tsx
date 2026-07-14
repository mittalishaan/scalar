import { Link, router } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { AuthShell } from "@/components/auth-shell";
import { AppText, Button, TextField } from "@/components/ui";
import { colors, spacing } from "@/constants/theme";
import { useAuth } from "@/contexts/auth-context";

export default function SignUpScreen() {
  const { configured, enterLocalTesting, signUp } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      await signUp(email, password, name);
      Alert.alert("Check your email", `Scalar sent a verification link to ${email.trim()}. Check Spam and Promotions if it is not in your inbox.`, [
        { text: "OK", onPress: () => router.replace("/(auth)/sign-in") },
      ]);
    } catch (error) {
      Alert.alert("Couldn’t create account", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <AuthShell title="Connect with email" subtitle="Recommended · Keep the same Scalar account across iOS, Android, and macOS.">
      <TextField label="Display name" value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name" />
      <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" />
      <TextField label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" hint="Use at least 8 characters." />
      {!configured ? <AppText variant="caption">Email account creation is unavailable because this build has no Scalar Firebase project configuration.</AppText> : null}
      <Button label="Create account" loading={busy} disabled={!configured || !name || !email || password.length < 8} onPress={() => void submit()} />
      <AppText variant="caption">Scalar will send a verification link to this email.</AppText>
      <AppText style={styles.center}>Already have an account? <Link href="/(auth)/sign-in" style={styles.link}>Sign in</Link></AppText>
      <View style={styles.orRow}><View style={styles.orLine} /><AppText variant="caption">OR</AppText><View style={styles.orLine} /></View>
      <Button label="Continue without email" variant="secondary" onPress={() => { enterLocalTesting(); router.replace("/"); }} />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: "center", marginTop: spacing.sm },
  link: { color: "#5263E8", fontWeight: "600" },
  orRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  orLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
});
