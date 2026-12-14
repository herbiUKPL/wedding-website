import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ZipArchive } from 'archiver';
import express from 'express';
import multer from 'multer';
import QRCode from 'qrcode';
import { AccountError, accounts } from './accounts.js';
import {
  adminOf, albumLinkToken, checkAlbumLinkToken, checkGuestPassword, clientIp, endSession, ensureVisitor, failureLimit, findAdmin, hasRole,
  rateLimit, startSession, visitorOf,
} from './auth.js';
import { config } from './config.js';
import { Cover } from './cover.js';
import { faviconSvg, themeCss2 } from './theme.js';
import { activeLangs, allLangs, describeLang, dictionaries, fill, LANGUAGES, pickLang, rememberLang } from './i18n/index.js';
import { Settings } from './settings.js';
import { launchPatch, sendLaunchPing } from './launch-ping.js';
import { SECTIONS } from './content-schema.js';
import { SiteContent, ValidationError } from './sitecontent.js';
import { content } from './content.js';
import { MailError, Notifier } from './notify.js';
import { Rsvps } from './rsvp.js';
import { Social } from './social.js';
import { dayKey, Stats } from './stats.js';
import { Busy, DiskFull, SIZES, Store, UnsupportedImage } from './store.js';
import {
  adminCommentsPage, adminContentPage, adminRsvpPage, rsvpPage, adminLoginPage, SETTINGS_SECTIONS, setupPage, adminPhotosPage, adminSettingsPage, adminSharePage, adminWhatsNewPage, adminVisitorsPage, albumPage, dayPage, galleryPage, homePage, lockPage,
  maintenancePage, notFoundPage,
} from './views/pages.js';
import { asset, url } from './views/layout.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
await accounts.init();
const cover = new Cover(config.dataDir, path.join(root, 'public/img/hero.jpg'));
await cover.init();
const store = new Store(config.dataDir);
await store.init();
const settings = new Settings(config.dataDir);
await settings.init();
const stats = new Stats(config.dataDir);
await stats.init();
const social = new Social(config.dataDir);
await social.init();
const notifier = new Notifier(config.dataDir);
await notifier.init();
const rsvps = new Rsvps(config.dataDir);
await rsvps.init();
const siteContent = new SiteContent(config.dataDir);
await siteContent.init();
notifier.setSite({ title: `${content.names[0]} & ${content.names[1]}`, url: config.publicUrl || settings.values.publicUrl || '' });

const app = express();
app.disable('x-powered-by');
// Trust exactly the reverse proxy in front (NPM, Caddy): one hop by default, so the client address is the one
// that proxy saw and a client can't choose its own rate-limit key with X-Forwarded-For. Set TRUST_PROXY=false
// when the app is reached directly with no proxy.
app.set('trust proxy', config.trustProxy);

app.use((req, res, next) => {
  res.set({
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' https://fonts.googleapis.com",
      'font-src https://fonts.gstatic.com',
      "img-src 'self' blob: data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'none'",
      "form-action 'self'",
    ].join('; '),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'X-Robots-Tag': 'noindex, nofollow',
  });
  // Only over HTTPS (as seen by the proxy), and only for this host: sibling sites are left alone.
  if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000');
  next();
});

// Refuse cross-site writes. Cookies are SameSite=Lax already; this also covers old browsers.
app.use((req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  const origin = req.get('origin');
  if (origin) {
    let host = null;
    try { host = new URL(origin).host; } catch { /* "null" or malformed: refuse below */ }
    if (host !== String(req.get('host')).toLowerCase()) return res.status(403).send('Cross-site request refused');
  }
  next();
});

const r = express.Router();

// Language: ?lang=pl from the switcher is remembered in a cookie, then the clean URL reloads.
r.use((req, res, next) => {
  if (req.method === 'GET' && activeLangs().includes(req.query.lang)) {
    rememberLang(res, req.query.lang);
    const target = new URL(req.originalUrl, 'http://local');
    target.searchParams.delete('lang');
    // Collapse leading slashes so //evil.example/ can never become an off-site redirect.
    const cleanPath = '/' + target.pathname.replace(/^[/\\]+/, '');
    return res.redirect(303, cleanPath + target.search);
  }
  req.lang = pickLang(req);
  req.t = dictionaries[req.lang];
  res.set({ 'Content-Language': req.lang, Vary: 'Cookie, Accept-Language' });
  next();
});

// Signed-in pages and invitation replies are never kept by the browser or a shared cache: after signing out,
// Back must not show them. Photos set their own caching below.
const PRIVATE_PAGES = /^\/(admin|album|rsvp\/|setup)/;
r.use((req, res, next) => {
  if (PRIVATE_PAGES.test(req.path)) res.set('Cache-Control', 'no-store');
  next();
});

// A fresh install has no admin yet: every page leads to the setup wizard, which asks for a one-time code
// printed in the server log, so only whoever runs the server can claim the website.
let setupCode = null;
async function prepareSetup() {
  if (!accounts.needsSetup) return;
  setupCode = crypto.randomBytes(6).toString('hex').toUpperCase().replace(/(.{4})(?=.)/g, '$1-');
  await fs.writeFile(path.join(config.dataDir, 'setup-code.txt'), `${setupCode}\n`, { mode: 0o600 });
  console.log(`\n  New website: open ${config.base || ''}/setup and enter the setup code ${setupCode}\n`);
}
await prepareSetup();

const OPEN_DURING_SETUP = /^\/(assets\/|healthz$|robots\.txt$|setup$|theme\.css$|favicon\.svg$)/;
r.use((req, res, next) => {
  if (!accounts.needsSetup || OPEN_DURING_SETUP.test(req.path)) return next();
  if (req.method !== 'GET') return res.status(503).json({ error: 'This website isn’t set up yet.' });
  res.redirect(303, url('setup'));
});

// Maintenance mode: guests get a friendly "back soon" page; the two of us can still use everything.
const OPEN_DURING_MAINTENANCE = /^\/(assets\/|healthz$|robots\.txt$|theme\.css$|favicon\.svg$|admin(\/|$)|login$|signin$|sign-in$)/;
r.use((req, res, next) => {
  if (!settings.maintenance || hasRole(req, 'admin') || OPEN_DURING_MAINTENANCE.test(req.path)) return next();
  res.status(503).set({ 'Retry-After': '600', 'Cache-Control': 'no-store' });
  if (req.path.includes('/api/') || req.method !== 'GET') return res.json({ error: req.t.maintenance.text });
  res.type('html').send(String(maintenancePage(view(req, { soon: !settings.launched }))));
});

// Count guests' page views for the Visitors dashboard: not the two of us, not bots or link previews.
const TRACKED = { '/': 'Home', '/day': 'The day', '/photos': 'Public gallery', '/album': 'Album', '/rsvp': 'RSVP' };
r.use((req, res, next) => {
  const name = req.method === 'GET' && TRACKED[req.path];
  if (name && !hasRole(req, 'admin') && !stats.isBot(req)) {
    res.on('finish', () => {
      if (res.statusCode !== 200) return;
      const page = name === 'Album' && !hasRole(req, 'guest') ? 'Album sign-in' : name;
      stats.view(req, { page, ip: clientIp(req), lang: req.lang });
    });
  }
  next();
});

function view(req, extra = {}) {
  const notice = !settings.maintenance || !hasRole(req, 'admin') ? ''
    : settings.launched ? 'Maintenance mode is on: guests see a “Back soon” page.'
      : 'Your website isn’t open to guests yet: they see a “Coming soon” page. Open it in Settings → Website when you’re ready.';
  return { t: req.t, lang: req.lang, notice, ...extra };
}
const page = (render) => (req, res) => res.type('html').send(String(render(view(req))));
const tooMany = (req) => dictionaries[pickLang(req)].errors.tooMany;
// Separate buckets, counting only wrong attempts: guests sharing the venue wifi never lock each other (or us) out.
const albumLoginLimit = failureLimit({ windowMs: 15 * 60 * 1000, max: 30, message: tooMany });
const albumJoinLimit = failureLimit({ windowMs: 15 * 60 * 1000, max: 30, message: tooMany });
const adminLoginLimit = failureLimit({ windowMs: 15 * 60 * 1000, max: 10, message: tooMany });
// Per IP, and the whole venue may share one IP.
const uploadLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 3000, message: tooMany });
const likeLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 600, message: tooMany });
const commentLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 30, message: tooMany });
const form = express.urlencoded({ extended: false, limit: '4kb' });

function needs(role, { api = false } = {}) {
  return (req, res, next) => {
    if (hasRole(req, role)) return next();
    if (api) return res.status(401).json({ error: req.t.errors.signIn });
    res.redirect(303, `${config.base}/${role === 'admin' ? 'admin' : 'album'}`);
  };
}

// Scripts and styles are re-checked on every visit (a quick 304 when unchanged), so after a deploy no browser
// mixes new scripts with an old stylesheet. Images and fonts can be cached for an hour.
r.use('/assets', express.static(path.join(root, 'public'), {
  maxAge: config.dev ? 0 : '1h',
  index: false,
  setHeaders: (res, file) => { if (/\.(css|js)$/.test(file)) res.set('Cache-Control', 'no-cache'); },
}));
r.get('/healthz', (req, res) => res.type('text').send('ok'));
// The accent colour and the initials favicon, made from Settings. The ?c= in their links changes with them.
r.get('/theme.css', (req, res) => res.type('css').set('Cache-Control', 'public, max-age=86400').send(themeCss2({ accent: content.accent, font: content.font, langs: activeLangs() })));
r.get('/favicon.svg', (req, res) => res.type('image/svg+xml').set('Cache-Control', 'public, max-age=86400').send(faviconSvg(content.names, content.accent)));

// Search engines may fetch pages so they see the noindex header; AI crawlers are asked to stay out entirely.
const AI_CRAWLERS = ['GPTBot', 'ChatGPT-User', 'OAI-SearchBot', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'anthropic-ai',
  'Google-Extended', 'Applebot-Extended', 'CCBot', 'PerplexityBot', 'Perplexity-User', 'Bytespider', 'meta-externalagent',
  'Amazonbot', 'cohere-ai', 'Diffbot', 'img2dataset', 'Timpibot', 'YouBot', 'DuckAssistBot', 'MistralAI-User'];
const robotsTxt = [
  ...AI_CRAWLERS.map((ua) => `User-agent: ${ua}\nDisallow: /\n`),
  'User-agent: *\nDisallow: /album\nDisallow: /admin\nDisallow: /photos/\n',
].join('\n');
r.get('/robots.txt', (req, res) => res.type('text').send(robotsTxt));

// The home page photo: an uploaded one from /data, else the one shipped in public/img, else none.
function coverPhoto() {
  if (!cover.current) return null;
  if (!cover.custom) return { src: asset('img/hero.jpg'), ...cover.size };
  return { src: `${url('cover.jpg')}?v=${cover.version}`, ...cover.size };
}

r.get('/', (req, res) => {
  const { photos } = store.list({ status: 'approved', isPublic: true, limit: 6 });
  res.type('html').send(String(homePage(view(req, { publicPhotos: photos.map(publicPhoto), cover: coverPhoto() }))));
});

r.get('/cover.jpg', (req, res) => {
  if (!cover.custom) return res.sendStatus(404);
  res.sendFile(cover.file, { headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } });
});

// ---- Public gallery: approved photos you've marked public. No password. ----

r.get('/photos', page(galleryPage));

r.get('/api/public-photos', (req, res) => {
  const cursor = Math.max(0, Number.parseInt(req.query.cursor, 10) || 0);
  const { photos, next } = store.list({ status: 'approved', isPublic: true, cursor });
  res.json({ photos: photos.map(withSocial(req)), next });
});

r.get('/photos/:id/:size', (req, res) => {
  const photo = store.get(req.params.id);
  if (!photo || !photo.public || photo.status !== 'approved' || !['thumb', 'display'].includes(req.params.size)) {
    return res.sendStatus(404);
  }
  res.sendFile(store.file(photo, req.params.size), { headers: { 'Cache-Control': 'public, max-age=3600' } });
});
r.get('/day', page(dayPage));

// ---- RSVP (when switched on in Settings) ----

const rsvpOn = () => content.sections?.rsvp === true;
const rsvpClosed = () => Boolean(content.rsvp?.deadline) && dayKey() > content.rsvp.deadline;
const rsvpOpen = () => content.rsvp?.open === true;
const MAX_OPEN_REPLIES = 1000;
const rsvpLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 30, message: tooMany });
const rsvpCodeLimit = failureLimit({ windowMs: 15 * 60 * 1000, max: 20, message: tooMany });
const rsvpForm = express.urlencoded({ extended: false, limit: '8kb' });
const rsvpOff = (req, res, next) => (rsvpOn() ? next() : res.status(404).type('html').send(String(notFoundPage(view(req)))));

const rsvpNote = (f, invite) => `${invite ? `${invite.name} (invitation)` : `${f.name} (open form)`}: ${f.attending ? `coming, ${f.party} ${f.party === 1 ? 'person' : 'people'}` : 'can’t come'}${f.diet ? `. Diet: ${f.diet}` : ''}`;

// Reads a reply from the form. Only the parts of the day in `allowed` count, and the party can't exceed `maxParty`.
function rsvpFields(req, { allowed, maxParty }) {
  const b = req.body || {};
  const fields = {
    name: cleanText(b.name, 120),
    attending: b.attending === 'yes' ? true : b.attending === 'no' ? false : null,
    party: Math.min(maxParty, Math.max(1, Number.parseInt(b.party, 10) || 1)),
    events: [...new Set([].concat(b.events || []).map(Number))].filter((i) => allowed.includes(i)).sort((x, y) => x - y),
    diet: cleanText(b.diet, 300),
    email: /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(String(b.email || '').trim()) ? String(b.email).trim().slice(0, 200) : '',
    message: String(b.message || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 1000),
    lang: req.lang,
  };
  // With only one part of the day on offer there's no question to answer: it's that one.
  if (content.rsvp?.askEvents === false || allowed.length === 1) fields.events = [...allowed];
  if (!fields.attending) Object.assign(fields, { party: 0, events: [] });
  const error = !fields.name ? req.t.rsvp.needName : fields.attending === null ? req.t.rsvp.needAttending : '';
  return { fields, error };
}

r.get('/rsvp', rsvpOff, (req, res) => {
  const reply = rsvps.replyFor({ visitor: visitorOf(req) });
  res.type('html').send(String(rsvpPage(view(req, { reply: rsvpOpen() ? reply : null, sent: req.query.sent === '1', closed: rsvpClosed(), open: rsvpOpen() }))));
});

r.post('/rsvp', rsvpOff, rsvpLimit, rsvpForm, async (req, res) => {
  if (!rsvpOpen() || rsvpClosed()) return res.redirect(303, url('rsvp'));
  // Bots fill in the hidden "website" box; pretend it worked.
  if (req.body?.website) return res.redirect(303, `${url('rsvp')}?sent=1`);
  const { fields, error } = rsvpFields(req, { allowed: content.rsvp?.openEvents || [], maxParty: 10 });
  const reply = rsvps.replyFor({ visitor: visitorOf(req) });
  // The open form is for one wedding's guests: past this many replies, new ones are taken as spam.
  if (!reply && rsvps.openReplies().length >= MAX_OPEN_REPLIES) {
    return res.status(429).type('html').send(String(rsvpPage(view(req, { closed: true, open: true }))));
  }
  if (error) return res.status(400).type('html').send(String(rsvpPage(view(req, { reply, error, values: req.body, open: true }))));
  await rsvps.upsert({ visitor: ensureVisitor(req, res) }, fields);
  if (!hasRole(req, 'admin')) {
    stats.event('rsvp');
    notifier.note('rsvps', rsvpNote(fields, null)).catch(() => {});
  }
  res.redirect(303, `${url('rsvp')}?sent=1`);
});

// The code typed from a paper invitation leads to that invitation's own page.
r.post('/rsvp/code', rsvpOff, rsvpCodeLimit, rsvpForm, (req, res) => {
  const invite = rsvps.inviteByCode(req.body?.code);
  if (invite) return res.redirect(303, url(`rsvp/${invite.code}`));
  req.failedAttempt();
  res.status(400).type('html').send(String(rsvpPage(view(req, { codeError: req.t.rsvp.codeWrong, closed: rsvpClosed(), open: rsvpOpen() }))));
});

r.get('/rsvp/:code', rsvpOff, rsvpCodeLimit, (req, res) => {
  const invite = rsvps.inviteByCode(req.params.code);
  if (!invite) {
    req.failedAttempt();
    return res.status(404).type('html').send(String(rsvpPage(view(req, { codeError: req.t.rsvp.codeWrong, closed: rsvpClosed(), open: rsvpOpen() }))));
  }
  if (req.params.code !== invite.code) return res.redirect(301, url(`rsvp/${invite.code}`));
  const reply = rsvps.replyFor({ inviteId: invite.id });
  res.type('html').send(String(rsvpPage(view(req, { invite, reply, sent: req.query.sent === '1', closed: rsvpClosed() }))));
});

r.post('/rsvp/:code', rsvpOff, rsvpCodeLimit, rsvpLimit, rsvpForm, async (req, res) => {
  const invite = rsvps.inviteByCode(req.params.code);
  if (!invite) {
    req.failedAttempt();
    return res.sendStatus(404);
  }
  if (rsvpClosed()) return res.redirect(303, url(`rsvp/${invite.code}`));
  if (req.body?.website) return res.redirect(303, `${url(`rsvp/${invite.code}`)}?sent=1`);
  const { fields, error } = rsvpFields(req, { allowed: invite.events, maxParty: invite.max || 1 });
  const reply = rsvps.replyFor({ inviteId: invite.id });
  if (error) return res.status(400).type('html').send(String(rsvpPage(view(req, { invite, reply, error, values: req.body }))));
  await rsvps.upsert({ inviteId: invite.id }, fields);
  if (!hasRole(req, 'admin')) {
    stats.event('rsvp');
    notifier.note('rsvps', rsvpNote(fields, invite)).catch(() => {});
  }
  res.redirect(303, `${url(`rsvp/${invite.code}`)}?sent=1`);
});

// ---- Album (guests) ----

r.get('/album', (req, res) => {
  if (!hasRole(req, 'guest')) return res.type('html').send(String(lockPage(view(req))));
  res.type('html').send(String(albumPage(view(req, { adminName: adminOf(req)?.name }))));
});

r.post('/album/login', albumLoginLimit, form, (req, res) => {
  if (checkGuestPassword(req.body?.password)) {
    // An admin opening the album keeps their admin session.
    if (!hasRole(req, 'admin')) startSession(res, 'guest');
    stats.event('albumPassword');
    return res.redirect(303, `${config.base}/album`);
  }
  req.failedAttempt();
  console.warn(`album login failed from ${clientIp(req)}`);
  res.status(401).type('html').send(String(lockPage(view(req, { error: req.t.lock.wrong }))));
});

// The link in the album QR code: signs the guest in and opens the album.
r.get('/album/join/:token', albumJoinLimit, (req, res) => {
  if (checkAlbumLinkToken(req.params.token)) {
    if (!hasRole(req, 'admin')) startSession(res, 'guest');
    stats.event('albumLink');
    return res.redirect(303, `${config.base}/album`);
  }
  req.failedAttempt();
  res.status(404).type('html').send(String(lockPage(view(req, { error: req.t.lock.expired }))));
});

r.get('/album/api/photos', needs('guest', { api: true }), (req, res) => {
  const cursor = Math.max(0, Number.parseInt(req.query.cursor, 10) || 0);
  const fromUs = req.query.filter === 'us' ? true : undefined;
  const { photos, next } = store.list({ status: 'approved', fromUs, cursor });
  res.json({ photos: photos.map(withSocial(req, { comments: true })), next });
});

// The website's address: PUBLIC_URL if set, else the one saved in Settings, else this request's.
const requestUrl = (req) => `${req.protocol}://${req.get('host')}${config.base}`;
const siteUrl = (req) => config.publicUrl || settings.values.publicUrl || requestUrl(req);

function shareLinks(req) {
  const base = siteUrl(req);
  return { site: base, album: `${base}/album/join/${albumLinkToken()}`, albumPassword: accounts.albumPassword };
}

// "Zoë & Sam" → "zoe-sam", for download file names.
const fileSlug = () => content.names.join('-').normalize('NFKD').replace(/[^\w-]+/g, '').replace(/-+/g, '-').toLowerCase().replace(/^-|-$/g, '') || 'our';
const cleanText = (value, max) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
const publicPhoto = (p) => ({ id: p.id, by: p.by, caption: p.caption || '', fromUs: p.fromUs, width: p.width, height: p.height });
// Adds hearts (and, inside the album, the number of approved comments) to a photo for the guest pages.
const withSocial = (req, { comments = false } = {}) => (p) => ({
  ...publicPhoto(p),
  likes: social.likes(p.id),
  liked: social.liked(p.id, visitorOf(req)),
  ...(comments ? { comments: social.approvedCount(p.id) } : {}),
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 40 * 1024 * 1024, files: 1, fields: 4, fieldSize: 1024 },
});

// Upload bodies are held in memory until rendered, so only a few are accepted at once; the rest are asked to
// retry shortly (the uploader does that by itself) instead of queuing in memory. A slot is held until the photo
// is saved or refused, even if the guest goes away meanwhile, so dropped connections can't pile photos up.
const MAX_UPLOADS = Number(process.env.MAX_UPLOADS || 6);
let activeUploads = 0;
const busy = (req, res) => res.status(503).set('Retry-After', '3').json({ error: req.t.errors.busy, retry: true });
function uploadSlot(req, res, next) {
  if (activeUploads >= MAX_UPLOADS) return busy(req, res);
  activeUploads += 1;
  let done = false;
  req.releaseSlot = () => { if (!done) { done = true; activeUploads -= 1; } };
  res.on('finish', req.releaseSlot);
  // Gone before the photo had fully arrived: nothing will be rendered, so the slot is free.
  res.on('close', () => { if (!req.complete) req.releaseSlot(); });
  next();
}

r.post('/album/api/upload', needs('guest', { api: true }), uploadLimit, uploadSlot, upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: req.t.errors.noPhoto });
    // The guest's connection dropped: their uploader sends it again, so don't render this copy.
    if (req.socket.destroyed) return;
    const admin = adminOf(req);
    // An admin can also add photos a guest sent them directly, credited to that guest (or to no one).
    const forGuest = Boolean(admin) && req.body?.takenBy === 'guest';
    const photo = await store.add(req.file.buffer, {
      by: admin && !forGuest ? admin.name : cleanText(req.body?.by, 60),
      status: admin ? 'approved' : 'pending',
      fromUs: Boolean(admin) && !forGuest,
      uploadedBy: admin?.id,
    });
    if (!admin) {
      stats.event('guestUpload');
      notifier.note('photos', `Photo from ${cleanText(req.body?.by, 60) || 'a guest'}`).catch(() => {});
    }
    res.status(201).json({ id: photo.id, status: photo.status });
  } catch (err) {
    if (err instanceof Busy) return busy(req, res);
    if (err instanceof UnsupportedImage) {
      console.warn(`rejected upload ${req.file.originalname} (${err.message}): ${err.cause?.message}`);
      return res.status(415).json({ error: fill(req.t.errors.unsupported, { file: req.file.originalname }) });
    }
    if (err instanceof DiskFull) {
      console.error('upload refused: server disk nearly full');
      return res.status(507).json({ error: req.t.errors.server });
    }
    throw err;
  } finally {
    req.releaseSlot();
  }
});

r.get('/album/photo/:id/:size', needs('guest'), (req, res) => {
  const photo = store.get(req.params.id);
  if (!photo || !SIZES.includes(req.params.size)) return res.sendStatus(404);
  if (photo.status !== 'approved' && !hasRole(req, 'admin')) return res.sendStatus(404);
  res.sendFile(store.file(photo, req.params.size), {
    headers: { 'Cache-Control': 'private, max-age=31536000, immutable' },
  });
});

// Each download reads every original, so only a few run at once: two per address (guests on the venue wifi
// share one), three in all.
const zipLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 60, message: tooMany });
const zipsByIp = new Map();
let activeZips = 0;
r.get('/album/download.zip', needs('guest'), zipLimit, (req, res, next) => {
  const ip = clientIp(req);
  if (activeZips >= 3 || (zipsByIp.get(ip) || 0) >= 2) {
    res.set('Retry-After', '30');
    return res.status(429).type('text').send(req.t.errors.busy);
  }
  activeZips += 1;
  zipsByIp.set(ip, (zipsByIp.get(ip) || 0) + 1);
  const { photos } = store.list({ status: 'approved', limit: Infinity });
  if (!hasRole(req, 'admin')) stats.event('download');
  res.attachment(`${fileSlug()}-wedding.zip`);
  // Ask nginx-based proxies (NPM) to stream rather than spool the whole zip to their disk.
  res.set('X-Accel-Buffering', 'no');
  const zip = new ZipArchive({ store: true });
  let done = false;
  const release = () => {
    if (done) return;
    done = true;
    activeZips -= 1;
    const left = zipsByIp.get(ip) - 1;
    if (left > 0) zipsByIp.set(ip, left);
    else zipsByIp.delete(ip);
  };
  res.on('finish', release);
  res.on('close', () => {
    release();
    clearInterval(watch);
    // The guest went away: stop reading the album.
    if (!res.writableFinished) zip.abort();
  });
  // A download that makes no progress for a minute, or runs past an hour, is ended so it can't hold a slot
  // for ever.
  const started = Date.now();
  let sent = -1;
  let lastProgress = started;
  const watch = setInterval(() => {
    if (zip.pointer() !== sent) {
      sent = zip.pointer();
      lastProgress = Date.now();
    }
    if (Date.now() - lastProgress > 60_000 || Date.now() - started > 60 * 60 * 1000) {
      zip.abort();
      res.destroy();
    }
  }, 10_000);
  watch.unref();
  zip.on('error', (err) => { release(); next(err); });
  zip.pipe(res);
  photos.reverse().forEach((p, i) => {
    const who = (p.by || 'guest').normalize('NFKD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
    zip.file(store.file(p, 'original'), { name: `${String(i + 1).padStart(4, '0')}-${who || 'guest'}.jpg` });
  });
  zip.finalize();
});

// ---- Hearts and comments ----

// Anyone who can see a photo can heart it: album guests, or everyone for photos in the public gallery.
const canSee = (req, photo) => photo?.status === 'approved' && (photo.public || hasRole(req, 'guest'));

r.post('/api/photos/:id/like', likeLimit, express.json({ limit: '1kb' }), async (req, res) => {
  const photo = store.get(req.params.id);
  if (!canSee(req, photo) || typeof req.body?.liked !== 'boolean') return res.sendStatus(404);
  const visitor = ensureVisitor(req, res);
  if (await social.setLike(photo.id, visitor, req.body.liked) && req.body.liked && !hasRole(req, 'admin')) stats.event('like');
  res.json({ likes: social.likes(photo.id), liked: social.liked(photo.id, visitor) });
});

r.get('/album/api/photos/:id/comments', needs('guest', { api: true }), (req, res) => {
  const photo = store.get(req.params.id);
  if (!canSee(req, photo)) return res.sendStatus(404);
  res.json({ comments: social.commentsFor(photo.id, visitorOf(req)) });
});

r.post('/album/api/photos/:id/comments', needs('guest', { api: true }), commentLimit, express.json({ limit: '4kb' }), async (req, res) => {
  const photo = store.get(req.params.id);
  if (!canSee(req, photo)) return res.sendStatus(404);
  const name = cleanText(req.body?.name, 60);
  // Keep line breaks in comments, but no runs of blank lines.
  const text = String(req.body?.text || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 600);
  if (!name || !text) return res.status(400).json({ error: req.t.errors.commentEmpty });
  const comment = await social.addComment({ photoId: photo.id, name, text, visitor: ensureVisitor(req, res) });
  if (!hasRole(req, 'admin')) {
    stats.event('comment');
    notifier.note('comments', `${name}: “${text.replace(/\s+/g, ' ').slice(0, 140)}”`).catch(() => {});
  }
  res.status(201).json({ comment: { id: comment.id, name, text, createdAt: comment.createdAt, pending: true } });
});

// ---- Admin ----

// The admin pages, photos first. Signed-out visitors get the admin sign-in.
const adminPages = {
  '/admin': adminPhotosPage, '/admin/comments': adminCommentsPage, '/admin/visitors': adminVisitorsPage, '/admin/share': adminSharePage,
  '/admin/content': adminContentPage, '/admin/settings': adminSettingsPage, '/admin/rsvp': adminRsvpPage,
  '/admin/whats-new': adminWhatsNewPage,
};
const CONTENT_SECTIONS = SECTIONS.map((s) => s.id).filter((id) => !SETTINGS_SECTIONS.includes(id));
const RANGES = [7, 30, 90];
r.get(Object.keys(adminPages), (req, res) => {
  if (!hasRole(req, 'admin')) return res.type('html').send(String(adminLoginPage()));
  notifier.setSite({ title: `${content.names[0]} & ${content.names[1]}`, url: siteUrl(req) });
  const render = adminPages[req.path.replace(/\/$/, '').toLowerCase()];
  res.type('html').send(String(render({
    adminName: adminOf(req).name,
    counts: { ...store.counts(), comments: social.counts().pending, rsvps: rsvps.replies.length, invites: rsvps.invites.length },
    rsvps,
    // 'soon' while a new website hasn't been opened yet, 'on' for maintenance mode, false when open.
    maintenance: settings.maintenance && (settings.launched ? 'on' : 'soon'),
    launched: settings.launched,
    launchPing: config.launchPing && Boolean(config.pingUrl),
    accounts,
    adminId: adminOf(req).id,
    mail: notifier.view(),
    cover: coverPhoto(),
    coverCustom: cover.custom,
    welcome: req.query.welcome === '1',
    settingsPage: req.query.page,
    publicUrl: { env: config.publicUrl, saved: settings.values.publicUrl || '', detected: requestUrl(req) },
    social,
    store,
    share: shareLinks(req),
    range: RANGES.includes(Number(req.query.days)) ? Number(req.query.days) : 30,
    ranges: RANGES,
    stats,
    siteContent,
    contentSection: CONTENT_SECTIONS.includes(req.query.section) ? req.query.section : CONTENT_SECTIONS[0],
    support: supportFor(req),
  })));
});

// The maker's "buy me a coffee" link, for admin pages only. Null when SUPPORT_URL is empty, so nothing shows.
// Its text follows the admin's language when it's one of the website's.
function supportFor(req) {
  if (!config.supportUrl) return null;
  return { url: config.supportUrl, maker: config.maker, on: settings.showSupport, lang: req.lang, t: req.t?.support || dictionaries.en.support };
}

r.post('/admin/api/support', needs('admin', { api: true }), express.json({ limit: '1kb' }), async (req, res) => {
  const value = req.body?.values?.showSupport;
  if (!Array.isArray(value)) return res.sendStatus(400);
  await settings.set({ showSupport: value.includes('on') });
  res.json({ on: settings.showSupport });
});

r.post('/admin/login', adminLoginLimit, form, async (req, res) => {
  const admin = await findAdmin(req.body?.password);
  if (admin) {
    startSession(res, 'admin', admin.id);
    return res.redirect(303, `${config.base}/admin`);
  }
  req.failedAttempt();
  console.warn(`admin login failed from ${clientIp(req)}`);
  res.status(401).type('html').send(String(adminLoginPage({ error: 'Wrong password.' })));
});

// QR codes for printing: /admin/qr/site.png, /admin/qr/album.svg, add ?download=1 to save.
r.get('/admin/qr/:file', needs('admin'), async (req, res) => {
  const match = /^(site|album)\.(png|svg)$/.exec(req.params.file);
  if (!match) return res.sendStatus(404);
  const [, target, ext] = match;
  const text = shareLinks(req)[target];
  const options = { errorCorrectionLevel: 'M', margin: 2, color: { dark: '#1F1E1CFF', light: '#FFFFFFFF' } };
  if (req.query.download) res.attachment(`${fileSlug()}-${target}-qr.${ext}`);
  res.set('Cache-Control', 'no-store');
  if (ext === 'svg') return res.type('image/svg+xml').send(await QRCode.toString(text, { ...options, type: 'svg' }));
  res.type('png').send(await QRCode.toBuffer(text, { ...options, width: 1200 }));
});

r.post('/admin/api/maintenance', needs('admin', { api: true }), express.json({ limit: '1kb' }), async (req, res) => {
  if (typeof req.body?.on !== 'boolean') return res.sendStatus(400);
  // Opening the website for the first time ends the "Coming soon" stage for good, and (unless the couple
  // unticked it) tells the app's maker once that a new site went live.
  const opening = !req.body.on && !settings.launched;
  const ping = opening ? launchPatch(settings, { wanted: req.body.launchPing !== false, shareAddress: req.body.shareAddress === true, address: siteUrl(req) }) : {};
  await settings.set(req.body.on ? { maintenance: true } : { maintenance: false, launched: true, ...ping });
  console.log(`maintenance mode ${req.body.on ? 'on' : 'off'} (${adminOf(req).name})`);
  if (ping.pingPending) launchPingSoon(0);
  res.json({ on: settings.maintenance });
});

// The launch ping runs in the background: a slow or missing receiver never holds anything up. If it fails it
// tries again half an hour later, and after a restart (a few tries in all, then it gives up).
function launchPingSoon(delay) {
  setTimeout(async () => {
    await sendLaunchPing(settings, { langs: content.langs.length }).catch(() => {});
    if (settings.values.pingPending && (settings.values.pingTries || 0) < 5) launchPingSoon(30 * 60_000);
  }, delay).unref();
}
if (settings.values.pingPending) launchPingSoon(20_000);

// One page of the content editor (or the wedding details in Settings) at a time.
r.post('/admin/api/content/:section', needs('admin', { api: true }), express.json({ limit: '256kb' }), async (req, res) => {
  try {
    const saved = await siteContent.save(req.params.section, req.body, adminOf(req).id);
    console.log(`content "${req.params.section}" saved (${adminOf(req).name})`);
    res.json({ saved });
  } catch (err) {
    if (err instanceof ValidationError) return res.status(400).json({ error: err.message });
    throw err;
  }
});

// ---- Setup wizard (a fresh install only) ----

const setupLimit = failureLimit({ windowMs: 15 * 60 * 1000, max: 10, message: tooMany });
const setupUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 40 * 1024 * 1024, files: 1, fields: 20, fieldSize: 2000 } });

r.get('/setup', (req, res) => {
  if (!accounts.needsSetup) return res.redirect(303, url('admin'));
  res.type('html').send(String(setupPage({ values: { url: requestUrl(req), langs: content.langs, mainLang: content.mainLang, accent: content.accent, font: content.font, dateStyle: content.dateStyle } })));
});

// Once the site is set up, /setup does nothing, so it answers before any limiter or body parsing runs.
const setupOnly = (req, res, next) => (accounts.needsSetup ? next() : res.redirect(303, url('admin')));
r.post('/setup', setupOnly, setupLimit, setupUpload.single('cover'), async (req, res) => {
  if (!accounts.needsSetup) return res.redirect(303, url('admin'));
  const b = req.body || {};
  const langs = [].concat(b.langs || []);
  const values = { ...b, langs, password: '', password2: '', code: b.code };
  const fail = (step, error) => res.status(400).type('html').send(String(setupPage({ values, error, step })));

  if (!setupCode || String(b.code || '').replace(/[\s-]/g, '').toUpperCase() !== setupCode.replace(/-/g, '')) {
    req.failedAttempt();
    return fail('code', 'That setup code doesn’t match. Copy it from the server log again.');
  }
  values.codeOk = true;
  // Another language typed in step 3 joins the list before the languages are checked.
  if (String(b.otherLang || '').trim()) {
    const desc = describeLang(b.otherLang);
    if (desc.error) return fail('languages', desc.error);
    if (!allLangs().includes(desc.id)) await siteContent.addLanguage(desc, 'setup');
    if (!langs.includes(desc.id)) langs.push(desc.id);
  }
  try {
    await siteContent.setup({ names: [b.name1, b.name2], date: b.date, langs, mainLang: b.mainLang, accent: b.accent, font: b.font, dateStyle: b.dateStyle });
  } catch (err) {
    if (err instanceof ValidationError) return fail(/language/i.test(err.message) ? 'languages' : /colour|font/i.test(err.message) ? 'look' : 'couple', err.message);
    throw err;
  }
  if (String(b.albumPassword || '').trim().length < 4) return fail('guests', 'Choose an album password of at least 4 characters.');
  if (b.password !== b.password2) return fail('login', 'The two passwords don’t match.');
  let admin;
  try {
    await accounts.checkNewPassword(b.password);
    if (!String(b.adminName || '').trim()) throw new AccountError('Add your name.');
    let address = '';
    if (b.url) {
      try {
        const u = new URL(String(b.url).trim());
        if (!['http:', 'https:'].includes(u.protocol)) throw new Error('protocol');
        address = u.href.replace(/\/+$/, '');
      } catch {
        return fail('guests', 'The website address needs to be a full address, like https://ourwedding.com');
      }
    }
    if (req.file) {
      try {
        await cover.save(req.file.buffer);
      } catch (err) {
        if (err instanceof UnsupportedImage) return fail('look', 'That cover photo isn’t an image we can read. JPEG, PNG and WebP work best.');
        throw err;
      }
      await siteContent.setCoverText({ caption: b.caption, alt: b.alt || `${b.name1} & ${b.name2}` }, 'setup');
    }
    await accounts.setAlbumPassword(b.albumPassword);
    // A new website starts hidden, so nobody sees the demo text while the couple writes their own.
    await settings.set({ publicUrl: address === requestUrl(req) ? '' : address, maintenance: true, launched: false });
    admin = await accounts.addAdmin(b.adminName, b.password);
  } catch (err) {
    if (err instanceof AccountError) return fail('login', err.message);
    throw err;
  }
  setupCode = null;
  await fs.rm(path.join(config.dataDir, 'setup-code.txt'), { force: true });
  console.log(`setup finished by ${admin.name}`);
  startSession(res, 'admin', admin.id);
  res.redirect(303, `${url('admin/settings')}?welcome=1`);
});

// ---- Admin: people, passwords and the website address ----

const adminJson = express.json({ limit: '4kb' });
const accountRoute = (handler) => async (req, res) => {
  try {
    await handler(req, res);
  } catch (err) {
    if (err instanceof AccountError) return res.status(400).json({ error: err.message });
    throw err;
  }
};
// "Choose a different password" means another admin has that one, so every try at setting a password counts,
// right or wrong, per admin: one admin can't use it to guess another's.
const newPasswordLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, key: (req) => adminOf(req)?.id, message: tooMany });
const settingPassword = (req, res, next) => (typeof req.body?.password === 'string' ? newPasswordLimit(req, res, next) : next());
// Changing any password needs the signed-in admin's own password, so a borrowed phone can't lock you out.
async function confirmSelf(req) {
  if (!(await accounts.checkPassword(adminOf(req).id, req.body?.current))) throw new AccountError('Your current password isn’t right.');
}

r.post('/admin/api/admins', needs('admin', { api: true }), adminLoginLimit, adminJson, settingPassword, accountRoute(async (req, res) => {
  await confirmSelf(req).catch((err) => { req.failedAttempt(); throw err; });
  const admin = await accounts.addAdmin(req.body?.name, req.body?.password);
  console.log(`admin "${admin.name}" added (${adminOf(req).name})`);
  res.status(201).json({ admins: accounts.admins() });
}));

r.post('/admin/api/admins/:id', needs('admin', { api: true }), adminLoginLimit, adminJson, settingPassword, accountRoute(async (req, res) => {
  const { name, password } = req.body || {};
  const self = adminOf(req).id;
  if (typeof password === 'string') await confirmSelf(req).catch((err) => { req.failedAttempt(); throw err; });
  await accounts.updateAdmin(req.params.id, { name: typeof name === 'string' ? name : undefined, password: typeof password === 'string' ? password : undefined });
  // Changing your own password signs you out, so sign this browser straight back in.
  if (typeof password === 'string' && req.params.id === self) startSession(res, 'admin', self);
  res.json({ admins: accounts.admins() });
}));

// Signs every admin out on every device except this one (for a lost phone, or after sharing a login).
r.post('/admin/api/sign-out-everyone', needs('admin', { api: true }), async (req, res) => {
  const self = adminOf(req).id;
  await accounts.rotateSessions();
  startSession(res, 'admin', self);
  console.log(`all admin sessions signed out (${adminOf(req)?.name || self})`);
  res.json({ ok: true });
});

r.post('/admin/api/admins/:id/remove', needs('admin', { api: true }), adminJson, accountRoute(async (req, res) => {
  const self = adminOf(req);
  if (req.params.id === self.id) throw new AccountError('You can’t remove yourself. Ask another admin to.');
  await accounts.removeAdmin(req.params.id);
  // Removal replaces the session secret, which signs every admin out; keep the one doing it signed in.
  startSession(res, 'admin', self.id);
  console.log(`admin ${req.params.id} removed (${self.name})`);
  res.json({ admins: accounts.admins() });
}));

r.post('/admin/api/album-password', needs('admin', { api: true }), adminLoginLimit, adminJson, accountRoute(async (req, res) => {
  await confirmSelf(req).catch((err) => { req.failedAttempt(); throw err; });
  await accounts.setAlbumPassword(req.body?.password);
  console.log(`album password changed (${adminOf(req).name})`);
  res.json({ ok: true });
}));

r.post('/admin/api/address', needs('admin', { api: true }), adminJson, accountRoute(async (req, res) => {
  let address = String(req.body?.url || '').trim();
  if (address) {
    try {
      const u = new URL(address);
      if (!['http:', 'https:'].includes(u.protocol)) throw new Error('protocol');
      address = u.href.replace(/\/+$/, '');
    } catch {
      throw new AccountError('Use the full address, like https://ourwedding.com');
    }
  }
  await settings.set({ publicUrl: address });
  res.json({ url: siteUrl(req) });
}));

r.post('/admin/api/cover', needs('admin', { api: true }), upload.single('photo'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: req.t.errors.noPhoto });
  try {
    await cover.save(req.file.buffer);
  } catch (err) {
    if (err instanceof UnsupportedImage) return res.status(415).json({ error: fill(req.t.errors.unsupported, { file: req.file.originalname }) });
    throw err;
  }
  if (siteContent.coverTextIsDemo) await siteContent.setCoverText({ caption: '', alt: `${content.names[0]} & ${content.names[1]}` }, adminOf(req).id);
  console.log(`cover photo changed (${adminOf(req).name})`);
  res.json({ cover: coverPhoto() });
});

// Everything in /data as one zip: photos, text, comments, settings and logins.
r.get('/admin/backup.zip', needs('admin'), (req, res, next) => {
  const day = new Date().toISOString().slice(0, 10);
  res.attachment(`wedding-backup-${day}.zip`);
  res.set('Cache-Control', 'no-store');
  const zip = new ZipArchive({ store: true });
  zip.on('error', next);
  zip.pipe(res);
  // Logins and the email password stay out: a backup copy must not be able to sign anyone in. The redacted
  // accounts.json keeps names, the album password and the QR link secret; after restoring, give each admin a
  // new password with reset-password.js.
  zip.glob('**/*', { cwd: config.dataDir, ignore: ['**/*.tmp', 'setup-code.txt', 'accounts.json', 'mail.json'], dot: false });
  zip.append(JSON.stringify(accounts.redactedForBackup(), null, 1), { name: 'accounts.json' });
  zip.append(JSON.stringify(notifier.redactedForBackup(), null, 1), { name: 'mail.json' });
  zip.finalize();
  console.log(`backup downloaded (${adminOf(req).name})`);
});

// ---- Admin: the guest list ----

// An invitation from the admin form: a name, the parts of the day (timetable indexes) and how many people.
function inviteFields(b, { requireName = true } = {}) {
  const name = cleanText(b?.name, 120);
  if (requireName && !name) throw new AccountError('Add a name, like “Anna and Piotr Nowak”.');
  const count = dictionaries[content.mainLang].timeline.length;
  const events = [...new Set([].concat(b?.events ?? []).map(Number))].filter((i) => Number.isInteger(i) && i >= 0 && i < count).sort((x, y) => x - y);
  if (!events.length) throw new AccountError('Tick at least one part of the day they’re invited to.');
  const max = Math.min(20, Math.max(1, Number.parseInt(b?.max, 10) || 1));
  return { name, events, max };
}

// One invitation, or several at once from `names` (one per line, optionally "Name, 2" for the number of people).
r.post('/admin/api/rsvp/invites', needs('admin', { api: true }), express.json({ limit: '64kb' }), accountRoute(async (req, res) => {
  const b = req.body || {};
  let list;
  if (typeof b.names === 'string') {
    const base = inviteFields({ ...b, name: 'x' });
    list = b.names.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
      const m = /^(.*?)[,;\t]\s*(\d{1,2})\s*$/.exec(line);
      return { ...base, name: cleanText(m ? m[1] : line, 120), max: m ? Math.min(20, Math.max(1, Number(m[2]))) : base.max };
    }).filter((x) => x.name);
    if (!list.length) throw new AccountError('Add at least one name, one per line.');
    if (list.length > 300) throw new AccountError('Add up to 300 at a time.');
  } else list = [inviteFields(b)];
  const added = await rsvps.addInvites(list);
  console.log(`${added.length} invitation(s) added (${adminOf(req).name})`);
  res.status(201).json({ added: added.length });
}));

r.post('/admin/api/rsvp/invites/:id', needs('admin', { api: true }), express.json({ limit: '4kb' }), accountRoute(async (req, res) => {
  const inv = await rsvps.updateInvite(req.params.id, inviteFields(req.body));
  if (!inv) return res.sendStatus(404);
  res.json({ ok: true });
}));

r.post('/admin/api/rsvp/invites/:id/remove', needs('admin', { api: true }), async (req, res) => {
  if (!(await rsvps.removeInvite(req.params.id))) return res.sendStatus(404);
  console.log(`invitation ${req.params.id} removed (${adminOf(req).name})`);
  res.json({ ok: true });
});

r.post('/admin/api/rsvp/:id/remove', needs('admin', { api: true }), async (req, res) => {
  if (!(await rsvps.removeReply(req.params.id))) return res.sendStatus(404);
  console.log(`RSVP ${req.params.id} deleted (${adminOf(req).name})`);
  res.json({ ok: true });
});

// RSVP on or off (the same switch as Settings → Look → Sections).
r.post('/admin/api/rsvp/enable', needs('admin', { api: true }), express.json({ limit: '1kb' }), async (req, res) => {
  if (typeof req.body?.on !== 'boolean') return res.sendStatus(400);
  await siteContent.setFacts({ sections: { ...content.sections, rsvp: req.body.on } }, adminOf(req).id);
  console.log(`RSVP ${req.body.on ? 'on' : 'off'} (${adminOf(req).name})`);
  res.json({ on: req.body.on });
});

// The open form: on or off, and which parts of the day anyone may reply for.
r.post('/admin/api/rsvp/open', needs('admin', { api: true }), express.json({ limit: '2kb' }), accountRoute(async (req, res) => {
  const count = dictionaries[content.mainLang].timeline.length;
  const open = [].concat(req.body?.open ?? []).length > 0 && req.body?.open !== false;
  const openEvents = [...new Set([].concat(req.body?.openEvents ?? []).map(Number))].filter((i) => Number.isInteger(i) && i >= 0 && i < count).sort((x, y) => x - y);
  if (open && !openEvents.length) throw new AccountError('Tick at least one part of the day anyone can reply for.');
  await siteContent.setFacts({ rsvp: { ...content.rsvp, open, openEvents } }, adminOf(req).id);
  res.json({ ok: true });
}));

// A spreadsheet: the guest list with replies, then replies from the open form. Cells that start like a
// formula are prefixed so spreadsheet apps show them as text.
r.get('/admin/rsvp.csv', needs('admin'), (req, res) => {
  const main = dictionaries[content.mainLang];
  const titles = (list) => (list || []).map((i) => main.timeline[i]?.title).filter(Boolean).join('; ');
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const base = siteUrl(req);
  const rows = [['Invitation', 'Invited to', 'Up to', 'Link', 'Reply', 'Name on reply', 'People', 'Joining', 'Dietary needs', 'Email', 'Message', 'Language', 'Last changed']];
  const replyCells = (r) => (r ? [r.attending ? 'Coming' : 'Can’t come', r.name, r.attending ? r.party : 0, titles(r.events), r.diet, r.email, r.message, r.lang, r.updatedAt] : ['Waiting', '', '', '', '', '', '', '', '']);
  for (const inv of rsvps.guestList()) rows.push([inv.name, titles(inv.events), inv.max, `${base}/rsvp/${inv.code}`, ...replyCells(inv.reply)]);
  for (const r of rsvps.openReplies()) rows.push(['(open form)', '', '', '', ...replyCells(r)]);
  res.attachment('rsvps.csv').type('text/csv; charset=utf-8').set('Cache-Control', 'no-store').send(`﻿${rows.map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`);
});

// ---- Admin: languages added by the couple, and language files ----

const contentRoute = (handler) => async (req, res) => {
  try {
    await handler(req, res);
  } catch (err) {
    if (err instanceof ValidationError) return res.status(400).json({ error: err.message });
    throw err;
  }
};

r.post('/admin/api/languages/add', needs('admin', { api: true }), express.json({ limit: '1kb' }), contentRoute(async (req, res) => {
  const desc = describeLang(req.body?.code);
  if (desc.error) throw new ValidationError(desc.error);
  await siteContent.addLanguage(desc, adminOf(req).id);
  console.log(`language ${desc.id} added (${adminOf(req).name})`);
  res.json({ ok: true, language: desc });
}));

r.post('/admin/api/languages/:id/remove', needs('admin', { api: true }), contentRoute(async (req, res) => {
  await siteContent.removeLanguage(req.params.id, adminOf(req).id);
  console.log(`language ${req.params.id} removed (${adminOf(req).name})`);
  res.json({ ok: true });
}));

// All of one language's text as a file, for translating elsewhere (an AI chat can do it) and uploading again.
r.get('/admin/text/:lang.json', needs('admin'), (req, res) => {
  const lang = req.params.lang;
  if (!allLangs().includes(lang)) return res.sendStatus(404);
  const file = {
    about: `All the text of the ${LANGUAGES[lang].name} version of ${content.names[0]} & ${content.names[1]}’s wedding website. `
      + 'To translate it, change only the text after each colon, keep every key on the left exactly as it is, and keep words in curly '
      + 'brackets like {name} unchanged: they are filled in automatically. Then upload it in Settings → Languages.',
    language: lang,
    text: siteContent.exportText(lang),
  };
  res.attachment(`wedding-text-${lang}.json`).type('application/json').set('Cache-Control', 'no-store').send(JSON.stringify(file, null, 2));
});

r.post('/admin/api/text/:lang', needs('admin', { api: true }), express.json({ limit: '1mb' }), contentRoute(async (req, res) => {
  const flat = req.body?.text ?? req.body;
  const result = await siteContent.importText(req.params.lang, flat, adminOf(req).id);
  console.log(`${result.saved} ${req.params.lang} texts uploaded (${adminOf(req).name})`);
  res.json(result);
}));

// ---- Admin: email notifications ----

const mailRoute = (handler) => async (req, res) => {
  try {
    await handler(req, res);
  } catch (err) {
    if (err instanceof MailError) return res.status(400).json({ error: err.message });
    throw err;
  }
};

r.post('/admin/api/mail', needs('admin', { api: true }), express.json({ limit: '4kb' }), mailRoute(async (req, res) => {
  const b = req.body || {};
  await notifier.configure({ ...b, kinds: { photos: b.kind_photos, comments: b.kind_comments, rsvps: b.kind_rsvps } });
  console.log(`email notifications saved (${adminOf(req).name})`);
  res.json({ ok: true });
}));

r.post('/admin/api/mail/test', needs('admin', { api: true }), mailRoute(async (req, res) => {
  await notifier.test({ title: `${content.names[0]} & ${content.names[1]}`, url: siteUrl(req) });
  res.json({ ok: true });
}));

r.post('/admin/api/mail/remove', needs('admin', { api: true }), async (req, res) => {
  await notifier.clear();
  console.log(`email notifications turned off (${adminOf(req).name})`);
  res.json({ ok: true });
});

r.post('/admin/api/cover/remove', needs('admin', { api: true }), async (req, res) => {
  await cover.remove();
  if (cover.current && !cover.custom) await siteContent.resetCoverText(adminOf(req).id);
  res.json({ cover: coverPhoto() });
});

r.post('/admin/logout', (req, res) => {
  endSession(res);
  res.redirect(303, `${config.base}/`);
});

r.get('/admin/api/photos', needs('admin', { api: true }), (req, res) => {
  const status = ['pending', 'approved', 'rejected'].includes(req.query.status) ? req.query.status : 'pending';
  const cursor = Math.max(0, Number.parseInt(req.query.cursor, 10) || 0);
  const { photos, next } = store.list({ status, cursor, limit: 48 });
  res.json({
    photos: photos.map((p) => ({ ...p, reviewedByName: p.reviewedBy && accounts.name(p.reviewedBy), likes: social.likes(p.id), comments: social.approvedCount(p.id) })),
    next,
    counts: store.counts(),
  });
});

r.get('/admin/api/comments', needs('admin', { api: true }), (req, res) => {
  const status = ['pending', 'approved', 'rejected'].includes(req.query.status) ? req.query.status : 'pending';
  const cursor = Math.max(0, Number.parseInt(req.query.cursor, 10) || 0);
  const { comments, next } = social.list({ status, cursor });
  res.json({ comments: comments.map(({ visitor, ...c }) => c), next, counts: social.counts() });
});

r.post('/admin/api/comments/:id', needs('admin', { api: true }), express.json({ limit: '1kb' }), async (req, res) => {
  const { status } = req.body || {};
  if (!['pending', 'approved', 'rejected'].includes(status)) return res.sendStatus(400);
  const comment = await social.updateComment(req.params.id, { status, reviewedBy: adminOf(req).id, reviewedAt: new Date().toISOString() });
  if (!comment) return res.sendStatus(404);
  res.json({ counts: social.counts() });
});

r.post('/admin/api/photos/:id', needs('admin', { api: true }), express.json({ limit: '4kb' }), async (req, res) => {
  const patch = {};
  const { status, fromUs, by, caption } = req.body || {};
  if (['pending', 'approved', 'rejected'].includes(status)) {
    patch.status = status;
    patch.reviewedBy = adminOf(req).id;
    patch.reviewedAt = new Date().toISOString();
  }
  if (typeof fromUs === 'boolean') patch.fromUs = fromUs;
  if (typeof req.body?.public === 'boolean') patch.public = req.body.public;
  // Hidden or unreviewed photos never stay in the public gallery.
  if (patch.status && patch.status !== 'approved') patch.public = false;
  if (typeof by === 'string') patch.by = cleanText(by, 60);
  if (typeof caption === 'string') patch.caption = cleanText(caption, 280);
  const photo = await store.update(req.params.id, patch);
  if (!photo) return res.sendStatus(404);
  res.json({ photo, counts: store.counts() });
});

// People type /login out of habit; the admin sign-in is the page they want.
r.get(['/login', '/signin', '/sign-in'], (req, res) => res.redirect(302, `${config.base}/admin`));

r.use((req, res) => res.status(404).type('html').send(String(notFoundPage(view(req)))));

app.use(config.base || '/', r);
if (config.base) app.get('/', (req, res) => res.redirect(config.base));

app.use((err, req, res, next) => {
  const t = req.t || dictionaries.en;
  req.releaseSlot?.();
  if (err instanceof multer.MulterError) {
    const tooBig = err.code === 'LIMIT_FILE_SIZE';
    return res.status(tooBig ? 413 : 400).json({ error: tooBig ? t.errors.tooBig : t.errors.uploadFailed });
  }
  console.error(err);
  if (res.headersSent) return res.destroy();
  res.status(500).json({ error: t.errors.server });
});

app.listen(config.port, () => {
  console.log(`wedding site on :${config.port}${config.base || '/'}`);
});

// Save the visitor counts before Docker stops the container.
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => stats.flush().catch(console.error).finally(() => process.exit(0)));
}
