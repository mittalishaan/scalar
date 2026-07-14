import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { colors, spacing } from "@/constants/theme";

const identityFor = (name: string): { letters: string; background: string; foreground: string } => {
  const value = name.toLowerCase();
  if (value.includes("west valley")) return { letters: "WVC", background: "#E8F0FE", foreground: "#174EA6" };
  if (value.includes("foothill")) return { letters: "FH", background: "#E5F4EA", foreground: "#176B3A" };
  if (value.includes("san josé") || value.includes("san jose")) return { letters: "SJCC", background: "#FFF1D6", foreground: "#995B00" };
  return { letters: "C", background: "#F0ECFF", foreground: "#5B43A8" };
};

export function InstitutionBadge({ name, compact = false }: { name: string; compact?: boolean }) {
  const identity = identityFor(name);
  return (
    <View style={styles.badge} accessibilityLabel={`Institution: ${name}`}>
      <View style={[styles.mark, { backgroundColor: identity.background }]}>
        <AppText style={[styles.markText, { color: identity.foreground }]}>{identity.letters}</AppText>
      </View>
      {!compact ? <AppText variant="caption" style={styles.label}>{name}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: "row", alignItems: "center", gap: spacing.sm, alignSelf: "flex-start", flexShrink: 1 },
  mark: { minWidth: 28, height: 28, paddingHorizontal: 5, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  markText: { fontSize: 9, fontWeight: "800" },
  label: { flexShrink: 1, color: colors.secondaryText },
});
