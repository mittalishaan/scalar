import {
  createUserWithEmailAndPassword,
  deleteUser,
  GoogleAuthProvider,
  linkWithRedirect,
  linkWithCredential,
  OAuthProvider,
  onAuthStateChanged,
  PhoneAuthProvider,
  RecaptchaVerifier,
  reauthenticateWithCredential,
  revokeAccessToken,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithCredential,
  signInWithRedirect,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";

import { firebaseAuth, hasFirebaseConfiguration } from "@/lib/firebase/client";
import { deleteCloudAccount } from "@/lib/firebase/cloud-sync";
import { adoptDeviceOnlyCanvasData, deviceOnlyUserId } from "@/lib/storage/account-migration";
import { localRepository } from "@/lib/storage/local-repository";
import { tokenVault } from "@/lib/storage/token-vault";
import { withTimeout } from "@/utils/timeout";

export interface AppUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  isLocal: boolean;
  emailVerified: boolean;
  providers: string[];
}

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  configured: boolean;
  signIn(email: string, password: string): Promise<void>;
  signInWithGoogle(): Promise<void>;
  signInWithApple(): Promise<void>;
  sendPhoneCode(phoneNumber: string): Promise<string>;
  confirmPhoneCode(verificationId: string, code: string): Promise<void>;
  signUp(email: string, password: string, displayName: string): Promise<void>;
  resendVerification(email: string, password: string): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
  enterLocalTesting(): void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const localSessionKey = "scalar.device-only-session";
const localSessionVersion = "v2";
let webRecaptchaVerifier: RecaptchaVerifier | null = null;

const mapUser = (user: User): AppUser => ({
  id: user.uid,
  email: user.email ?? "",
  displayName: user.displayName ?? user.email?.split("@")[0] ?? "Scalar student",
  avatarUrl: user.photoURL,
  isLocal: false,
  emailVerified: user.emailVerified,
  providers: user.providerData.map((provider) => provider.providerId),
});

const localTestingUser: AppUser = {
  id: deviceOnlyUserId,
  email: "Not connected to email",
  displayName: "Device-only account",
  avatarUrl: null,
  isLocal: true,
  emailVerified: true,
  providers: [],
};

const requireFirebaseAuth = () => {
  if (!firebaseAuth) {
    throw new Error("Add the Scalar Firebase settings or continue with a local testing session.");
  }
  return firebaseAuth;
};

const requestAppleCredential = async () => {
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  const appleCredential = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
    nonce: hashedNonce,
  });
  if (!appleCredential.identityToken) {
    throw new Error("Apple did not return a secure identity token. Try again.");
  }
  const provider = new OAuthProvider("apple.com");
  return {
    authorizationCode: appleCredential.authorizationCode,
    credential: provider.credential({ idToken: appleCredential.identityToken, rawNonce }),
    displayName: [appleCredential.fullName?.givenName, appleCredential.fullName?.familyName]
      .filter(Boolean)
      .join(" "),
  };
};

const friendlyFirebaseError = (error: unknown): Error => {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code: unknown }).code)
      : "";
  const messages: Record<string, string> = {
    "auth/invalid-credential": "The email or password is incorrect.",
    "auth/email-already-in-use": "A Scalar account already uses this email.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/invalid-phone-number": "Enter a valid phone number with its country code.",
    "auth/missing-phone-number": "Enter a phone number with its country code.",
    "auth/invalid-verification-code": "That verification code is incorrect.",
    "auth/code-expired": "That verification code expired. Request a new one.",
    "auth/session-expired": "That verification session expired. Request a new code.",
    "auth/weak-password": "Use a stronger password with at least eight characters.",
    "auth/too-many-requests": "Too many attempts. Wait a moment and try again.",
    "auth/network-request-failed": "Scalar could not reach Firebase. Check your connection.",
    "auth/quota-exceeded": "Firebase has temporarily limited verification emails. Try again later.",
    "auth/operation-not-allowed": "This sign-in method is not enabled in the Scalar Firebase project yet.",
    "auth/account-exists-with-different-credential": "This email already uses another Scalar sign-in method.",
    "auth/credential-already-in-use": "This Apple account is already connected to another Scalar account.",
    "auth/user-disabled": "This Scalar account has been disabled.",
    "auth/requires-recent-login": "Sign out, sign in again, then retry account deletion.",
  };
  return new Error(messages[code] ?? "Scalar authentication could not complete. Try again.");
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let receivedInitialAuthState = false;
    const applySession = async (nextUser: User | null) => {
      if (nextUser) void AsyncStorage.removeItem(localSessionKey).catch(() => undefined);
      const storedSession = nextUser
        ? null
        : await withTimeout(
            AsyncStorage.getItem(localSessionKey),
            1_500,
            "Local session restoration timed out.",
          ).catch(() => null);
      const hasLocalSession = !nextUser && storedSession === localSessionVersion;
      if (!active) return;
      setUser(nextUser ? mapUser(nextUser) : hasLocalSession ? localTestingUser : null);
      setLoading(false);
    };
    if (!firebaseAuth) {
      void applySession(null);
      return () => { active = false; };
    }
    const auth = firebaseAuth;
    const authFallback = setTimeout(() => {
      if (!receivedInitialAuthState) void applySession(auth.currentUser);
    }, 3_000);
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      receivedInitialAuthState = true;
      clearTimeout(authFallback);
      void applySession(nextUser);
    });
    return () => { active = false; clearTimeout(authFallback); unsubscribe(); };
  }, []);

  const completeFederatedSignIn = useCallback(async (nextUser: User) => {
    await adoptDeviceOnlyCanvasData(nextUser.uid).catch(() => false);
    await AsyncStorage.removeItem(localSessionKey);
    setUser(mapUser(nextUser));
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const auth = requireFirebaseAuth();
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!credential.user.emailVerified) {
        await firebaseSignOut(auth);
        throw new Error("Verify your email before signing in to Scalar.");
      }
      await adoptDeviceOnlyCanvasData(credential.user.uid).catch(() => false);
      await AsyncStorage.removeItem(localSessionKey);
      setUser(mapUser(credential.user));
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Verify your email")) throw error;
      throw friendlyFirebaseError(error);
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string, displayName: string) => {
    const auth = requireFirebaseAuth();
    let createdUserId: string | null = null;
    try {
      const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      createdUserId = credential.user.uid;
      await updateProfile(credential.user, { displayName: displayName.trim() });
      await sendEmailVerification(credential.user);
    } catch (error) {
      throw friendlyFirebaseError(error);
    } finally {
      if (createdUserId && auth.currentUser?.uid === createdUserId) {
        await firebaseSignOut(auth).catch(() => undefined);
      }
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const auth = requireFirebaseAuth();
    try {
      if (Platform.OS === "web") {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        if (auth.currentUser) await linkWithRedirect(auth.currentUser, provider);
        else await signInWithRedirect(auth, provider);
        return;
      }
      const { GoogleSignin } = await import("@react-native-google-signin/google-signin");
      GoogleSignin.configure({
        googleServicePlistPath: "GoogleService-Info",
        offlineAccess: false,
        webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || undefined,
      });
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      if (response.type === "cancelled") throw new Error("Google sign-in was canceled.");
      if (!response.data.idToken) {
        throw new Error("Google did not return a secure identity token. Refresh the Scalar Firebase configuration files.");
      }
      const googleCredential = GoogleAuthProvider.credential(response.data.idToken);
      const result = auth.currentUser
        ? await linkWithCredential(auth.currentUser, googleCredential)
        : await signInWithCredential(auth, googleCredential);
      await completeFederatedSignIn(result.user);
    } catch (error) {
      if (error instanceof Error && (
        error.message === "Google sign-in was canceled."
        || error.message.startsWith("Google did not return")
      )) throw error;
      throw friendlyFirebaseError(error);
    }
  }, [completeFederatedSignIn]);

  const signInWithApple = useCallback(async () => {
    const auth = requireFirebaseAuth();
    try {
      if (Platform.OS === "web") {
        const provider = new OAuthProvider("apple.com");
        provider.addScope("email");
        provider.addScope("name");
        if (auth.currentUser) await linkWithRedirect(auth.currentUser, provider);
        else await signInWithRedirect(auth, provider);
        return;
      }
      const { credential, displayName } = await requestAppleCredential();
      const result = auth.currentUser
        ? await linkWithCredential(auth.currentUser, credential)
        : await signInWithCredential(auth, credential);
      if (displayName && !result.user.displayName) {
        await updateProfile(result.user, { displayName });
      }
      await completeFederatedSignIn(result.user);
    } catch (error) {
      const code = typeof error === "object" && error !== null && "code" in error
        ? String((error as { code: unknown }).code)
        : "";
      if (code === "ERR_REQUEST_CANCELED") throw new Error("Apple sign-in was canceled.");
      if (error instanceof Error && error.message.startsWith("Apple did not return")) throw error;
      throw friendlyFirebaseError(error);
    }
  }, [completeFederatedSignIn]);

  const sendPhoneCode = useCallback(async (phoneNumber: string) => {
    try {
      if (Platform.OS === "web") {
        const auth = requireFirebaseAuth();
        webRecaptchaVerifier?.clear();
        webRecaptchaVerifier = new RecaptchaVerifier(auth, "scalar-recaptcha-container", {
          size: "invisible",
        });
        const provider = new PhoneAuthProvider(auth);
        return await provider.verifyPhoneNumber(phoneNumber, webRecaptchaVerifier);
      }
      const nativeAuth = await import("@react-native-firebase/auth");
      const snapshot = await nativeAuth.verifyPhoneNumber(nativeAuth.getAuth(), phoneNumber);
      if (!snapshot.verificationId) {
        throw new Error("Firebase did not return a phone verification session. Try again.");
      }
      return snapshot.verificationId;
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("native module") || message.includes("not found")) {
        throw new Error("Phone sign-in requires an installed Scalar development build. It is unavailable in Expo Go.");
      }
      throw friendlyFirebaseError(error);
    }
  }, []);

  const confirmPhoneCode = useCallback(async (verificationId: string, code: string) => {
    const auth = requireFirebaseAuth();
    try {
      const credential = PhoneAuthProvider.credential(verificationId, code);
      const result = auth.currentUser
        ? await linkWithCredential(auth.currentUser, credential)
        : await signInWithCredential(auth, credential);
      await completeFederatedSignIn(result.user);
      if (Platform.OS === "web") {
        webRecaptchaVerifier?.clear();
        webRecaptchaVerifier = null;
      }
    } catch (error) {
      throw friendlyFirebaseError(error);
    }
  }, [completeFederatedSignIn]);

  const resendVerification = useCallback(async (email: string, password: string) => {
    const auth = requireFirebaseAuth();
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (credential.user.emailVerified) {
        throw new Error("This email is already verified. You can sign in to Scalar.");
      }
      await sendEmailVerification(credential.user);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("This email is already verified")) throw error;
      throw friendlyFirebaseError(error);
    } finally {
      if (auth.currentUser) await firebaseSignOut(auth).catch(() => undefined);
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(requireFirebaseAuth(), email.trim());
    } catch (error) {
      throw friendlyFirebaseError(error);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (user?.isLocal) {
      await AsyncStorage.removeItem(localSessionKey);
      setUser(null);
      return;
    }
    try {
      await firebaseSignOut(requireFirebaseAuth());
    } catch (error) {
      throw friendlyFirebaseError(error);
    }
  }, [user]);

  const deleteAccount = useCallback(async () => {
    if (!user) return;
    if (user.isLocal) {
      await tokenVault.clearAll(user.id);
      await localRepository.clearUserData(user.id);
      setUser(null);
      return;
    }
    const auth = requireFirebaseAuth();
    if (!auth.currentUser) throw new Error("Sign in to Scalar before deleting this account.");
    try {
      if (auth.currentUser.providerData.some((provider) => provider.providerId === "apple.com")) {
        const { authorizationCode, credential } = await requestAppleCredential();
        await reauthenticateWithCredential(auth.currentUser, credential);
        if (authorizationCode) await revokeAccessToken(auth, authorizationCode);
      }
      await deleteCloudAccount(user.id);
      await deleteUser(auth.currentUser);
      await tokenVault.clearAll(user.id);
      await localRepository.clearUserData(user.id);
    } catch (error) {
      throw friendlyFirebaseError(error);
    }
  }, [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      configured: hasFirebaseConfiguration,
      signIn,
      signInWithGoogle,
      signInWithApple,
      sendPhoneCode,
      confirmPhoneCode,
      signUp,
      resendVerification,
      sendPasswordReset,
      signOut,
      deleteAccount,
      enterLocalTesting: () => {
        void AsyncStorage.setItem(localSessionKey, localSessionVersion);
        setUser(localTestingUser);
      },
    }),
    [confirmPhoneCode, deleteAccount, loading, resendVerification, sendPasswordReset, sendPhoneCode, signIn, signInWithApple, signInWithGoogle, signOut, signUp, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
};
