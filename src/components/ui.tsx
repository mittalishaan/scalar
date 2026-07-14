import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { SymbolView, type SymbolWeight } from "expo-symbols";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type ScrollViewProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
  type ViewProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useEffect, useState, type ComponentProps } from "react";

import { colors, palette, radii, spacing } from "@/constants/theme";

type TextVariant = "hero" | "title" | "heading" | "body" | "caption" | "label";

export function AppText({
  variant = "body",
  color,
  style,
  ...props
}: TextProps & { variant?: TextVariant; color?: string }) {
  return (
    <Text
      allowFontScaling
      {...props}
      style={[styles.text, textVariants[variant], color ? { color } : null, style]}
    />
  );
}

export function Screen({
  children,
  scroll = true,
  contentContainerStyle,
  ...props
}: ScrollViewProps & { scroll?: boolean }) {
  if (!scroll) {
    if (Platform.OS === "web") {
      return (
        <SafeAreaView style={styles.screen} edges={["top"]}>
          <View style={styles.webStaticOuter}>
            <View style={[styles.webContentFrame, contentContainerStyle]}>{children}</View>
          </View>
        </SafeAreaView>
      );
    }
    return (
      <SafeAreaView style={styles.screen} edges={["top"]}>
        <View style={[styles.screenContent, contentContainerStyle]}>{children}</View>
      </SafeAreaView>
    );
  }
  if (Platform.OS === "web") {
    return (
      <SafeAreaView style={styles.screen} edges={["top"]}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          {...props}
          contentContainerStyle={styles.webScrollOuter}
        >
          <View style={[styles.webContentFrame, contentContainerStyle]}>{children}</View>
        </ScrollView>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        {...props}
        contentContainerStyle={[styles.screenContent, contentContainerStyle]}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ style, ...props }: ViewProps) {
  return <View {...props} style={[styles.card, style]} />;
}

export function AppIcon({
  name,
  size = 20,
  color = palette.accent,
  weight = "regular",
}: {
  name: string;
  size?: number;
  color?: string;
  weight?: SymbolWeight;
}) {
  if (Platform.OS === "ios") {
    return <SymbolView name={name as never} size={size} tintColor={color} weight={weight} />;
  }
  type AndroidIconName = ComponentProps<typeof MaterialCommunityIcons>["name"];
  const androidIcon: Record<string, AndroidIconName> = {
    "book.closed.fill": "book",
    checklist: "format-list-checks",
    "person.crop.circle.fill": "account-circle",
    "person.crop.circle": "account-circle-outline",
    "chevron.right": "chevron-right",
    "chevron.left": "chevron-left",
    "arrow.clockwise": "refresh",
    "exclamationmark.triangle.fill": "alert",
    "wifi.slash": "wifi-off",
    calendar: "calendar",
    "lock.shield.fill": "shield-lock",
    link: "link",
    "doc.text.fill": "file-document",
    "questionmark.circle.fill": "help-circle",
    "checkmark.circle.fill": "check-circle",
    "house.fill": "home",
    pencil: "pencil",
    "hammer.fill": "hammer",
    "flask.fill": "flask",
    "bubble.left.and.bubble.right.fill": "forum",
    "book.fill": "book-open-page-variant",
    "pencil.and.scribble": "fountain-pen-tip",
    "person.2.fill": "presentation",
    "tray.full.fill": "tray-full",
    function: "function-variant",
    atom: "atom",
    "leaf.fill": "leaf",
    "chevron.left.forwardslash.chevron.right": "code-tags",
    textformat: "format-text",
    "person.3.fill": "account-group",
    "chart.line.uptrend.xyaxis": "chart-line",
    "paintbrush.fill": "palette",
    "graduationcap.fill": "school",
    "square.grid.3x3.fill": "view-grid",
    "rectangle.portrait.and.arrow.right": "logout",
    "ellipsis.circle": "dots-horizontal-circle",
    "g.circle.fill": "google",
    "phone.fill": "phone",
    "envelope.fill": "email",
    "apple.logo": "apple",
    "bell.badge.fill": "bell-badge",
    "externaldrive.fill": "database",
    "circle.lefthalf.filled": "theme-light-dark",
    "hand.raised.fill": "shield-account",
    "trash.fill": "delete",
  };
  const iconName = androidIcon[name] ?? "help-circle-outline";
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <MaterialCommunityIcons name={iconName} size={size} color={color} />
    </View>
  );
}

interface ButtonProps extends Omit<PressableProps, "children" | "style"> {
  label: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  loading?: boolean;
  icon?: string;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, variant = "primary", loading, icon, disabled, style, ...props }: ButtonProps) {
  const foreground = variant === "primary" ? palette.white : variant === "danger" ? palette.danger : palette.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      {...props}
      style={({ pressed }) => [
        styles.button,
        buttonVariants[variant],
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={foreground} />
      ) : (
        <>
          {icon ? <AppIcon name={icon} size={17} color={foreground} /> : null}
          <AppText variant="label" style={{ color: foreground }}>
            {label}
          </AppText>
        </>
      )}
    </Pressable>
  );
}

export function TextField({ label, hint, style, ...props }: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={styles.fieldGroup}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={palette.muted}
        autoCapitalize="none"
        {...props}
        style={[styles.field, style]}
      />
      {hint ? <AppText variant="caption">{hint}</AppText> : null}
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
    >
      <AppText variant="caption" style={selected ? styles.chipTextSelected : undefined}>
        {label}
      </AppText>
    </Pressable>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <AppText variant="heading">{title}</AppText>
      {action ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={10}>
          <AppText variant="label" color={palette.accent}>
            {action}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function StatusBanner({ status }: { status: "up-to-date" | "refreshing" | "offline" | "partial" | "connection-expired" }) {
  // A failed remote refresh does not prove that the device itself is offline.
  // Saved data remains usable, so only actionable or in-progress states render.
  if (status === "up-to-date" || status === "offline") return null;
  const copyByStatus = {
    refreshing: ["arrow.clockwise", "Refreshing Canvas data…"],
    partial: ["exclamationmark.triangle.fill", "Using saved grades for some Canvas connections"],
    "connection-expired": ["lock.shield.fill", "A Canvas connection needs a new token"],
  } as const;
  const copy = copyByStatus[status];
  return (
    <View accessibilityRole="alert" style={styles.statusBanner}>
      <AppIcon name={copy[0]} size={16} color={palette.warning} />
      <AppText variant="caption">{copy[1]}</AppText>
    </View>
  );
}

export function EmptyState({ icon, title, message, action, onAction }: {
  icon: string;
  title: string;
  message: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <AppIcon name={icon} size={28} />
      </View>
      <AppText variant="heading" style={{ textAlign: "center" }}>{title}</AppText>
      <AppText style={styles.emptyMessage}>{message}</AppText>
      {action ? <Button label={action} variant="secondary" onPress={onAction} /> : null}
    </View>
  );
}

export function GlassPanel({ children, style }: ViewProps) {
  const [reduceTransparency, setReduceTransparency] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceTransparencyEnabled().then(setReduceTransparency);
    const subscription = AccessibilityInfo.addEventListener("reduceTransparencyChanged", setReduceTransparency);
    return () => subscription.remove();
  }, []);
  const canUseGlass =
    Platform.OS === "ios" &&
    !reduceTransparency &&
    isLiquidGlassAvailable() &&
    isGlassEffectAPIAvailable();
  if (canUseGlass) {
    return (
      <GlassView glassEffectStyle="regular" style={[styles.glassPanel, style]}>
        {children}
      </GlassView>
    );
  }
  return <View style={[styles.glassFallback, style]}>{children}</View>;
}

const textVariants = StyleSheet.create({
  hero: { fontSize: 38, lineHeight: 44, fontWeight: "800", letterSpacing: -1.2 },
  title: { fontSize: 30, lineHeight: 36, fontWeight: "700", letterSpacing: -0.7 },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: "700", letterSpacing: -0.15 },
  body: { fontSize: 16, lineHeight: 23, fontWeight: "400" },
  caption: { fontSize: 13, lineHeight: 18, color: colors.secondaryText },
  label: { fontSize: 15, lineHeight: 20, fontWeight: "600" },
});

const buttonVariants = StyleSheet.create({
  primary: { backgroundColor: palette.accent, borderColor: palette.accent },
  secondary: { backgroundColor: colors.accentSurface, borderColor: "transparent" },
  ghost: { backgroundColor: "transparent", borderColor: "transparent" },
  danger: { backgroundColor: "transparent", borderColor: "transparent" },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  screenContent: {
    paddingHorizontal: Platform.OS === "android" ? spacing.lg : spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: 120,
    gap: spacing.lg,
  },
  webScrollOuter: { paddingTop: spacing.lg, paddingBottom: spacing.huge },
  webStaticOuter: { flex: 1, paddingTop: spacing.lg, paddingBottom: spacing.lg },
  webContentFrame: {
    width: "calc(100% - 48px)" as never,
    maxWidth: 1120,
    alignSelf: "center",
    gap: spacing.lg,
  },
  text: { color: colors.text },
  card: {
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
  },
  button: {
    minHeight: Platform.OS === "ios" ? 44 : 50,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.72, transform: [{ scale: 0.99 }] },
  fieldGroup: { gap: spacing.sm },
  field: {
    minHeight: 52,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: spacing.lg,
  },
  chip: {
    minHeight: 34,
    paddingHorizontal: 13,
    borderRadius: radii.pill,
    borderColor: colors.border,
    borderWidth: 1,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  chipSelected: { backgroundColor: palette.accent, borderColor: palette.accent },
  chipTextSelected: { color: palette.white, fontWeight: "600" },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.sm },
  statusBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  empty: { alignItems: "center", gap: spacing.md, paddingVertical: spacing.huge, paddingHorizontal: spacing.xl },
  emptyIcon: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.accentSurface, alignItems: "center", justifyContent: "center" },
  emptyMessage: { color: colors.secondaryText, textAlign: "center", maxWidth: 320 },
  glassPanel: { borderRadius: radii.xl, overflow: "hidden", padding: spacing.lg },
  glassFallback: {
    borderRadius: radii.xl,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
