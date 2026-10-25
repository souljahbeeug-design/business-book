import { parseFeed, sortByDate, type FeedItem } from '../lib/rss';
import type { MediaHouse } from '../types';

export interface Headline extends FeedItem {
  mediaId: string;
  source: string;
}

const CACHE_MS = 5 * 60 * 1000;
const cache = new Map<string, { at: number; items: FeedItem[] }>();

export async function fetchFeed(url: string, force = false): Promise<FeedItem[]> {
  const hit = cache.get(url);
  if (hit && !force && Date.now() - hit.at < CACHE_MS) return hit.items;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8' },
    });
    if (!res.ok) throw new Error(`Feed returned ${res.status}`);
    const items = parseFeed(await res.text());
    cache.set(url, { at: Date.now(), items });
    return items;
  } finally {
    clearTimeout(timer);
  }
}

export async function headlinesFor(house: MediaHouse, force = false): Promise<Headline[]> {
  if (!house.feedUrl) return [];
  const items = await fetchFeed(house.feedUrl, force);
  return items.map((i) => ({ ...i, mediaId: house.id, source: house.name }));
}

/** Today's headlines across several media houses; a broken feed never blocks the others. */
export async function mergedHeadlines(houses: MediaHouse[], force = false, perSource = 8): Promise<Headline[]> {
  const results = await Promise.allSettled(houses.map((h) => headlinesFor(h, force)));
  const all: Headline[] = [];
  results.forEach((r) => {
    if (r.status === 'fulfilled') all.push(...sortByDate(r.value).slice(0, perSource));
  });
  return sortByDate(all);
}
