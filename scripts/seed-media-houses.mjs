// Loads data/media-houses.json into the Firestore "media_houses" collection.
// Run it again any time you edit the JSON file; existing entries are updated.
//
//   cd scripts
//   npm install
//   node seed-media-houses.mjs /path/to/service-account.json
//
// Add --prune to also delete media houses that are no longer in the JSON file.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import admin from 'firebase-admin';

const keyPath = process.argv[2];
const prune = process.argv.includes('--prune');
if (!keyPath || keyPath.startsWith('--')) {
  console.error('Usage: node seed-media-houses.mjs /path/to/service-account.json [--prune]');
  process.exit(1);
}

const here = path.dirname(fileURLToPath(import.meta.url));
const key = JSON.parse(await readFile(path.resolve(keyPath), 'utf8'));
const houses = JSON.parse(await readFile(path.join(here, '..', 'data', 'media-houses.json'), 'utf8'));

const problems = [];
const ids = new Set();
for (const h of houses) {
  if (!/^[a-z0-9-]+$/.test(h.id ?? '')) problems.push(`Bad id: ${JSON.stringify(h.id)} (use lowercase letters, digits, dashes)`);
  if (ids.has(h.id)) problems.push(`Duplicate id: ${h.id}`);
  ids.add(h.id);
  if (!h.name || !h.country) problems.push(`${h.id}: name and country are required`);
  if (!/^https:\/\//.test(h.website ?? '')) problems.push(`${h.id}: website must start with https://`);
  if (h.feedUrl !== null && !/^https?:\/\//.test(h.feedUrl ?? ''))
    problems.push(`${h.id}: feedUrl must be a web address or null`);
}
if (problems.length) {
  console.error('Fix these in data/media-houses.json first:\n- ' + problems.join('\n- '));
  process.exit(1);
}

admin.initializeApp({ credential: admin.credential.cert(key) });
const db = admin.firestore();
const col = db.collection('media_houses');

let batch = db.batch();
let n = 0;
for (const { id, ...data } of houses) {
  batch.set(col.doc(id), { ...data, feedUrl: data.feedUrl ?? null, paywall: !!data.paywall }, { merge: false });
  if (++n % 400 === 0) {
    await batch.commit();
    batch = db.batch();
  }
}
await batch.commit();
console.log(`Saved ${houses.length} media houses.`);

if (prune) {
  const existing = await col.get();
  const stale = existing.docs.filter((d) => !ids.has(d.id));
  for (const d of stale) await d.ref.delete();
  console.log(`Removed ${stale.length} media houses no longer in the file.`);
}
