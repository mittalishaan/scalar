import { router } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { AuthShell } from "@/components/auth-shell";
import { AppText, Button, TextField } from "@/components/ui";
import { spacing } from "@/constants/theme";
import { useAuth } from "@/contexts/auth-context";

const normalizePhoneNumber = (value: string) => value.replace(/[\s().-]/g, "");
const isE164PhoneNumber = (value: string) => /^\+[1-9]\d{7,14}$/.test(normalizePhoneNumber(value));

export default function PhoneSignInScreen() {
  const auth = useAuth();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [code, setCode] = useState("");
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const sendCode = async () => {
    setBusy(true);
    try {
      const nextVerificationId = await auth.sendPhoneCode(normalizePhoneNumber(phoneNumber));
      setVerificationId(nextVerificationId);
      Alert.alert("Verification code sent", "Enter the six-digit code sent to your phone.");
    } catch (error) {
      Alert.alert("Couldn’t send a code", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(false);
    }
  };

  const confirmCode = async () => {
    if (!verificationId) return;
    setBusy(true);
    try {
      await auth.confirmPhoneCode(verificationId, code.trim());
      router.replace("/");
    } catch (error) {
      Alert.alert("Couldn’t verify the code", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={verificationId ? "Enter your code" : "Continue with phone"}
      subtitle={verificationId
        ? `Scalar sent a verification code to ${normalizePhoneNumber(phoneNumber)}.`
        : "Use the international format, including the country code."}
    >
      <View nativeID="scalar-recaptcha-container" style={styles.recaptcha} />
      {verificationId ? (
        <>
          <TextField
            label="Verification code"
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            autoComplete="one-time-code"
          />
          <Button label="Verify and continue" loading={busy} disabled={code.trim().length !== 6} onPress={() => void confirmCode()} />
          <Button label="Use a different number" variant="ghost" disabled={busy} onPress={() => { setVerificationId(null); setCode(""); }} />
        </>
      ) : (
        <>
          <TextField
            label="Phone number"
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            keyboardType="phone-pad"
            autoComplete="tel"
            hint="Example: +1 408 555 0123"
          />
          <Button label="Send verification code" loading={busy} disabled={!isE164PhoneNumber(phoneNumber)} onPress={() => void sendCode()} />
        </>
      )}
      <View style={styles.notice}>
        <AppText variant="caption">Standard SMS rates may apply. Firebase uses your number for authentication and abuse prevention.</AppText>
      </View>
      <Button label="Back to sign in" variant="ghost" disabled={busy} onPress={() => router.back()} />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  notice: { paddingVertical: spacing.sm },
  recaptcha: { width: 1, height: 1, overflow: "hidden" },
});
