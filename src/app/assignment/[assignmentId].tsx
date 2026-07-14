import { useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { StyleSheet, View } from "react-native";

import { submissionLabel } from "@/components/assignment-row";
import { InstitutionBadge } from "@/components/institution-badge";
import { AppText, Button, Card, EmptyState, Screen, SectionHeader } from "@/components/ui";
import { colors, spacing } from "@/constants/theme";
import { useConnections } from "@/contexts/connections-context";
import { useCourseAssignments } from "@/hooks/use-canvas-data";
import { formatDateTime } from "@/utils/format";

function Detail({ label, value }: { label: string; value: string }) {
  return <View style={styles.detail}><AppText variant="caption">{label}</AppText><AppText variant="label" style={styles.value}>{value}</AppText></View>;
}

export default function AssignmentDetailsScreen() {
  const { assignmentId, institutionId, courseId } = useLocalSearchParams<{
    assignmentId: string;
    institutionId: string;
    courseId: string;
  }>();
  const query = useCourseAssignments(institutionId, courseId);
  const { connections } = useConnections();
  const assignment = query.data?.items.find((item) => item.id === assignmentId);
  if (query.isPending || !assignment) return <Screen><EmptyState icon="arrow.clockwise" title="Loading assignment" message="Scalar is retrieving assignment details from Canvas." /></Screen>;
  const submission = assignment.submission;
  const openCanvas = async () => {
    const url = new URL(assignment.htmlUrl);
    const connection = connections.find((item) => item.institutionId === assignment.institutionId);
    if (connection && url.protocol === "https:" && url.origin === new URL(connection.canvasBaseUrl).origin) {
      await WebBrowser.openBrowserAsync(url.toString());
    }
  };
  return (
    <Screen>
      <InstitutionBadge name={assignment.institutionName} />
      <View style={styles.heading}><AppText variant="title">{assignment.name}</AppText><AppText style={styles.subtitle}>{assignment.courseName === "Canvas course" ? assignment.institutionName : assignment.courseName}</AppText></View>
      <Card style={styles.details}>
        <Detail label="Due" value={formatDateTime(assignment.dueAt)} />
        <Detail label="Points possible" value={assignment.pointsPossible?.toString() ?? "Not provided"} />
        <Detail label="Score" value={submission?.excused ? "Excused" : submission?.score !== null && submission?.score !== undefined ? `${submission.score} / ${assignment.pointsPossible ?? "—"}` : "Not graded"} />
        <Detail label="Submission status" value={submissionLabel(assignment)} />
        <Detail label="Submitted" value={submission?.submittedAt ? formatDateTime(submission.submittedAt) : "Not submitted"} />
        <Detail label="Graded" value={submission?.gradedAt ? formatDateTime(submission.gradedAt) : "Not graded"} />
      </Card>
      <SectionHeader title="Description" />
      <Card><AppText>{assignment.description}</AppText></Card>
      {submission?.comments.length ? <><SectionHeader title="Teacher comments" /><Card>{submission.comments.map((comment) => <View key={comment.id} style={styles.comment}><AppText variant="label">{comment.authorName}</AppText><AppText>{comment.body}</AppText><AppText variant="caption">{formatDateTime(comment.createdAt)}</AppText></View>)}</Card></> : null}
      <Button label="Open in Canvas" icon="link" onPress={() => void openCanvas()} />
      <AppText variant="caption" style={styles.safe}>Canvas descriptions are rendered as safe text. Scripts and embedded code are not executed.</AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: spacing.xs }, subtitle: { color: colors.secondaryText }, details: { gap: 0 },
  detail: { flexDirection: "row", justifyContent: "space-between", gap: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, value: { textAlign: "right", flex: 1 },
  comment: { gap: spacing.sm }, safe: { textAlign: "center" },
});
