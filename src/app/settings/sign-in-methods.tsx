import { router } from "expo-router";
import * as AppleAuthentication from "expo-apple-authentication";
import { useState } from "react";
import { Alert, Platform, StyleSheet, View } from "react-native";

import { AppText, Button, Card, Screen } from "@/components/ui";
import { colors, spacing } from "@/constants/theme";
import { useAuth } from "@/contexts/auth-context";

export default function SignInMethodsScreen() {
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  const providers = new Set(auth.user?.providers ?? []);

  const connect = async (name: "Google" | "Apple", action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
      Alert.alert(`${name} connected`, `You can now use ${name} to access this Scalar account.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Try again.";
      if (message.endsWith("sign-in was canceled.")) return;
      Alert.alert(`Couldn’t connect ${name}`, message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View style={styles.heading}>
        <AppText variant="title">Sign-in methods</AppText>
        <AppText style={styles.subtitle}>
          Connect more than one method to the same Scalar account. Your Canvas courses stay under one Firebase identity.
        </AppText>
      </View>
      <Card style={styles.card}>
        <AppText variant="label">Email</AppText>
        <AppText variant="caption">
          {providers.has("password") ? auth.user?.email : "Not connected"}
        </AppText>
      </Card>
      <Button
        label={providers.has("google.com") ? "Google connected" : "Connect Google"}
        icon="g.circle.fill"
        variant="secondary"
        disabled={busy || providers.has("google.com")}
        onPress={() => void connect("Google", auth.signInWithGoogle)}
      />
      {Platform.OS === "ios" ? (
        <Button
          label={providers.has("apple.com") ? "Apple connected" : "Connect Apple"}
          icon="apple.logo"
          variant="secondary"
          disabled={busy || providers.has("apple.com")}
          onPress={() => void connect("Apple", auth.signInWithApple)}
        />
      ) : null}
      <Button
        label={providers.has("phone") ? "Phone connected" : "Connect phone"}
        icon="phone.fill"
        variant="secondary"
        disabled={busy || providers.has("phone")}
        onPress={() => router.push("/(auth)/phone")}
      />
      <AppText variant="caption" style={styles.note}>
        If Firebase reports that a credential is already in use, it belongs to another Scalar account and cannot be merged automatically.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: spacing.sm },
  subtitle: { color: colors.secondaryText },
  card: { gap: spacing.xs },
  note: { textAlign: "center", marginTop: spacing.sm },
});
