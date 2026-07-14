import { router } from "expo-router";

import { AppText, Button, Card, Screen } from "@/components/ui";

export default function CanvasDataSettingsScreen() {
  return <Screen><AppText variant="title">Canvas data</AppText><Card><AppText variant="label">Synced academic snapshots</AppText><AppText variant="caption">Courses, grades, and assignments sync across devices signed into the same Scalar account. Canvas access tokens remain device-local.</AppText></Card><Button label="Manage Canvas connections" onPress={() => router.push("/connections")} /></Screen>;
}
