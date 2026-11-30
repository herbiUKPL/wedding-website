import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

// Visitor counts for the admin dashboard, kept privately in the data volume. No cookies and no IP addresses
// are stored: a visitor is a hash of their IP and browser with a random salt that is replaced every day, so
// the same person can be counted once a day but never followed from one day to the next.

const BOTS = /bot|crawl|spider|slurp|fetch|curl|wget|python|go-http|java\/|okhttp|axios|node-fetch|undici|headless|lighthouse|monitor|uptime|healthcheck|preview|facebookexternalhit|whatsapp|telegram|discord|skype|embedly|slack|scan/i;
const KEEP_DAYS = 400;
const MAX_SEEN = 50000;
const MAX_SOURCES = 100;
const TZ = 'Europe/London';

export const dayKey = (date = new Date()) => date.toLocaleDateString('en-CA', { timeZone: TZ });

// The last `n` London dates, oldest first. Counting back from noon UTC keeps clock changes from skipping a day.
export function lastDays(n) {
  const today = new Date(`${dayKey()}T12:00:00Z`);
  return Array.from({ length: n }, (_, i) => new Date(today.getTime() - (n - 1 - i) * 86400000).toISOString().slice(0, 10));
}

const SOURCES = [
  [/(^|\.)facebook\.com$|(^|\.)fb\.(com|me)$|messenger\.com$/, 'Facebook or Messenger'],
  [/(^|\.)instagram\.com$/, 'Instagram'],
  [/(^|\.)google\.[a-z.]+$/, 'Google'],
  [/(^|\.)bing\.com$/, 'Bing'],
  [/^t\.co$|(^|\.)x\.com$|(^|\.)twitter\.com$/, 'X'],
  [/(^|\.)linkedin\.com$|^lnkd\.in$/, 'LinkedIn'],
];

function sourceOf(referrer, ownHost) {
  let host;
  try {
    host = new URL(referrer).hostname.replace(/^www\./, '');
  } catch {
    return 'Direct, QR code or an app';
  }
  if (!host || host === ownHost) return 'Direct, QR code or an app';
  return SOURCES.find(([re]) => re.test(host))?.[1] || host;
}

// Referrer names come from visitors, so names like "constructor" must not pick up anything from Object itself.
const bump = (counts, key, by = 1) => {
  if (key === '__proto__') return;
  counts[key] = (Object.hasOwn(counts, key) ? counts[key] : 0) + by;
};

export class Stats {
  constructor(dataDir) {
    this.file = path.join(dataDir, 'stats.json');
    this.data = { days: {}, today: null };
    this.dirty = false;
    this.queue = Promise.resolve();
  }

  async init() {
    let text = null;
    try {
      text = await fs.readFile(this.file, 'utf8');
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    try {
      if (text !== null) Object.assign(this.data, JSON.parse(text));
    } catch {
      // Visitor counts aren't worth a website that won't start: keep the damaged file aside and count afresh.
      const aside = `${this.file}.damaged-${Date.now()}`;
      await fs.rename(this.file, aside);
      console.error(`stats.json couldn't be read: moved to ${path.basename(aside)}`);
    }
    setInterval(() => this.flush().catch((err) => console.error('stats not saved', err)), 60_000).unref();
  }

  isBot(req) {
    const ua = req.get('user-agent') || '';
    return !ua || BOTS.test(ua) || /prefetch|prerender/.test(req.get('sec-purpose') || req.get('purpose') || '');
  }

  day(key = dayKey()) {
    this.data.days[key] ??= { views: 0, visitors: 0, pages: {}, langs: {}, devices: {}, sources: {}, events: {} };
    return this.data.days[key];
  }

  // True the first time this visitor is seen today.
  newVisitor(ip, ua) {
    const key = dayKey();
    if (this.data.today?.date !== key) {
      this.data.today = { date: key, salt: crypto.randomBytes(16).toString('hex'), seen: [] };
      this.prune();
    }
    const id = crypto.createHash('sha256').update(`${this.data.today.salt}|${ip}|${ua}`).digest('base64url').slice(0, 16);
    // A Set alongside the saved list keeps each lookup fast; past the cap, new visitors aren't counted that day,
    // so made-up browsers or addresses can't grow the file without limit.
    if (this.seenFor !== this.data.today.date) {
      this.seenSet = new Set(this.data.today.seen);
      this.seenFor = this.data.today.date;
    }
    if (this.seenSet.has(id) || this.seenSet.size >= MAX_SEEN) return false;
    this.seenSet.add(id);
    this.data.today.seen.push(id);
    return true;
  }

  view(req, { page, ip, lang }) {
    const ua = req.get('user-agent') || '';
    const day = this.day();
    day.views += 1;
    bump(day.pages, page);
    bump(day.langs, lang);
    if (this.newVisitor(ip, ua)) {
      day.visitors += 1;
      bump(day.devices, /iPad|Tablet/i.test(ua) ? 'Tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'Phone' : 'Computer');
      const source = sourceOf(req.get('referer'), req.hostname?.replace(/^www\./, ''));
      // Referer is chosen by the visitor: cap the distinct sites kept per day.
      bump(day.sources, Object.hasOwn(day.sources, source) || Object.keys(day.sources).length < MAX_SOURCES ? source : 'Other');
    }
    this.dirty = true;
  }

  event(name, by = 1) {
    bump(this.day().events, name, by);
    this.dirty = true;
  }

  prune() {
    const oldest = lastDays(KEEP_DAYS)[0];
    for (const key of Object.keys(this.data.days)) if (key < oldest) delete this.data.days[key];
  }

  // Everything the dashboard needs for the last `n` days.
  summary(n) {
    const keys = lastDays(n);
    const days = keys.map((date) => ({ date, ...this.data.days[date] }));
    const sum = (field) => {
      const out = {};
      for (const d of days) for (const [k, v] of Object.entries(d[field] || {})) bump(out, k, v);
      return Object.entries(out).sort((a, b) => b[1] - a[1]);
    };
    const total = (field) => days.reduce((acc, d) => acc + (d[field] || 0), 0);
    const events = Object.fromEntries(sum('events'));
    return {
      days: days.map((d) => ({ date: d.date, visitors: d.visitors || 0, views: d.views || 0 })),
      visitors: total('visitors'),
      views: total('views'),
      today: this.data.days[dayKey()]?.visitors || 0,
      pages: sum('pages'),
      langs: sum('langs'),
      devices: sum('devices'),
      sources: sum('sources'),
      events,
      since: Object.keys(this.data.days).sort()[0] || null,
    };
  }

  // Queued like the other files, so a save at shutdown waits for one already running.
  flush() {
    const run = this.queue.catch(() => {}).then(async () => {
      if (!this.dirty) return;
      this.dirty = false;
      const tmp = `${this.file}.${crypto.randomBytes(4).toString('hex')}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(this.data));
      await fs.rename(tmp, this.file);
    });
    this.queue = run;
    return run;
  }
}
