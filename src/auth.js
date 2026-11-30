import crypto from 'node:crypto';
import { accounts } from './accounts.js';
import { config } from './config.js';

const COOKIE = 'tt_session';
const MAX_AGE_S = 60 * 60 * 24 * 180;
const RANK = { guest: 1, admin: 2 };

// The password (for admins, its hash) is part of the signing key, so changing a password signs out whoever
// used it. Admin sessions also use the session secret, which is replaced when an admin is removed or on
// "sign out everyone", so even someone holding an old copy of accounts.json can't sign a session.
function signature(role, who, issued) {
  const password = role === 'admin' ? accounts.admin(who)?.key : accounts.albumPassword;
  if (!password) return '';
  const secret = role === 'admin' ? accounts.sessionSecret : accounts.secret;
  return crypto
    .createHmac('sha256', `${secret}:${password}`)
    .update(`${role}.${who}.${issued}`)
    .digest('base64url');
}

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// Guests type the password from the invitation, so ignore case and stray spaces.
export function checkGuestPassword(input) {
  if (typeof input !== 'string' || !accounts.albumPassword) return false;
  return safeEqual(input.trim().toLowerCase(), accounts.albumPassword.trim().toLowerCase());
}

// Returns the admin whose password this is, or null.
export const findAdmin = (input) => accounts.findByPassword(input);

// Token for the album link that signs guests in without typing the password.
// Derived from the password, so changing the password retires old links and QR codes.
export function albumLinkToken() {
  return crypto
    .createHmac('sha256', accounts.secret)
    .update(`album-link:${accounts.albumPassword.trim().toLowerCase()}`)
    .digest('base64url')
    .slice(0, 22);
}

export function checkAlbumLinkToken(token) {
  return typeof token === 'string' && safeEqual(token, albumLinkToken());
}

export function readCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > -1 && part.slice(0, i).trim() === name) {
      // A malformed value (say, planted by a sibling subdomain) counts as no cookie rather than an error page.
      try {
        return decodeURIComponent(part.slice(i + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

function sessionOf(req) {
  const value = readCookie(req, COOKIE);
  if (!value) return null;
  const parts = value.split('.');
  if (parts.length !== 4) return null;
  const [role, who, issued, sig] = parts;
  if (!RANK[role] || !who || !/^\d+$/.test(issued || '') || !sig) return null;
  if (Date.now() / 1000 - Number(issued) > MAX_AGE_S) return null;
  const expected = signature(role, who, issued);
  return expected && safeEqual(sig, expected) ? { role, who } : null;
}

export function hasRole(req, role) {
  return (RANK[sessionOf(req)?.role] || 0) >= RANK[role];
}

// The signed-in admin ({ id, name }), or null for guests and visitors.
export function adminOf(req) {
  const session = sessionOf(req);
  return session?.role === 'admin' ? accounts.admin(session.who) : null;
}

function cookieAttrs(maxAge) {
  return [
    `Path=${config.base || '/'}`,
    `Max-Age=${maxAge}`,
    'HttpOnly',
    'SameSite=Lax',
    config.secureCookies ? 'Secure' : null,
  ].filter(Boolean).join('; ');
}

export function startSession(res, role, who = 'guest') {
  const issued = Math.floor(Date.now() / 1000);
  res.append('Set-Cookie', `${COOKIE}=${role}.${who}.${issued}.${signature(role, who, issued)}; ${cookieAttrs(MAX_AGE_S)}`);
}

export function endSession(res) {
  res.append('Set-Cookie', `${COOKIE}=; ${cookieAttrs(0)}`);
}

export function clientIp(req) {
  return (config.behindCloudflare && req.get('cf-connecting-ip')) || req.ip;
}

// Limits count per address, and per /64 for IPv6: one home or phone usually gets a whole /64, so counting
// single IPv6 addresses would give it billions of fresh starts.
export function limitKey(req) {
  const ip = clientIp(req) || '';
  if (!ip.includes(':') || /^::ffff:/i.test(ip)) return ip;
  const [head, tail = ''] = ip.split('%')[0].toLowerCase().split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const parts = ip.includes('::') ? [...left, ...Array(8 - left.length - right.length).fill('0'), ...right] : left;
  return `${parts.slice(0, 4).join(':')}::/64`;
}

// Small in-memory limiter: enough to stop password guessing on a single-container site.
export function rateLimit({ windowMs, max, key: keyOf = limitKey, message = () => 'Too many attempts. Please wait a few minutes and try again.' }) {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) if (entry.reset < now) hits.delete(key);
  }, windowMs).unref();

  return (req, res, next) => {
    const key = keyOf(req);
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.reset < now) {
      entry = { count: 0, reset: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.reset - now) / 1000)));
      return res.status(429).type('text').send(message(req));
    }
    next();
  };
}

// Counts only failed attempts, so a whole venue on one wifi IP can keep signing in with the right
// password or QR link. Each attempt is counted as soon as it arrives (so a burst of guesses sent at once
// can't all slip in before the first one is marked wrong) and given back when the request ends unless the
// route called req.failedAttempt().
export function failureLimit({ windowMs, max, message = () => 'Too many attempts. Please wait a few minutes and try again.' }) {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) if (entry.reset < now) hits.delete(key);
  }, windowMs).unref();

  return (req, res, next) => {
    const key = limitKey(req);
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.reset < now) {
      entry = { count: 0, reset: now + windowMs };
      hits.set(key, entry);
    }
    if (entry.count >= max) {
      res.set('Retry-After', String(Math.ceil((entry.reset - now) / 1000)));
      return res.status(429).type('text').send(message(req));
    }
    entry.count += 1;
    let failed = false;
    let settled = false;
    req.failedAttempt = () => { failed = true; };
    const settle = () => {
      if (settled) return;
      settled = true;
      if (!failed && hits.get(key) === entry) entry.count = Math.max(0, entry.count - 1);
    };
    res.on('finish', settle);
    res.on('close', settle);
    next();
  };
}

// A random id for each guest's browser, used only so a heart counts once and a guest can see their own
// comments while they wait for approval. It isn't linked to a name or to the visitor counts.
const VISITOR = 'tt_vid';
export function visitorOf(req) {
  const value = readCookie(req, VISITOR);
  return /^[\w-]{22}$/.test(value || '') ? value : null;
}

export function ensureVisitor(req, res) {
  let value = visitorOf(req);
  if (!value) {
    value = crypto.randomBytes(16).toString('base64url');
    res.append('Set-Cookie', `${VISITOR}=${value}; ${cookieAttrs(2 * 365 * 24 * 3600)}`);
  }
  return value;
}
