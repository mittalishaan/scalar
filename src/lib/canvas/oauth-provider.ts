import { CanvasError } from "@/lib/canvas/errors";
import type {
  CanvasConnection,
  CanvasProvider,
  CanvasUser,
  NormalizedAssignment,
  NormalizedCourse,
  NormalizedSubmission,
  RecentGradeUpdate,
} from "@/types/domain";

export interface CanvasOAuthSessionBroker {
  authorize(connection: CanvasConnection): Promise<void>;
  revoke(connection: CanvasConnection): Promise<void>;
}

const unavailable = (): never => {
  throw new CanvasError(
    "unexpected-response",
    "Scalar OAuth mode requires the documented server-side OAuth exchange before it can be enabled.",
  );
};

export class OAuthCanvasProvider implements CanvasProvider {
  async validateConnection(_connection: CanvasConnection): Promise<CanvasUser> {
    return unavailable();
  }
  async getCourses(_connection: CanvasConnection): Promise<NormalizedCourse[]> {
    return unavailable();
  }
  async getRecentGradeUpdates(_connection: CanvasConnection): Promise<RecentGradeUpdate[]> {
    return unavailable();
  }
  async getCourseAssignments(
    _connection: CanvasConnection,
    _courseId: string,
  ): Promise<NormalizedAssignment[]> {
    return unavailable();
  }
  async getUpcomingAssignments(
    _connection: CanvasConnection,
    _startDate: Date,
    _endDate: Date,
  ): Promise<NormalizedAssignment[]> {
    return unavailable();
  }
  async getNextAssignment(
    _connection: CanvasConnection,
    _courseId: string,
    _courseName: string,
  ): Promise<NormalizedAssignment | null> {
    return unavailable();
  }
  async getStudentSubmissions(
    _connection: CanvasConnection,
    _courseId: string,
  ): Promise<NormalizedSubmission[]> {
    return unavailable();
  }
}
