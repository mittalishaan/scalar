import { Link, router } from "expo-router";
import * as AppleAuthentication from "expo-apple-authentication";
import { useEffect, useState } from "react";
import { Alert, Platform, StyleSheet, useColorScheme, View } from "react-native";

import { AuthShell } from "@/components/auth-shell";
import { AppText, Button, TextField } from "@/components/ui";
import { colors, spacing } from "@/constants/theme";
import { useAuth } from "@/contexts/auth-context";

export default function SignInScreen() {
  const auth = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const colorScheme = useColorScheme();

  useEffect(() => {
    if (auth.user) router.replace("/");
  }, [auth.user]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
      router.replace("/");
    } catch (error) {
      Alert.alert("Couldn’t sign in to Scalar", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setBusy(true);
    try {
      await auth.resendVerification(email, password);
      Alert.alert(
        "Verification email sent",
        "Check your inbox, Spam, and Promotions folders. The message may take a few minutes to arrive.",
      );
    } catch (error) {
      Alert.alert("Couldn’t resend verification email", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(false);
    }
  };

  const continueWithApple = async () => {
    if (!auth.configured) {
      Alert.alert("Apple sign-in unavailable", "Add the Scalar Firebase configuration before using Apple sign-in.");
      return;
    }
    setBusy(true);
    try {
      await auth.signInWithApple();
      router.replace("/");
    } catch (error) {
      if (error instanceof Error && error.message === "Apple sign-in was canceled.") return;
      Alert.alert("Couldn’t continue with Apple", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(false);
    }
  };

  const continueWithGoogle = async () => {
    if (!auth.configured) {
      Alert.alert("Google sign-in unavailable", "Add the Scalar Firebase configuration before using Google sign-in.");
      return;
    }
    setBusy(true);
    try {
      await auth.signInWithGoogle();
      router.replace("/");
    } catch (error) {
      if (error instanceof Error && error.message === "Google sign-in was canceled.") return;
      Alert.alert("Couldn’t continue with Google", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Welcome to Scalar" subtitle="Sign in to keep the same Scalar account across iPhone, web, and your other devices.">
      {!auth.configured ? (
        <View style={styles.configurationWarning}>
          <AppText variant="label">Firebase setup required</AppText>
          <AppText variant="caption">This build has no Scalar Firebase project configuration, so email sign-in and account creation are unavailable.</AppText>
        </View>
      ) : null}
      <View style={styles.providerStack}>
        <Button
          label="Continue with Google"
          icon="g.circle.fill"
          variant="secondary"
          disabled={busy}
          onPress={() => void continueWithGoogle()}
        />
        {Platform.OS === "ios" ? (
          <View pointerEvents={busy ? "none" : "auto"} style={busy && styles.disabledProvider}>
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
              buttonStyle={colorScheme === "dark"
                ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
              cornerRadius={14}
              style={styles.appleButton}
              onPress={() => void continueWithApple()}
            />
          </View>
        ) : (
          <Button
            label="Continue with Apple"
            icon="apple.logo"
            variant="secondary"
            disabled={Platform.OS !== "web" || busy}
            onPress={() => void continueWithApple()}
          />
        )}
        <Button
          label="Continue with phone"
          icon="phone.fill"
          variant="secondary"
          disabled={busy}
          onPress={() => router.push("/(auth)/phone")}
        />
      </View>
      <View style={styles.orRow}><View style={styles.orLine} /><AppText variant="caption">OR USE EMAIL</AppText><View style={styles.orLine} /></View>
      <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" />
      <TextField label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" />
      <Link href="/(auth)/reset-password" style={styles.link}>Forgot password?</Link>
      <Button label="Continue with email" loading={busy} disabled={!auth.configured || !email || !password} onPress={() => void run(() => auth.signIn(email, password))} />
      {auth.configured ? (
        <Button
          label="Resend verification email"
          variant="ghost"
          disabled={busy || !email || !password}
          onPress={() => void resend()}
        />
      ) : null}
      {Platform.OS !== "web" ? (
        <>
          <View style={styles.orRow}><View style={styles.orLine} /><AppText variant="caption">OR</AppText><View style={styles.orLine} /></View>
          <Button label="Continue without email" variant="secondary" onPress={() => { auth.enterLocalTesting(); router.replace("/"); }} />
        </>
      ) : null}
      {auth.configured ? <AppText style={styles.center}>Need a Scalar account? <Link href="/(auth)/sign-up" style={styles.link}>Create one</Link></AppText> : null}
      <AppText variant="caption" style={styles.legal}>Your Scalar account is separate from Canvas. Scalar never asks for your college password.</AppText>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  link: { color: "#5263E8", fontWeight: "600" },
  center: { textAlign: "center" },
  orRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  orLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  providerStack: { gap: spacing.md },
  appleButton: { width: "100%", height: 52 },
  disabledProvider: { opacity: 0.45 },
  configurationWarning: { gap: spacing.xs, padding: spacing.md, borderRadius: 14, backgroundColor: colors.accentSurface },
  legal: { textAlign: "center", marginTop: spacing.sm },
});
