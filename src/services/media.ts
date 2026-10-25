import { collection, getDocs, doc, setDoc, deleteDoc, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { getDb } from '../firebase';
import type { MediaHouse, ReadListEntry } from '../types';
import bundled from '../../data/media-houses.json';

let cache: MediaHouse[] | null = null;

function sortHouses(list: MediaHouse[]): MediaHouse[] {
  return [...list].sort((a, b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name));
}

/**
 * The media house database lives in Firestore (collection "media_houses") so it can
 * be updated without releasing a new app. Until it's seeded, or when offline, the
 * list bundled with the app is used.
 */
export async function loadMediaHouses(force = false): Promise<MediaHouse[]> {
  if (cache && !force) return cache;
  try {
    const snap = await getDocs(collection(getDb(), 'media_houses'));
    const remote = snap.docs.map((d) => ({ ...(d.data() as Omit<MediaHouse, 'id'>), id: d.id }));
    cache = sortHouses(remote.length > 0 ? remote : (bundled as MediaHouse[]));
  } catch {
    cache = sortHouses(bundled as MediaHouse[]);
  }
  return cache;
}

export function findMediaHouse(id: string): MediaHouse | undefined {
  return (cache ?? (bundled as MediaHouse[])).find((m) => m.id === id);
}

export function subscribeReadList(uid: string, cb: (entries: ReadListEntry[]) => void): () => void {
  const q = query(collection(getDb(), 'users', uid, 'readList'), orderBy('addedAt', 'asc'));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ id: d.id, name: d.get('name'), country: d.get('country') }))),
    () => cb([]),
  );
}

export async function addToReadList(uid: string, m: MediaHouse): Promise<void> {
  await setDoc(doc(getDb(), 'users', uid, 'readList', m.id), {
    name: m.name,
    country: m.country,
    addedAt: serverTimestamp(),
  });
}

export async function removeFromReadList(uid: string, mediaId: string): Promise<void> {
  await deleteDoc(doc(getDb(), 'users', uid, 'readList', mediaId));
}
