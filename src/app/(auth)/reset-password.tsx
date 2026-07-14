import { router } from "expo-router";
import { useState } from "react";
import { Alert } from "react-native";

import { AuthShell } from "@/components/auth-shell";
import { Button, TextField } from "@/components/ui";
import { useAuth } from "@/contexts/auth-context";

export default function ResetPasswordScreen() {
  const { configured, sendPasswordReset } = useAuth();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      await sendPasswordReset(email);
      Alert.alert("Reset link sent", "Check your email for a secure Scalar password reset link.", [
        { text: "Done", onPress: () => router.back() },
      ]);
    } catch (error) {
      Alert.alert("Couldn’t send reset link", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <AuthShell title="Reset your password" subtitle="Enter the email associated with your Scalar account.">
      <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" />
      <Button label="Send reset link" loading={busy} disabled={!configured || !email} onPress={() => void submit()} />
      <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
    </AuthShell>
  );
}
