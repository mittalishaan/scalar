import { router, useLocalSearchParams } from "expo-router";

import { Button, EmptyState, Screen } from "@/components/ui";

const allowedMessages: Record<string, string> = {
  offline: "Scalar could not reach Canvas. Check your connection and try again.",
  expired: "A Canvas connection has expired. Replace its token to continue synchronizing.",
  unexpected: "Scalar received an unexpected response. No sensitive details were displayed.",
};

export default function ErrorScreen() {
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  return (
    <Screen>
      <EmptyState icon="exclamationmark.triangle.fill" title="Scalar couldn’t finish that" message={allowedMessages[kind ?? ""] ?? allowedMessages.unexpected!} />
      <Button label="Try again" onPress={() => router.back()} />
      <Button label="Manage connections" variant="ghost" onPress={() => router.replace("/connections")} />
    </Screen>
  );
}
