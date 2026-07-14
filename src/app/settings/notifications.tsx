import { useState } from "react";
import { StyleSheet, Switch, View } from "react-native";

import { AppText, Card, Screen } from "@/components/ui";
import { colors, palette, spacing } from "@/constants/theme";

function ToggleRow({ title, subtitle, value, onChange }: { title: string; subtitle: string; value: boolean; onChange: (value: boolean) => void }) {
  return <View style={styles.row}><View style={styles.copy}><AppText variant="label">{title}</AppText><AppText variant="caption">{subtitle}</AppText></View><Switch value={value} onValueChange={onChange} trackColor={{ true: palette.accent }} /></View>;
}

export default function NotificationSettingsScreen() {
  const [dueSoon, setDueSoon] = useState(true);
  const [missing, setMissing] = useState(true);
  const [grades, setGrades] = useState(false);
  return <Screen><AppText variant="title">Notifications</AppText><Card style={styles.card}><ToggleRow title="Due soon" subtitle="Remind me before an assignment is due" value={dueSoon} onChange={setDueSoon} /><View style={styles.divider} /><ToggleRow title="Missing work" subtitle="Alert me when Canvas marks work missing" value={missing} onChange={setMissing} /><View style={styles.divider} /><ToggleRow title="Grade changes" subtitle="Notify me after a synchronized score changes" value={grades} onChange={setGrades} /></Card><AppText variant="caption">Notification delivery will be enabled in a development build after permission and scheduling setup.</AppText></Screen>;
}

const styles = StyleSheet.create({ card: { paddingVertical: 0 }, row: { minHeight: 76, flexDirection: "row", alignItems: "center", gap: spacing.lg }, copy: { flex: 1, gap: 2 }, divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border } });
