import { useQuery } from "@tanstack/react-query";

import { loadAcademicMetadata } from "@/lib/firebase/academic-metadata";
import { fallbackAcademicMetadata } from "@/lib/intelligence/classifier";
import type { NormalizedAssignment, NormalizedCourse } from "@/types/domain";

export const useAcademicMetadata = (
  assignments: NormalizedAssignment[],
  courses: NormalizedCourse[],
) => {
  const signature = [
    ...assignments.map((item) => `${item.id}:${item.name}`),
    ...courses.map((item) => `${item.id}:${item.name}:${item.code}`),
  ].join("|");
  const fallback = fallbackAcademicMetadata(assignments, courses);
  const query = useQuery({
    queryKey: ["academic-metadata-v4", signature],
    queryFn: () => loadAcademicMetadata(assignments, courses),
    enabled: Boolean(signature),
    staleTime: Number.POSITIVE_INFINITY,
    initialData: fallback,
  });
  return {
    ...query,
    assignmentById: new Map(query.data.assignments.map((item) => [item.id, item])),
    courseById: new Map(query.data.courses.map((item) => [item.id, item])),
  };
};
