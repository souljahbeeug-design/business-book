// Turns an article's web address into a stable ID, so every reader's comments,
// reactions and saves for the same article land on the same database record.

const TRACKING_PARAMS = /^(utm_[a-z]+|fbclid|gclid|mc_cid|mc_eid|ocid|cmpid|at_medium|at_campaign|ref|src)$/i;

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  const m = trimmed.match(/^(https?):\/\/([^/?#]+)([^?#]*)(\?[^#]*)?(#.*)?$/i);
  if (!m) return trimmed;
  const host = m[2]
    .toLowerCase()
    .replace(/^www\./, '')
    .replace(/:(80|443)$/, '');
  let path = m[3] || '/';
  if (path.length > 1) path = path.replace(/\/+$/, '');
  const params = (m[4] ?? '')
    .replace(/^\?/, '')
    .split('&')
    .filter((p) => p && !TRACKING_PARAMS.test(p.split('=')[0]))
    .sort();
  return `https://${host}${path}${params.length ? '?' + params.join('&') : ''}`;
}

function fnv1a32(s: string, seed: number): number {
  let h = seed >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** 16 hex characters, safe as a Firestore document ID. */
export function articleIdFromUrl(url: string): string {
  const n = normalizeUrl(url);
  const a = fnv1a32(n, 0x811c9dc5).toString(16).padStart(8, '0');
  const b = fnv1a32(n, 0x01234567).toString(16).padStart(8, '0');
  return a + b;
}
