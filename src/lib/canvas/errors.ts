export type CanvasErrorCode =
  | "invalid-token"
  | "expired-token"
  | "permission-denied"
  | "network-unavailable"
  | "service-unavailable"
  | "rate-limited"
  | "invalid-domain"
  | "cancelled"
  | "unexpected-response";

export class CanvasError extends Error {
  constructor(
    public readonly code: CanvasErrorCode,
    message: string,
    public readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "CanvasError";
  }
}

export const canvasErrorMessage = (error: unknown, institutionName: string): string => {
  if (!(error instanceof CanvasError)) {
    return `Scalar could not synchronize ${institutionName}. Try again in a moment.`;
  }
  switch (error.code) {
    case "invalid-token":
      return "Canvas rejected this token. Confirm that it was copied completely and has not expired.";
    case "expired-token":
      return "This Canvas connection has expired. Generate a new token to reconnect.";
    case "permission-denied":
      return "Canvas did not allow access to this information. Check the token and account permissions.";
    case "network-unavailable":
      return `Unable to reach ${institutionName} Canvas. Check your connection and try again.`;
    case "service-unavailable":
      return `${institutionName} Canvas is temporarily unavailable. Try again shortly.`;
    case "rate-limited":
      return "Canvas is receiving too many requests. Scalar will be ready to retry shortly.";
    case "invalid-domain":
      return "This Canvas domain is not currently supported by Scalar.";
    case "cancelled":
      return "The Canvas request was cancelled.";
    case "unexpected-response":
      return "Canvas returned an unexpected response. No sensitive details were displayed.";
  }
};
