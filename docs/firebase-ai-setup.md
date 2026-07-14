# Firebase Authentication and AI setup

Scalar runs with a device-local testing session until Firebase is configured. Complete these steps to enable persistent real accounts and authenticated AI metadata enrichment.

## Create the Firebase app

1. Create or select a project in the Firebase console.
2. Add a **Web app** named **Scalar**. The Firebase JavaScript SDK is used by Expo on iOS and Android.
3. Copy the six public configuration values into a local `.env` based on `.env.example`.
4. In **Authentication → Sign-in method**, enable **Email/Password**.
5. Customize the email verification and password-reset templates with the Scalar name.

Firebase web configuration values identify the project; they are not admin secrets. Do not place Canvas tokens, OpenAI credentials, service-account JSON, or Firebase admin keys in `.env`.

Restart Metro after changing `.env`:

```bash
npx expo start -c
```

The **Continue for private testing** button disappears when all Firebase values are present. Create a Scalar account, verify its email, and then sign in.

## Deploy the authenticated AI function

The function receives only assignment names, course names, and course codes. It never receives Canvas tokens, descriptions, grades, scores, comments, or submission content.

```bash
npx firebase-tools login
npx firebase-tools use --add
npx firebase-tools functions:secrets:set OPENAI_API_KEY
npm install --prefix functions
npm run build --prefix functions
npx firebase-tools deploy --only functions
```

Select the same Firebase project whose public configuration is in `.env`. Firebase may require billing to deploy second-generation Cloud Functions.

The callable function:

- requires a valid Firebase Authentication context;
- validates item counts, IDs, and string lengths;
- reads the OpenAI credential only from Firebase secret storage;
- requests schema-constrained metadata;
- returns cleaned names and fixed category enums;
- exposes no raw provider error to the mobile interface.

Scalar immediately uses a deterministic offline classifier while the function is unavailable. After a signed-in AI request succeeds, TanStack Query keeps the metadata for the current app session.

Enable Firebase App Check enforcement before a production rollout to further protect the callable endpoint from unauthorized clients.
