import { Alert, Linking, Pressable, StyleSheet, View } from "react-native";

import { AppIcon, AppText, Card, Screen, SectionHeader } from "@/components/ui";
import { privacyPolicyUpdatedAt, supportEmail } from "@/constants/legal";
import { colors, palette, spacing } from "@/constants/theme";

export default function LegalScreen() {
  const openSupportEmail = async () => {
    const url = `mailto:${supportEmail}?subject=${encodeURIComponent("Scalar support")}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        Alert.alert("No email app available", `Email Scalar support at ${supportEmail}.`);
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert("Couldn’t open your email app", `Email Scalar support at ${supportEmail}.`);
    }
  };

  return (
    <Screen>
      <View style={styles.heading}>
        <AppText variant="title">Legal & support</AppText>
        <AppText style={styles.subtitle}>How Scalar handles your academic data.</AppText>
      </View>
      <SectionHeader title="Privacy policy" />
      <Card style={styles.card}>
        <AppText variant="caption">Last updated {privacyPolicyUpdatedAt}</AppText>
        <AppText variant="label">What Scalar collects</AppText>
        <AppText>Scalar stores the account information you choose to provide, your connected Canvas institution details, and the course, assignment, grade, and submission data needed to show your academic dashboard.</AppText>
        <AppText variant="label">Canvas credentials</AppText>
        <AppText>Canvas personal access tokens stay in operating-system secure storage on your device. They are sent only to the Canvas institution you connected and are never included in Firebase sync data.</AppText>
        <AppText variant="label">Cloud sync</AppText>
        <AppText>When you sign in, normalized academic snapshots may sync through Firebase so your own signed-in devices can show the same information. Access is limited to your Scalar account.</AppText>
        <AppText variant="label">AI enrichment</AppText>
        <AppText>When enabled, AI enrichment receives course names, course codes, and assignment names only. It does not receive Canvas tokens, assignment descriptions, scores, grades, or submissions.</AppText>
        <AppText variant="label">Your choices</AppText>
        <AppText>You can disconnect a Canvas institution, sign out, or delete your Scalar account. Deleting the account removes cloud-synced Scalar data; disconnecting removes the associated local Canvas credential.</AppText>
      </Card>
      <SectionHeader title="Terms of use" />
      <Card style={styles.card}>
        <AppText>Scalar is a personal academic-tracking tool. Canvas remains the source of truth for coursework and grades. Verify important deadlines and grades in Canvas, and do not use Scalar as the sole basis for academic decisions.</AppText>
        <AppText>Use Scalar only with accounts and institutions you are authorized to access. Do not share Canvas tokens. The app is provided as-is while it is in preliminary testing.</AppText>
      </Card>
      <SectionHeader title="Support" />
      <Card style={styles.card}>
        <AppText variant="label">Support email</AppText>
        <AppText>{supportEmail}</AppText>
        <Pressable accessibilityRole="link" onPress={() => void openSupportEmail()} style={styles.supportLink}>
          <AppIcon name="envelope.fill" size={16} color={palette.accent} />
          <AppText variant="label" color={palette.accent}>Email Scalar support</AppText>
        </Pressable>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: spacing.sm },
  subtitle: { color: colors.secondaryText },
  card: { gap: spacing.md },
  supportLink: { flexDirection: "row", alignItems: "center", gap: spacing.sm, alignSelf: "flex-start" },
});
