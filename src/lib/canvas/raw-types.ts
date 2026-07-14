export interface RawCanvasUser {
  id: number;
  name: string;
  short_name?: string;
  avatar_url?: string;
}

export interface RawEnrollment {
  type?: string;
  enrollment_state?: string;
  computed_current_score?: number | null;
  computed_current_grade?: string | null;
  computed_final_score?: number | null;
  computed_final_grade?: string | null;
  current_score?: number | null;
  current_grade?: string | null;
  final_score?: number | null;
  final_grade?: string | null;
  grades?: {
    current_score?: number | null;
    current_grade?: string | null;
    final_score?: number | null;
    final_grade?: string | null;
  };
}

export interface RawCourse {
  id: number;
  name?: string;
  course_code?: string;
  start_at?: string | null;
  end_at?: string | null;
  workflow_state?: string;
  concluded?: boolean;
  enrollments?: RawEnrollment[];
  teachers?: { display_name?: string }[];
  total_scores?: { current_score?: number; final_score?: number };
}

export interface RawSubmissionComment {
  id: number;
  author_name?: string;
  comment?: string;
  created_at?: string;
}

export interface RawSubmission {
  id: number;
  assignment_id: number;
  course_id: number;
  score?: number | null;
  grade?: string | null;
  workflow_state?: string;
  submitted_at?: string | null;
  graded_at?: string | null;
  missing?: boolean;
  late?: boolean;
  excused?: boolean;
  submission_comments?: RawSubmissionComment[];
}

export interface RawAssignment {
  id: number;
  course_id: number;
  name?: string;
  title?: string;
  description?: string | null;
  due_at?: string | null;
  points_possible?: number | null;
  html_url?: string;
  assignment_group_id?: number;
  assignment_group?: { name?: string };
  submission?: RawSubmission;
}

export interface RawAssignmentGroup {
  id: number;
  name?: string;
  group_weight?: number;
  assignments?: RawAssignment[];
}

export interface RawPlannerItem {
  course_id?: number;
  plannable_type?: string;
  plannable?: RawAssignment;
  plannable_date?: string;
  context_name?: string;
}
