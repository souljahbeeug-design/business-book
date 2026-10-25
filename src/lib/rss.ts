// Small, dependency-free RSS 2.0 / RSS 1.0 (RDF) / Atom parser.
// Kept free of React Native imports so it can be unit-tested with plain Node.

export interface FeedItem {
  title: string;
  url: string;
  summary: string;
  imageUrl: string | null;
  publishedAt: string | null; // ISO date string
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  hellip: '…',
  ndash: '–',
  mdash: '—',
  eacute: 'é',
  egrave: 'è',
  euml: 'ë',
  ouml: 'ö',
  uuml: 'ü',
  auml: 'ä',
  ccedil: 'ç',
  copy: '©',
  reg: '®',
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (match, code: string) => {
    if (code[0] === '#') {
      const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : match;
    }
    const named = NAMED_ENTITIES[code.toLowerCase()];
    return named ?? match;
  });
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function unwrapCdata(text: string): string {
  return text.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
}

/** Raw inner content of the first <name>…</name> in block (CDATA unwrapped, not decoded). */
function rawTag(block: string, name: string): string | null {
  const re = new RegExp(`<${escapeRegex(name)}(?:\\s[^>]*)?>([\\s\\S]*?)</${escapeRegex(name)}>`, 'i');
  const m = block.match(re);
  return m ? unwrapCdata(m[1]).trim() : null;
}

function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`\\s${escapeRegex(name)}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  if (!m) return null;
  return decodeEntities(m[2] ?? m[3] ?? '').trim();
}

/** All opening/self-closing tags named `name` in block, e.g. <media:content …/>. */
function openTags(block: string, name: string): string[] {
  const re = new RegExp(`<${escapeRegex(name)}(?:\\s[^>]*)?/?>`, 'gi');
  return block.match(re) ?? [];
}

export function stripHtml(html: string): string {
  // Some feeds escape their HTML (&lt;p&gt;), so strip tags both before and after decoding.
  const strip = (s: string) => s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ');
  const once = decodeEntities(strip(html));
  return decodeEntities(strip(once)).replace(/\s+/g, ' ').trim();
}

function text(block: string, name: string): string {
  const raw = rawTag(block, name);
  return raw ? stripHtml(raw) : '';
}

function isHttpUrl(u: string | null | undefined): u is string {
  return !!u && /^https?:\/\//i.test(u);
}

function findLink(block: string, isAtom: boolean): string | null {
  if (isAtom) {
    const links = openTags(block, 'link');
    const alternate = links.find((t) => {
      const rel = attr(t, 'rel');
      return !rel || rel === 'alternate';
    });
    const href = attr(alternate ?? links[0] ?? '', 'href');
    if (isHttpUrl(href)) return href;
  }
  const link = rawTag(block, 'link');
  if (link && isHttpUrl(decodeEntities(link))) return decodeEntities(link);
  // RSS 1.0 items carry the URL in rdf:about.
  const about = attr(block.slice(0, block.indexOf('>') + 1), 'rdf:about');
  if (isHttpUrl(about)) return about;
  const guid = rawTag(block, 'guid');
  if (guid && isHttpUrl(decodeEntities(guid))) return decodeEntities(guid);
  const id = rawTag(block, 'id');
  if (id && isHttpUrl(decodeEntities(id))) return decodeEntities(id);
  return null;
}

function findImage(block: string): string | null {
  for (const name of ['media:content', 'media:thumbnail']) {
    for (const tag of openTags(block, name)) {
      const url = attr(tag, 'url');
      const medium = attr(tag, 'medium');
      const type = attr(tag, 'type');
      if (isHttpUrl(url) && (!medium || medium === 'image') && (!type || type.startsWith('image'))) return url;
    }
  }
  for (const tag of openTags(block, 'enclosure')) {
    const url = attr(tag, 'url');
    const type = attr(tag, 'type') ?? '';
    if (isHttpUrl(url) && (type.startsWith('image') || /\.(jpe?g|png|webp|gif)(\?|$)/i.test(url))) return url;
  }
  const html = [
    rawTag(block, 'content:encoded'),
    rawTag(block, 'description'),
    rawTag(block, 'content'),
    rawTag(block, 'summary'),
  ]
    .filter(Boolean)
    .map((h) => decodeEntities(h as string))
    .join(' ');
  const img = html.match(/<img[^>]+src\s*=\s*["']([^"']+)["']/i);
  return img && isHttpUrl(img[1]) ? img[1] : null;
}

function findDate(block: string): string | null {
  for (const name of ['pubDate', 'published', 'updated', 'dc:date']) {
    const raw = rawTag(block, name);
    if (raw) {
      const t = Date.parse(decodeEntities(raw));
      if (!Number.isNaN(t)) return new Date(t).toISOString();
    }
  }
  return null;
}

export function parseFeed(xml: string, limit = 40): FeedItem[] {
  const isAtom = /<feed[\s>]/i.test(xml) && !/<rss[\s>]/i.test(xml);
  const blockRe = isAtom ? /<entry(?:\s[^>]*)?>[\s\S]*?<\/entry>/gi : /<item(?:\s[^>]*)?>[\s\S]*?<\/item>/gi;
  const blocks = xml.match(blockRe) ?? [];
  const items: FeedItem[] = [];
  const seen = new Set<string>();
  for (const block of blocks) {
    const url = findLink(block, isAtom);
    const title = text(block, 'title');
    if (!url || !title || seen.has(url)) continue;
    seen.add(url);
    const summaryRaw = text(block, 'description') || text(block, 'summary') || text(block, 'content');
    items.push({
      title,
      url,
      summary: summaryRaw.length > 280 ? summaryRaw.slice(0, 277).trimEnd() + '…' : summaryRaw,
      imageUrl: findImage(block),
      publishedAt: findDate(block),
    });
    if (items.length >= limit) break;
  }
  return items;
}

/** Newest first; items without a date go last, keeping their feed order. */
export function sortByDate<T extends { publishedAt: string | null }>(items: T[]): T[] {
  return items
    .map((item, i) => ({ item, i }))
    .sort((a, b) => {
      const ta = a.item.publishedAt ? Date.parse(a.item.publishedAt) : -Infinity;
      const tb = b.item.publishedAt ? Date.parse(b.item.publishedAt) : -Infinity;
      if (ta === tb) return a.i - b.i;
      return tb - ta;
    })
    .map(({ item }) => item);
}
