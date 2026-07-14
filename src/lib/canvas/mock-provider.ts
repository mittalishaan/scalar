import { mockAssignments, mockCourses, mockUsers } from "@/lib/canvas/mock-data";
import type {
  CanvasConnection,
  CanvasProvider,
  CanvasUser,
  NormalizedAssignment,
  NormalizedCourse,
  NormalizedSubmission,
  RecentGradeUpdate,
} from "@/types/domain";

export class MockCanvasProvider implements CanvasProvider {
  async validateConnection(connection: CanvasConnection): Promise<CanvasUser> {
    return mockUsers[connection.institutionId] ?? mockUsers["west-valley"]!;
  }

  async getCourses(connection: CanvasConnection): Promise<NormalizedCourse[]> {
    return mockCourses.filter((course) => course.institutionId === connection.institutionId);
  }

  async getRecentGradeUpdates(connection: CanvasConnection): Promise<RecentGradeUpdate[]> {
    return mockAssignments.flatMap((assignment) => {
      const gradedAt = assignment.submission?.gradedAt;
      if (assignment.institutionId !== connection.institutionId || !gradedAt) return [];
      return [{
        institutionId: connection.institutionId,
        canvasCourseId: assignment.canvasCourseId,
        canvasAssignmentId: assignment.canvasId,
        gradedAt,
      }];
    });
  }

  async getCourseAssignments(
    connection: CanvasConnection,
    courseId: string,
  ): Promise<NormalizedAssignment[]> {
    return mockAssignments.filter(
      (assignment) =>
        assignment.institutionId === connection.institutionId && assignment.canvasCourseId === courseId,
    );
  }

  async getUpcomingAssignments(
    connection: CanvasConnection,
    startDate: Date,
    endDate: Date,
  ): Promise<NormalizedAssignment[]> {
    return mockAssignments.filter((assignment) => {
      if (assignment.institutionId !== connection.institutionId || !assignment.dueAt) return false;
      const dueAt = new Date(assignment.dueAt);
      return dueAt >= startDate && dueAt <= endDate;
    });
  }

  async getNextAssignment(
    connection: CanvasConnection,
    courseId: string,
    _courseName: string,
  ): Promise<NormalizedAssignment | null> {
    return mockAssignments
      .filter((assignment) =>
        assignment.institutionId === connection.institutionId &&
        assignment.canvasCourseId === courseId &&
        assignment.dueAt &&
        new Date(assignment.dueAt).getTime() >= Date.now(),
      )
      .sort((a, b) => new Date(a.dueAt!).getTime() - new Date(b.dueAt!).getTime())[0] ?? null;
  }

  async getStudentSubmissions(
    connection: CanvasConnection,
    courseId: string,
  ): Promise<NormalizedSubmission[]> {
    return mockAssignments
      .filter(
        (assignment) =>
          assignment.institutionId === connection.institutionId && assignment.canvasCourseId === courseId,
      )
      .flatMap((assignment) => (assignment.submission ? [assignment.submission] : []));
  }
}
