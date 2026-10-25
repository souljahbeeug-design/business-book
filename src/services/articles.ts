import {
  doc,
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  increment,
  setDoc,
  deleteDoc,
  updateDoc,
  arrayUnion,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import { getDb } from '../firebase';
import { articleIdFromUrl } from '../lib/articleId';
import type { ArticleRef, ArticleStats, Comment, SavedArticle, UserProfile } from '../types';

export { articleIdFromUrl };

function toDate(v: unknown): Date | null {
  return v instanceof Timestamp ? v.toDate() : null;
}

/**
 * Counts this person as a reader of the article (once per person) and creates the
 * article's record the first time anyone opens it.
 */
export async function registerRead(uid: string, a: ArticleRef): Promise<void> {
  const db = getDb();
  const id = articleIdFromUrl(a.url);
  const articleRef = doc(db, 'articles', id);
  const readerRef = doc(db, 'articles', id, 'readers', uid);
  await runTransaction(db, async (tx) => {
    const readerSnap = await tx.get(readerRef);
    if (readerSnap.exists()) return;
    const articleSnap = await tx.get(articleRef);
    tx.set(readerRef, { uid, at: serverTimestamp() });
    if (articleSnap.exists()) {
      tx.update(articleRef, { readerCount: increment(1) });
    } else {
      tx.set(articleRef, {
        url: a.url,
        title: a.title.slice(0, 500),
        source: a.source.slice(0, 200),
        readerCount: 1,
        commentCount: 0,
        firstSeenAt: serverTimestamp(),
      });
    }
  });
}

export function subscribeStats(url: string, cb: (s: ArticleStats) => void): () => void {
  return onSnapshot(
    doc(getDb(), 'articles', articleIdFromUrl(url)),
    (snap) => cb({ readerCount: snap.get('readerCount') ?? 0, commentCount: snap.get('commentCount') ?? 0 }),
    () => cb({ readerCount: 0, commentCount: 0 }),
  );
}

// ---- Saved articles (Inbox › Saved) ----

export function subscribeIsSaved(uid: string, url: string, cb: (saved: boolean) => void): () => void {
  return onSnapshot(
    doc(getDb(), 'users', uid, 'saved', articleIdFromUrl(url)),
    (snap) => cb(snap.exists()),
    () => cb(false),
  );
}

export async function setSaved(uid: string, a: ArticleRef, saved: boolean): Promise<void> {
  const ref = doc(getDb(), 'users', uid, 'saved', articleIdFromUrl(a.url));
  if (saved) {
    await setDoc(ref, { url: a.url, title: a.title, source: a.source, savedAt: serverTimestamp() });
  } else {
    await deleteDoc(ref);
  }
}

export function subscribeSavedList(uid: string, cb: (items: SavedArticle[]) => void): () => void {
  const q = query(collection(getDb(), 'users', uid, 'saved'), orderBy('savedAt', 'desc'), limit(300));
  return onSnapshot(
    q,
    (snap) =>
      cb(
        snap.docs.map((d) => ({
          id: d.id,
          url: d.get('url'),
          title: d.get('title'),
          source: d.get('source'),
          savedAt: toDate(d.get('savedAt')),
        })),
      ),
    () => cb([]),
  );
}

// ---- Comments ----

export function subscribeComments(url: string, cb: (comments: Comment[]) => void, onError?: (e: Error) => void): () => void {
  const q = query(collection(getDb(), 'articles', articleIdFromUrl(url), 'comments'), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snap) =>
      cb(
        snap.docs.map((d) => ({
          id: d.id,
          uid: d.get('uid'),
          name: d.get('name') ?? 'Reader',
          country: d.get('country') ?? '',
          text: d.get('text') ?? '',
          createdAt: toDate(d.get('createdAt')),
          reportCount: d.get('reportCount') ?? 0,
        })),
      ),
    (e) => onError?.(e),
  );
}

export async function addComment(uid: string, profile: UserProfile | null, a: ArticleRef, text: string): Promise<void> {
  const clean = text.trim().slice(0, 2000);
  if (!clean) return;
  await registerRead(uid, a); // makes sure the article record exists
  const db = getDb();
  const id = articleIdFromUrl(a.url);
  const batch = writeBatch(db);
  batch.set(doc(collection(db, 'articles', id, 'comments')), {
    uid,
    name: profile?.name || 'Reader',
    country: profile?.country || '',
    text: clean,
    createdAt: serverTimestamp(),
    reportCount: 0,
  });
  batch.update(doc(db, 'articles', id), { commentCount: increment(1) });
  await batch.commit();
}

export async function deleteComment(url: string, commentId: string): Promise<void> {
  const db = getDb();
  const id = articleIdFromUrl(url);
  const batch = writeBatch(db);
  batch.delete(doc(db, 'articles', id, 'comments', commentId));
  batch.update(doc(db, 'articles', id), { commentCount: increment(-1) });
  await batch.commit();
}

/** One report per person per comment; enough reports hide the comment for everyone. */
export async function reportComment(uid: string, url: string, commentId: string): Promise<void> {
  const db = getDb();
  const articleId = articleIdFromUrl(url);
  const reportRef = doc(db, 'reports', `${articleId}_${commentId}_${uid}`);
  const commentRef = doc(db, 'articles', articleId, 'comments', commentId);
  await runTransaction(db, async (tx) => {
    const existing = await tx.get(reportRef);
    if (existing.exists()) return;
    tx.set(reportRef, { articleId, commentId, reporterUid: uid, createdAt: serverTimestamp() });
    tx.update(commentRef, { reportCount: increment(1) });
  });
}

/** Hides everything this person writes from the signed-in reader. */
export async function blockUser(uid: string, blockedUid: string): Promise<void> {
  await updateDoc(doc(getDb(), 'users', uid), { blocked: arrayUnion(blockedUid) });
}
