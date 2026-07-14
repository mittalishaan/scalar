import { CanvasApiClient } from "@/lib/canvas/client";
import {
  normalizeAssignment,
  normalizeCourse,
  normalizeSubmission,
  normalizeUser,
} from "@/lib/canvas/normalize";
import type {
  RawAssignment,
  RawAssignmentGroup,
  RawCanvasUser,
  RawCourse,
  RawPlannerItem,
  RawSubmission,
} from "@/lib/canvas/raw-types";
import { tokenVault } from "@/lib/storage/token-vault";
import type {
  CanvasConnection,
  CanvasProvider,
  CanvasUser,
  NormalizedAssignment,
  NormalizedCourse,
  NormalizedSubmission,
  RecentGradeUpdate,
} from "@/types/domain";
import { uniqueById } from "@/utils/collections";

export class PersonalTokenCanvasProvider implements CanvasProvider {
  constructor(private readonly appUserId: string) {}

  private client(connection: CanvasConnection): CanvasApiClient {
    return new CanvasApiClient(connection, () =>
      tokenVault.read(this.appUserId, connection.institutionId),
    );
  }

  async validateConnection(connection: CanvasConnection, signal?: AbortSignal): Promise<CanvasUser> {
    const raw = await this.client(connection).get<RawCanvasUser>("users/self", undefined, { signal });
    return normalizeUser(raw, connection);
  }

  async getCourses(connection: CanvasConnection, signal?: AbortSignal): Promise<NormalizedCourse[]> {
    const query = new URLSearchParams();
    ["teachers", "total_scores", "concluded"].forEach((value) => query.append("include[]", value));
    ["available", "completed"].forEach((value) => query.append("state[]", value));
    query.set("enrollment_type", "student");
    const raw = await this.client(connection).getAll<RawCourse>("courses", query, { signal });
    return raw.map((course) => normalizeCourse(course, connection));
  }

  async getRecentGradeUpdates(
    connection: CanvasConnection,
    signal?: AbortSignal,
  ): Promise<RecentGradeUpdate[]> {
    const query = new URLSearchParams({
      only_current_enrollments: "true",
      only_published_assignments: "true",
      per_page: "100",
    });
    const submissions = await this.client(connection).get<RawSubmission[]>(
      "users/self/graded_submissions",
      query,
      { signal },
    );
    return submissions.flatMap((submission) => {
      if (!submission.graded_at || !Number.isFinite(new Date(submission.graded_at).getTime())) return [];
      return [{
        institutionId: connection.institutionId,
        canvasCourseId: String(submission.course_id),
        canvasAssignmentId: String(submission.assignment_id),
        gradedAt: submission.graded_at,
      }];
    });
  }

  async getCourseAssignments(
    connection: CanvasConnection,
    courseId: string,
    signal?: AbortSignal,
  ): Promise<NormalizedAssignment[]> {
    const query = new URLSearchParams();
    query.append("include[]", "assignments");
    query.append("include[]", "submission");
    const groups = await this.client(connection).getAll<RawAssignmentGroup>(
      `courses/${encodeURIComponent(courseId)}/assignment_groups`,
      query,
      { signal },
    );
    return uniqueById(
      groups.flatMap((group) =>
        (group.assignments ?? []).map((assignment) =>
          normalizeAssignment(
            { ...assignment, assignment_group: { name: group.name ?? "Assignments" } },
            connection,
            "Canvas course",
            group.group_weight ?? null,
          ),
        ),
      ),
    );
  }

  async getUpcomingAssignments(
    connection: CanvasConnection,
    startDate: Date,
    endDate: Date,
    signal?: AbortSignal,
  ): Promise<NormalizedAssignment[]> {
    const query = new URLSearchParams({
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
    });
    const items = await this.client(connection).getAll<RawPlannerItem>("planner/items", query, { signal });
    const assignmentTypes = new Set(["assignment", "quiz", "discussion_topic", "sub_assignment"]);
    return items.flatMap((item) => {
      if (!assignmentTypes.has(item.plannable_type ?? "") || !item.plannable || !item.course_id) return [];
      return [
        normalizeAssignment(
          { ...item.plannable, course_id: item.course_id, due_at: item.plannable.due_at ?? item.plannable_date ?? null },
          connection,
          item.context_name ?? "Canvas course",
        ),
      ];
    });
  }

  async getNextAssignment(
    connection: CanvasConnection,
    courseId: string,
    courseName: string,
    signal?: AbortSignal,
  ): Promise<NormalizedAssignment | null> {
    const query = new URLSearchParams({ bucket: "upcoming", order_by: "due_at" });
    query.append("include[]", "submission");
    const assignments = await this.client(connection).getAll<RawAssignment>(
      `courses/${encodeURIComponent(courseId)}/assignments`,
      query,
      { signal },
    );
    const now = Date.now();
    const next = assignments
      .filter((assignment) => assignment.due_at && new Date(assignment.due_at).getTime() >= now)
      .sort((a, b) => new Date(a.due_at!).getTime() - new Date(b.due_at!).getTime())[0];
    return next ? normalizeAssignment(next, connection, courseName) : null;
  }

  async getStudentSubmissions(
    connection: CanvasConnection,
    courseId: string,
    signal?: AbortSignal,
  ): Promise<NormalizedSubmission[]> {
    const query = new URLSearchParams();
    query.append("include[]", "submission_comments");
    const raw = await this.client(connection).getAll<RawSubmission>(
      `courses/${encodeURIComponent(courseId)}/students/submissions`,
      query,
      { signal },
    );
    return raw.map((submission) => normalizeSubmission(submission, connection));
  }
}
