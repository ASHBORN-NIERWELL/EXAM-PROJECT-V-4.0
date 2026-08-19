// app/firebase.ts
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getAnalytics, isSupported, logEvent, Analytics } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID
};

// Initialize Firebase only once
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const db = getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Initialize Analytics safely (only on client side)
export let analytics: Analytics | null = null;
let analyticsPromise: Promise<Analytics | null> | null = null;

if (typeof window !== 'undefined') {
  analyticsPromise = isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
      return analytics;
    }
    return null;
  }).catch(() => null);
}

/**
 * Safely log custom events to Firebase Analytics in SSR/Next.js environment
 */
export async function logAnalyticsEvent(eventName: string, params?: Record<string, any>) {
  if (typeof window === 'undefined') return;
  try {
    if (!analytics && analyticsPromise) {
      analytics = await analyticsPromise;
    }
    if (analytics) {
      logEvent(analytics, eventName, params);
      if (process.env.NODE_ENV === 'development') {
        console.log(`[Firebase Analytics] ${eventName}:`, params);
      }
    }
  } catch (err) {
    console.debug('Analytics logEvent failed:', err);
  }
}
