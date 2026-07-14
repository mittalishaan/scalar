# Scalar

Scalar is a clean, unified Canvas grade and assignment tracker for students. This repository contains an iOS-first Expo application with responsive Android and web experiences and real, temporary personal-access-token Canvas connections. Mock data remains available only when explicitly enabled for UI development.

## Architecture overview

Scalar is split into six boundaries so the authentication mechanism can change without rebuilding screens or normalized data:

1. **Routes and screens** — Expo Router route groups for Scalar authentication, Canvas onboarding, native tabs, details, connections, and settings.
2. **Design system** — accessible React Native components, system typography, SF Symbols on iOS, Material icons on Android and web, responsive navigation, dynamic colors, and restrained Liquid Glass where the OS supports it.
3. **Application authentication** — Firebase Authentication owns the Scalar account and provides persistent email/password sessions, email verification, password reset, sign-out, and deletion.
4. **Canvas domain** — screens depend only on `CanvasProvider`. Mock and personal-token providers produce the same normalized types.
5. **Secret storage** — Canvas tokens live only in Expo SecureStore under a scoped key such as `canvas_token.scalar-local-testing-user.west-valley`. SecureStore keys use only its supported alphanumeric, period, hyphen, and underscore characters. No token is placed in SQLite, query cache, URLs, logs, analytics, environment files, Firebase, or AI requests.
6. **AI metadata** — an authenticated Firebase callable function sends only course names/codes and assignment names to OpenAI Structured Outputs. It cleans display names and classifies icons; deterministic on-device classification remains available offline.
7. **Local and account synchronization** — TanStack Query coordinates refreshes; SQLite provides the fast native cache and browser `localStorage` provides the web cache, while authenticated Firebase accounts privately synchronize normalized course and assignment snapshots across devices.

## Folder tree

```text
scalar/
├── src/
│   ├── app/
│   │   ├── (auth)/                 sign-in, sign-up, password reset
│   │   ├── (onboarding)/           welcome, institution, token, validation
│   │   ├── (tabs)/                 Courses, Assignments, Profile
│   │   ├── assignment/[assignmentId].tsx
│   │   ├── course/[courseId].tsx
│   │   ├── connections/            manage and replace-token flows
│   │   └── settings/               settings and account deletion
│   ├── components/                 Scalar UI, cards, rows, grade chart
│   ├── constants/                  theme and institution allowlist
│   ├── contexts/                   auth and connection state
│   ├── hooks/                      TanStack Query hooks
│   ├── lib/
│   │   ├── canvas/                 API client, providers, normalization
│   │   ├── storage/                SecureStore vault and platform repositories
│   │   └── firebase/               Firebase Auth and callable AI client
│   ├── services/                   provider-neutral synchronization
│   ├── types/                      normalized domain contracts
│   └── utils/                      IDs, formatting, safe HTML-to-text
├── functions/                      authenticated AI metadata function
├── tests/                           normalization, security, snapshot tests
├── docs/                            private testing and OAuth migration
├── app.json
├── package.json
└── .env.example
```

## Screen map

```text
Splash
└── Signed out → Sign in → Create account / Password reset
└── Signed in, no Canvas connection → Welcome
    └── Institution selector → Token instructions → Secure token entry → Validation
└── Signed in, connected
    ├── Courses → Course details → Assignment details
    ├── Assignments → List / Calendar → Assignment details
    └── Profile
        ├── Canvas connections → Replace token
        └── Settings → Delete-account confirmation
```

## Core type definitions

The full contracts are in [`src/types/domain.ts`](src/types/domain.ts). Important boundaries include:

- `GlobalCanvasId = ${institutionId}:${canvasObjectType}:${canvasObjectId}` prevents collisions across institutions.
- `CanvasProvider` is the only Canvas transport interface used by application services.
- `NormalizedCourse` retains only Canvas-provided official grade fields and records hidden totals explicitly.
- `NormalizedAssignment` embeds safe normalized submission state without exposing raw Canvas responses.
- `GradeSnapshot` labels every local point as `canvas-sync` and does not claim to be Canvas Gradebook History.

## Canvas API endpoint plan

| Purpose | Canvas endpoint | Notes |
|---|---|---|
| Validate connection | `GET /api/v1/users/self` | Called before non-sensitive connection metadata is saved |
| Student courses | `GET /api/v1/courses` | Includes enrollments, teachers, and Canvas total-score fields |
| Course assignments | `GET /api/v1/courses/:courseId/assignment_groups` | Includes assignments and the current student’s submission data |
| Upcoming work | `GET /api/v1/planner/items` | Date-bounded to the displayed range |
| Student submissions | `GET /api/v1/courses/:courseId/students/submissions` | Includes submission comments |

Every list endpoint follows Canvas `Link` pagination. Requests have a 15-second timeout, cancellation, bounded transient retries, `Retry-After` handling, safe error normalization, and pagination-origin validation. Authentication is sent only as `Authorization: Bearer …`.

## Security model

- The Scalar account and Canvas account are separate.
- Scalar never asks for a college username or Canvas password.
- Canvas base URLs come from the supported-institution allowlist. Pagination cannot move an authorization header to another origin.
- Canvas tokens are masked by default, cleared on disconnect, and all locally indexed tokens are cleared before account deletion.
- Tokens remain device-local, so another device must reconnect Canvas before it can independently refresh. Normalized course, grade, and assignment snapshots synchronize through owner-restricted Firestore documents.
- Raw API bodies are not logged or shown as errors.
- Canvas assignment HTML is reduced to safe text; scripts, styles, and embedded content are not executed.
- Local persistence stores only non-sensitive connection metadata, cached entities, and grade snapshots. Native apps use SQLite; the browser uses origin-scoped `localStorage`.

## Implementation phases

1. Expo project, strict TypeScript, routing, and native tabs
2. Dynamic design system and accessible reusable components
3. Mock provider and deterministic preview experience
4. Firebase authentication and callable AI enrichment
5. Institution and temporary-token onboarding
6. SecureStore vault and connection lifecycle
7. Canvas client, pagination, normalization, safe errors
8. Query synchronization and SQLite cache
9. Course, assignment, calendar, and snapshot experiences
10. Profile, connection management, settings, tests, and documentation

## Run Scalar

Requirements: Node.js 22 or newer, Xcode for iOS, and Android Studio for Android.

```bash
npm install
cp .env.example .env
npm run start
```

For private device testing, omit `EXPO_PUBLIC_CANVAS_DATA_MODE` or set it to `personal-access-token`, leave Firebase values empty, and choose **Continue without email**. Scalar then asks you to connect a real supported Canvas institution. Device-only sessions do not synchronize data. Set the mode explicitly to `mock` only when working on UI without a Canvas account. Follow [`docs/private-testing.md`](docs/private-testing.md) for the complete device flow.

Google and phone authentication use native Firebase modules and do not run in Expo Go. After the Firebase iOS and Android apps are configured, create an installable development build:

```bash
npx eas-cli login
npx eas-cli build:configure
npx eas-cli build --profile development --platform ios
# or: npx eas-cli build --profile development --platform android
```

Install that build, then start Metro with `npx expo start --dev-client`. The iOS app and Android app both use the permanent identifier `com.scalar.scalar`.

Useful checks:

```bash
npm run typecheck
npm test
npx expo-doctor
```

## Run and publish Scalar web

Run the browser version locally:

```bash
npm run web
```

Create and preview the production export:

```bash
npm run build:web
npm run serve:web
```

The static output is written to `dist`. The web app supports email, Google, Apple, and phone Firebase authentication and displays course and assignment snapshots synchronized from the same Scalar account. During the temporary personal-token phase, new Canvas connections remain iPhone-only because Scalar does not store Canvas access tokens in browser storage. Browser-based Canvas connection can replace this limitation after the Canvas OAuth developer key is available.

The GitHub Pages deployment uses `/scalar` as its base URL and publishes the current production export:

```bash
npm run deploy
```

The live site is [mittalishaan.github.io/scalar](https://mittalishaan.github.io/scalar/). Before using provider sign-in there, add `mittalishaan.github.io` in **Firebase Authentication → Settings → Authorized domains**. Browser persistence intentionally avoids the SQLite WebAssembly worker so the site works on GitHub Pages without custom response headers.

## Firebase and AI setup

1. Create a Firebase project, register a Web app, and copy its public configuration fields into `.env`.
2. In Firebase Authentication, enable **Email/Password** and configure verification and password-reset templates.
3. Run `firebase login`, then `firebase use --add` from the Scalar project.
4. Create the default Cloud Firestore database, then deploy the owner-only rules with `firebase deploy --only firestore:rules`.
5. Store the server-only AI credential with `firebase functions:secrets:set OPENAI_API_KEY`.
6. Run `npm install --prefix functions`, `npm run build --prefix functions`, and `firebase deploy --only functions`.
7. Never put the OpenAI key, an admin credential, or a Canvas token in an `EXPO_PUBLIC_` variable.

## Native authentication setup

1. Register Firebase iOS and Android apps with `com.scalar.scalar` and place `GoogleService-Info.plist` and `google-services.json` in the repository root. Both files are intentionally gitignored; download them separately on each trusted development machine.
2. Enable Google and Phone in Firebase Authentication. Restrict the phone SMS region policy to supported regions and use Firebase fictional test numbers while developing.
3. Add the Android SHA-1 and SHA-256 fingerprints from the EAS/Play signing credentials, then download a fresh `google-services.json`.
4. Download a fresh `GoogleService-Info.plist` after Google sign-in is enabled so it contains the Google client ID and reversed client ID.
5. In Apple Developer, enable Sign in with Apple on App ID `com.scalar.scalar`. Configure Firebase's Apple provider with the Scalar Service ID, Team ID, Key ID, and private key. The Firebase callback is `https://scalar-61a4c.firebaseapp.com/__/auth/handler`.
6. Upload an APNs authentication key through the Firebase/EAS signing configuration before testing real iOS phone verification.

The sign-in screen and **Settings → Sign-in methods** both use Firebase credential linking. A signed-in Scalar user can attach Google, Apple, or phone without creating a second cloud account.

Firebase callable functions automatically receive the signed-in user’s auth token. Scalar’s callable rejects unauthenticated requests and validates bounded input before invoking the AI model.

See [`docs/firebase-ai-setup.md`](docs/firebase-ai-setup.md) for the complete console and deployment walkthrough.

OAuth migration details are in [`docs/oauth-migration.md`](docs/oauth-migration.md).
