import { AppText, Card, Screen } from "@/components/ui";

export default function AppearanceSettingsScreen() {
  return <Screen><AppText variant="title">Appearance</AppText><Card><AppText variant="label">Follows your device</AppText><AppText variant="caption">Scalar automatically follows system light or dark mode, Dynamic Type, Reduce Motion, and Reduce Transparency.</AppText></Card></Screen>;
}
