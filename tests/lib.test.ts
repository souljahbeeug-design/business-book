import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFeed, sortByDate, decodeEntities, stripHtml } from '../src/lib/rss.ts';
import { articleIdFromUrl, normalizeUrl } from '../src/lib/articleId.ts';
import { matchesQuery, timeAgo, compactNumber, hostOf, birthdateError, emailError, fold } from '../src/lib/text.ts';

const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel><title>Test Times</title><link>https://example.com</link>
<item>
  <title><![CDATA[Central bank holds rates &amp; signals pause]]></title>
  <link>https://example.com/markets/rates?utm_source=rss</link>
  <description><![CDATA[<p>Policymakers <b>paused</b> on Tuesday.</p><img src="https://example.com/a.jpg">]]></description>
  <pubDate>Tue, 20 Oct 2026 08:00:00 +0000</pubDate>
</item>
<item>
  <title>Older story</title>
  <link>https://example.com/older</link>
  <description>Summary with &lt;b&gt;escaped&lt;/b&gt; html &amp;amp; entities</description>
  <media:content url="https://example.com/b.jpg" medium="image" />
  <pubDate>Mon, 19 Oct 2026 08:00:00 +0000</pubDate>
</item>
<item><title>No link item</title></item>
<item>
  <title>Newest story</title>
  <guid isPermaLink="true">https://example.com/newest</guid>
  <enclosure url="https://example.com/c.png" type="image/png" length="1"/>
  <pubDate>Wed, 21 Oct 2026 08:00:00 +0000</pubDate>
</item>
</channel></rss>`;

const ATOM = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>VRT-style feed</title>
  <entry>
    <title type="html">Belgian &amp; Dutch ministers meet</title>
    <link rel="self" href="https://example.be/self/1"/>
    <link rel="alternate" type="text/html" href="https://example.be/en/2026/10/19/ministers/"/>
    <updated>2026-10-19T14:05:57Z</updated>
    <summary>Talks on energy.</summary>
  </entry>
</feed>`;

const RDF = `<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/" xmlns:dc="http://purl.org/dc/elements/1.1/">
<item rdf:about="https://example.de/story-1"><title>RDF story</title><dc:date>2026-10-20T10:00:00Z</dc:date></item>
</rdf:RDF>`;

test('parses RSS 2.0 items, skipping ones without a link', () => {
  const items = parseFeed(RSS);
  assert.equal(items.length, 3);
  assert.equal(items[0].title, 'Central bank holds rates & signals pause');
  assert.equal(items[0].url, 'https://example.com/markets/rates?utm_source=rss');
  assert.equal(items[0].summary, 'Policymakers paused on Tuesday.');
  assert.equal(items[0].imageUrl, 'https://example.com/a.jpg');
  assert.equal(items[0].publishedAt, '2026-10-20T08:00:00.000Z');
  assert.equal(items[1].summary, 'Summary with escaped html & entities');
  assert.equal(items[1].imageUrl, 'https://example.com/b.jpg');
  assert.equal(items[2].url, 'https://example.com/newest');
  assert.equal(items[2].imageUrl, 'https://example.com/c.png');
});

test('parses Atom entries using the alternate link', () => {
  const items = parseFeed(ATOM);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Belgian & Dutch ministers meet');
  assert.equal(items[0].url, 'https://example.be/en/2026/10/19/ministers/');
  assert.equal(items[0].publishedAt, '2026-10-19T14:05:57.000Z');
  assert.equal(items[0].summary, 'Talks on energy.');
});

test('parses RSS 1.0 (RDF) items via rdf:about and dc:date', () => {
  const items = parseFeed(RDF);
  assert.equal(items.length, 1);
  assert.equal(items[0].url, 'https://example.de/story-1');
  assert.equal(items[0].publishedAt, '2026-10-20T10:00:00.000Z');
});

test('handles empty or broken input without throwing', () => {
  assert.deepEqual(parseFeed(''), []);
  assert.deepEqual(parseFeed('<html><body>Not a feed</body></html>'), []);
  assert.deepEqual(parseFeed('<rss><channel><item><title>cut off'), []);
});

test('sorts newest first, undated last', () => {
  const sorted = sortByDate([
    { id: 'a', publishedAt: '2026-10-19T00:00:00Z' },
    { id: 'b', publishedAt: null },
    { id: 'c', publishedAt: '2026-10-21T00:00:00Z' },
  ]);
  assert.deepEqual(
    sorted.map((x) => x.id),
    ['c', 'a', 'b'],
  );
});

test('decodes entities', () => {
  assert.equal(decodeEntities('Caf&#233; &#x2014; &rsquo;s &unknown;'), 'Café — ’s &unknown;');
  assert.equal(stripHtml('<p>a</p><script>bad()</script><p>b</p>'), 'a b');
});

test('article IDs ignore tracking params, www, trailing slash and hash', () => {
  const a = articleIdFromUrl('https://www.Example.com/news/story/?utm_source=x&id=5#top');
  const b = articleIdFromUrl('http://example.com/news/story?id=5');
  assert.equal(a, b);
  assert.match(a, /^[0-9a-f]{16}$/);
  assert.notEqual(articleIdFromUrl('https://example.com/a'), articleIdFromUrl('https://example.com/b'));
  assert.equal(normalizeUrl('https://example.com'), 'https://example.com/');
});

test('search matches name or country, accent-insensitive', () => {
  const item = { name: 'Le Soir', country: 'Belgium' };
  assert.ok(matchesQuery(item, 'belg'));
  assert.ok(matchesQuery(item, 'soir belgium'));
  assert.ok(!matchesQuery(item, 'kenya'));
  assert.ok(matchesQuery({ name: 'La Libre', country: 'Liège' }, 'liege'));
  assert.equal(fold(' ÉCOLE '), 'ecole');
});

test('time, numbers and hosts format for display', () => {
  const now = Date.parse('2026-10-21T12:00:00Z');
  assert.equal(timeAgo('2026-10-21T11:59:30Z', now), 'just now');
  assert.equal(timeAgo('2026-10-21T11:15:00Z', now), '45m');
  assert.equal(timeAgo('2026-10-21T07:00:00Z', now), '5h');
  assert.equal(timeAgo('2026-10-18T12:00:00Z', now), '3d');
  assert.equal(timeAgo(null, now), '');
  assert.equal(compactNumber(999), '999');
  assert.equal(compactNumber(2418), '2.4k');
  assert.equal(compactNumber(2000), '2k');
  assert.equal(compactNumber(48211), '48k');
  assert.equal(compactNumber(1250000), '1.2M');
  assert.equal(hostOf('https://www.Aljazeera.com/news/x'), 'aljazeera.com');
});

test('validates birthdate and email', () => {
  const now = new Date(Date.UTC(2026, 9, 21));
  assert.equal(birthdateError('1990-04-27', 13, now), null);
  assert.match(birthdateError('27/04/1990', 13, now) ?? '', /YYYY-MM-DD/);
  assert.match(birthdateError('2023-02-30', 13, now) ?? '', /does not exist/);
  assert.match(birthdateError('2015-01-01', 13, now) ?? '', /at least 13/);
  assert.equal(birthdateError('2013-10-21', 13, now), null);
  assert.match(birthdateError('2013-10-22', 13, now) ?? '', /at least 13/);
  assert.equal(emailError('a@b.co'), null);
  assert.ok(emailError('not-an-email'));
});
