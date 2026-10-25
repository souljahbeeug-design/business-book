import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
// getReactNativePersistence ships in Firebase's React Native build; its type is
// missing from the default typings, hence the ts-ignore.
// @ts-ignore
import { initializeAuth, getAuth, getReactNativePersistence, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { firebaseConfig, isFirebaseConfigured } from './config';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  const isFirstInit = getApps().length === 0;
  app = isFirstInit ? initializeApp(firebaseConfig) : getApp();
  // Keeps people signed in between app launches.
  auth = isFirstInit ? initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) }) : getAuth(app);
  db = getFirestore(app);
}

export function getDb(): Firestore {
  if (!db) throw new Error('Firebase is not configured. Fill in the .env file (see DEPLOY.md).');
  return db;
}

export function getAuthInstance(): Auth {
  if (!auth) throw new Error('Firebase is not configured. Fill in the .env file (see DEPLOY.md).');
  return auth;
}
