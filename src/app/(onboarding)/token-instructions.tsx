import { router, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { StyleSheet, View } from "react-native";

import { AppIcon, AppText, Button, Card, Screen } from "@/components/ui";
import { institutionById } from "@/constants/institutions";
import { colors, palette, spacing } from "@/constants/theme";

const steps = [
  "Sign in to Canvas in the browser.",
  "Open Account → Settings.",
  "Find Approved Integrations.",
  "Select New Access Token.",
  "Name it “Scalar Prototype.”",
  "Add an expiration date.",
  "Generate and copy the token.",
  "Return to Scalar and paste it.",
  "Remember: Canvas displays the full token only once.",
];

export default function TokenInstructionsScreen() {
  const { institutionId } = useLocalSearchParams<{ institutionId: string }>();
  const institution = institutionById(institutionId);
  if (!institution) return null;
  return (
    <Screen>
      <View style={styles.heading}>
        <AppText variant="title">Create a temporary Canvas token</AppText>
        <AppText style={styles.subtitle}>For private testing with {institution.name}</AppText>
      </View>
      <Card style={styles.warning}>
        <AppIcon name="lock.shield.fill" color={palette.warning} />
        <View style={styles.warningCopy}>
          <AppText variant="label">Preliminary authentication</AppText>
          <AppText variant="caption">Use a short expiration date. Scalar stores the token in this device’s secure credential storage and never sends it to Firebase or the AI service.</AppText>
        </View>
      </Card>
      <Card style={styles.steps}>
        {steps.map((step, index) => (
          <View key={step} style={styles.step}>
            <View style={styles.number}><AppText variant="caption" color={palette.accent}>{index + 1}</AppText></View>
            <AppText style={styles.stepCopy}>{step}</AppText>
          </View>
        ))}
      </Card>
      <Button
        label="Open Canvas Access Token Settings"
        variant="secondary"
        icon="link"
        onPress={() => void WebBrowser.openBrowserAsync(`${institution.canvasBaseUrl}/profile/settings`)}
      />
      <Button
        label="I have copied my token"
        onPress={() => router.push({ pathname: "/(onboarding)/connect", params: { institutionId } })}
      />
      <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
      <AppText variant="caption" style={styles.footer}>Never enter your Canvas password into Scalar.</AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: spacing.sm }, subtitle: { color: colors.secondaryText },
  warning: { flexDirection: "row", gap: spacing.md, backgroundColor: colors.accentSurface },
  warningCopy: { flex: 1, gap: spacing.xs }, steps: { gap: spacing.md },
  step: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  number: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: colors.accentSurface },
  stepCopy: { flex: 1 }, footer: { textAlign: "center" },
});
