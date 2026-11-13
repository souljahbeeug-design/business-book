// Values come from the .env file (see .env.example). Expo only inlines variables
// that start with EXPO_PUBLIC_ and are written out in full like this.
export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

export const links = {
  privacy: process.env.EXPO_PUBLIC_PRIVACY_URL ?? '',
  terms: process.env.EXPO_PUBLIC_TERMS_URL ?? '',
  invite: process.env.EXPO_PUBLIC_INVITE_URL ?? '',
};

/** Shown on the in-app Contact us screen and on hosting/contact.html. Keep the two in step. */
export const contact = {
  phoneDisplay: '+256 786 889 848',
  phoneDial: '+256786889848',
  developer: 'Souljah Bee',
  operators: 'Daniel Kriss Baguma and Hellen Nabulya',
  address: 'P.O. Box 31061, Kampala, Uganda',
  page: 'https://business-book-34786.web.app/contact.html',
};

/** A comment reported this many times is hidden for everyone until reviewed. */
export const HIDE_AFTER_REPORTS = 3;
