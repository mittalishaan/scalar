import { Pressable, StyleSheet, View } from "react-native";

import { AppIcon, AppText } from "@/components/ui";
import { colors, palette, spacing } from "@/constants/theme";

export function SettingsRow({
  icon,
  title,
  subtitle,
  destructive = false,
  onPress,
}: {
  icon: string;
  title: string;
  subtitle?: string;
  destructive?: boolean;
  onPress: () => void;
}) {
  const tint = destructive ? palette.danger : palette.accent;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.62 }]}
    >
      <View style={[styles.icon, { backgroundColor: destructive ? "#FCEBEC" : colors.accentSurface }]}>
        <AppIcon name={icon} size={17} color={tint} />
      </View>
      <View style={styles.copy}>
        <AppText variant="label" {...(destructive ? { color: palette.danger } : {})}>{title}</AppText>
        {subtitle ? <AppText variant="caption" numberOfLines={1}>{subtitle}</AppText> : null}
      </View>
      <AppIcon name="chevron.right" size={15} color={String(colors.secondaryText)} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 62, flexDirection: "row", alignItems: "center", gap: spacing.md },
  icon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  copy: { flex: 1, minWidth: 0, gap: 2 },
});
