import fs from 'node:fs';

// The app maker's "buy me a coffee" page (a Stripe Payment Link), shown to admins only.
// SUPPORT_URL in the environment overrides it; SUPPORT_URL= (empty) means no support link anywhere.
export const SUPPORT_URL = 'https://buy.stripe.com/8x200j5em1u1eXoeH3fIs01';

// Where the code lives: the "Made with Wedding website" credit at the foot of every guest page links here.
export const PROJECT_URL = 'https://github.com/herbiUKPL/wedding-website';

// When a couple opens their website, it tells the app's maker once that a new site went live (see
// launch-ping.js). LAUNCH_PING=false switches it off for good; the couple can also untick it before opening.
export const PING_URL = 'https://herbasz.uk/api/hello/wedding';

// https only, apart from this computer (the tests run their own receiver).
function pingUrl(value) {
  try {
    const u = new URL(String(value).trim());
    return u.protocol === 'https:' || (u.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(u.hostname)) ? u.href : '';
  } catch {
    return '';
  }
}

// Only a plain https address is used, so a typo can't put a javascript: or other odd link in the admin pages.
function supportUrl(value) {
  try {
    const u = new URL(String(value).trim());
    return u.protocol === 'https:' ? u.href : '';
  } catch {
    return '';
  }
}

// The maker's name and the app's version come from package.json, so they live in one place.
function pkg() {
  try {
    return JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  } catch {
    return {};
  }
}

export const config = {
  port: Number(process.env.PORT || 3000),
  // Set BASE_PATH to serve the site under a folder, like example.com/wedding. Blank serves it at the root.
  base: (process.env.BASE_PATH ?? '').replace(/\/+$/, ''),
  dataDir: process.env.DATA_DIR || '/data',
  // The address guests use, for share links and QR codes (e.g. https://ourwedding.com). Optional: without it,
  // the address saved in Settings is used, then the address of the current request.
  publicUrl: (process.env.PUBLIC_URL || '').replace(/\/+$/, ''),
  // Only trust Cloudflare's client-IP header when the site really sits behind Cloudflare's proxy;
  // otherwise anyone could send it and dodge the password rate limit.
  behindCloudflare: process.env.BEHIND_CLOUDFLARE === 'true',
  secureCookies: process.env.SECURE_COOKIES !== 'false',
  // How many reverse proxies sit in front: 1 (default) for NPM or Caddy, false when reached directly.
  trustProxy: (() => {
    const v = (process.env.TRUST_PROXY ?? '1').trim();
    if (v === 'false' || v === '0') return false;
    return /^\d+$/.test(v) ? Number(v) : v;
  })(),
  dev: process.env.NODE_ENV === 'development',
  supportUrl: supportUrl(process.env.SUPPORT_URL ?? SUPPORT_URL),
  maker: pkg().author || '',
  version: pkg().version || '',
  launchPing: process.env.LAUNCH_PING !== 'false',
  pingUrl: pingUrl(process.env.PING_URL ?? PING_URL),
};
