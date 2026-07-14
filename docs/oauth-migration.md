# Canvas OAuth migration

Scalar’s screens, normalized models, query hooks, and SQLite cache do not know how Canvas credentials are obtained. They depend only on `CanvasProvider`, which makes the transition to institution-approved Canvas OAuth localized.

## Target exchange

1. Register Scalar as a Canvas developer-key application with each institution.
2. Start authorization in the system browser using Authorization Code with PKCE and a `scalar://` callback.
3. Validate state and PKCE on a trusted server endpoint.
4. Exchange the code server-side. Never ship a Canvas developer secret in the Expo bundle.
5. Store refresh credentials in server-side encrypted storage with strict per-user access control.
6. Give the mobile application a short-lived session capability or proxy Canvas requests through the trusted service.
7. Implement `CanvasOAuthSessionBroker`, then replace the guarded methods in `OAuthCanvasProvider` with the same normalized request flow used by the personal-token provider.
8. Set `EXPO_PUBLIC_CANVAS_DATA_MODE=oauth` only after authorization, refresh, revocation, and account-deletion paths are deployed and tested.

## What remains unchanged

- Expo Router screens and native tabs
- Course, assignment, submission, and grade-snapshot models
- Global Canvas IDs
- TanStack Query hooks and local cache keys
- Error and loading states
- Grade-history snapshot semantics

The personal-token vault can then be removed from the active connection path without changing the UI or data consumers. Existing preliminary connections should require a one-time OAuth reconnection; personal tokens should not be uploaded or exchanged.
