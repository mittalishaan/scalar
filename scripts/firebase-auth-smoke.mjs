import { deleteApp, initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

if (Object.values(config).some((value) => !value)) {
  throw new Error("Scalar Firebase configuration is incomplete.");
}

const app = initializeApp(config, `scalar-auth-smoke-${Date.now()}`);
const auth = getAuth(app);
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
const email = `scalar-auth-smoke-${suffix}@example.com`;
const password = `Scalar-${suffix}-Auth!`;

try {
  const created = await createUserWithEmailAndPassword(auth, email, password);
  await sendEmailVerification(created.user);
  await signOut(auth);
  await sendPasswordResetEmail(auth, email);
  const signedIn = await signInWithEmailAndPassword(auth, email, password);
  await deleteUser(signedIn.user);
  console.log("Scalar Firebase account creation, verification request, password reset request, sign-in, and cleanup passed.");
} finally {
  if (auth.currentUser) await deleteUser(auth.currentUser).catch(() => undefined);
  await deleteApp(app);
}
