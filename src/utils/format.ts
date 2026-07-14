export const formatGrade = (score: number | null): string =>
  score === null ? "—" : `${score.toFixed(score % 1 === 0 ? 0 : 1)}%`;

const formatPointsValue = (value: number): string =>
  Number(value.toFixed(2)).toString();

export const formatAssignmentPoints = (
  score: number | null | undefined,
  pointsPossible: number | null,
  excused = false,
): string => {
  if (excused) return "Excused";
  const earned = score === null || score === undefined ? "—" : formatPointsValue(score);
  const possible = pointsPossible === null ? "—" : formatPointsValue(pointsPossible);
  return `${earned}/${possible} pts`;
};

export const formatAssignmentPercentage = (
  score: number | null | undefined,
  pointsPossible: number | null,
  excused = false,
): string | null => {
  if (excused || score === null || score === undefined || pointsPossible === null || pointsPossible <= 0) return null;
  return formatGrade((score / pointsPossible) * 100);
};

export const formatDateTime = (value: string | null): string => {
  if (!value) return "No due date";
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
};

export const formatRelativeUpdate = (value: string, now = Date.now()): string => {
  const updatedAt = new Date(value).getTime();
  if (!Number.isFinite(updatedAt)) return "Update time unavailable";
  const seconds = Math.max(0, Math.floor((now - updatedAt) / 1_000));
  if (seconds < 1) return "Updated just now";
  if (seconds < 60) return `Updated ${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `Updated ${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Updated ${hours}h ago`;
  return `Updated ${Math.floor(hours / 24)}d ago`;
};

export const wasUpdatedWithin = (
  value: string | null | undefined,
  windowMs = 24 * 60 * 60 * 1_000,
  now = Date.now(),
): boolean => {
  if (!value) return false;
  const updatedAt = new Date(value).getTime();
  const age = now - updatedAt;
  return Number.isFinite(updatedAt) && age >= 0 && age <= windowMs;
};

export const formatRelativeSync = (value: string | undefined): string =>
  value ? formatRelativeUpdate(value) : "Not synchronized yet";

export const stripCanvasHtml = (html: string | null | undefined): string => {
  if (!html) return "No description provided.";
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
};
