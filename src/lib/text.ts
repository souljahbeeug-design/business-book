// Pure helpers (no React Native imports) so they can be unit-tested with Node.

/** Lower-case and strip accents, so "Liège" matches "liege". */
export function fold(s: string): string {
  const decomposed = typeof s.normalize === 'function' ? s.normalize('NFD') : s;
  return decomposed.replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export interface Searchable {
  name: string;
  country: string;
}

/** Every word of the query must appear in the name or the country. */
export function matchesQuery(item: Searchable, query: string): boolean {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const hay = fold(`${item.name} ${item.country}`);
  return words.every((w) => hay.includes(w));
}

export function timeAgo(iso: string | null | undefined, now: number = Date.now()): string {
  if (!iso) return '';
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '';
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function compactNumber(n: number): string {
  if (n < 1000) return String(n);
  if (n < 10000) return (Math.floor(n / 100) / 10).toFixed(1).replace(/\.0$/, '') + 'k';
  if (n < 1000000) return Math.floor(n / 1000) + 'k';
  return (Math.floor(n / 100000) / 10).toFixed(1).replace(/\.0$/, '') + 'M';
}

export function hostOf(url: string): string {
  const m = url.match(/^https?:\/\/([^/?#]+)/i);
  return m ? m[1].replace(/^www\./i, '').toLowerCase() : url;
}

/** Returns an error message, or null when the date is a valid YYYY-MM-DD at least `minAge` years ago. */
export function birthdateError(value: string, minAge = 13, now: Date = new Date()): string | null {
  const m = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return 'Enter your birthdate as YYYY-MM-DD, for example 1990-04-27.';
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) {
    return 'That date does not exist. Check the month and day.';
  }
  if (y < 1900 || date.getTime() > now.getTime()) return 'Enter a real birthdate.';
  let age = now.getUTCFullYear() - y;
  const beforeBirthday = now.getUTCMonth() < mo - 1 || (now.getUTCMonth() === mo - 1 && now.getUTCDate() < d);
  if (beforeBirthday) age -= 1;
  if (age < minAge) return `You must be at least ${minAge} years old to use Business Book.`;
  return null;
}

export function emailError(value: string): string | null {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? null : 'Enter a valid email address.';
}
