import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut as fbSignOut,
  updateProfile,
  deleteUser,
  reauthenticateWithCredential,
  EmailAuthProvider,
} from 'firebase/auth';
import {
  doc,
  setDoc,
  serverTimestamp,
  collection,
  collectionGroup,
  query,
  where,
  getDocs,
  writeBatch,
  increment,
  type DocumentReference,
} from 'firebase/firestore';
import { getAuthInstance, getDb } from '../firebase';

export interface SignUpInput {
  name: string;
  country: string;
  phone: string;
  birthdate: string;
  email: string;
  password: string;
}

export async function signUp(input: SignUpInput): Promise<void> {
  const auth = getAuthInstance();
  const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
  await updateProfile(cred.user, { displayName: input.name.trim() });
  await setDoc(doc(getDb(), 'users', cred.user.uid), {
    name: input.name.trim(),
    country: input.country.trim(),
    phone: input.phone.trim(),
    birthdate: input.birthdate.trim(),
    email: input.email.trim().toLowerCase(),
    blocked: [],
    createdAt: serverTimestamp(),
    acceptedTermsAt: serverTimestamp(),
  });
}

export async function signIn(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(getAuthInstance(), email.trim(), password);
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(getAuthInstance(), email.trim());
}

export async function signOut(): Promise<void> {
  await fbSignOut(getAuthInstance());
}

/** Turns Firebase error codes into sentences people can act on. */
export function friendlyAuthError(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'That email address doesn’t look right.';
    case 'auth/weak-password':
      return 'Choose a password with at least 8 characters.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email or password is incorrect.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'No internet connection. Check your connection and try again.';
    case 'auth/requires-recent-login':
      return 'For your security, enter your password again to continue.';
    default:
      return (e as Error)?.message || 'Something went wrong. Please try again.';
  }
}

async function deleteInBatches(ops: Array<(b: ReturnType<typeof writeBatch>) => void>): Promise<void> {
  const db = getDb();
  for (let i = 0; i < ops.length; i += 400) {
    const batch = writeBatch(db);
    ops.slice(i, i + 400).forEach((op) => op(batch));
    await batch.commit();
  }
}

/**
 * Deletes the signed-in person's account and personal data: profile, read list,
 * saved articles, their comments and their reader records. Both app stores
 * require an in-app way to do this.
 */
export async function deleteAccount(password: string): Promise<void> {
  const auth = getAuthInstance();
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error('Not signed in.');
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));

  const db = getDb();
  const uid = user.uid;
  const ops: Array<(b: ReturnType<typeof writeBatch>) => void> = [];

  const comments = await getDocs(query(collectionGroup(db, 'comments'), where('uid', '==', uid)));
  comments.forEach((c) => {
    const articleRef = c.ref.parent.parent as DocumentReference;
    ops.push((b) => b.delete(c.ref));
    ops.push((b) => b.update(articleRef, { commentCount: increment(-1) }));
  });
  const readers = await getDocs(query(collectionGroup(db, 'readers'), where('uid', '==', uid)));
  readers.forEach((r) => ops.push((b) => b.delete(r.ref)));
  for (const sub of ['readList', 'saved']) {
    const snap = await getDocs(collection(db, 'users', uid, sub));
    snap.forEach((d) => ops.push((b) => b.delete(d.ref)));
  }
  ops.push((b) => b.delete(doc(db, 'users', uid)));

  // Comment deletes and their counter updates must stay together, one pair per batch slot.
  await deleteInBatches(ops);
  await deleteUser(user);
}
