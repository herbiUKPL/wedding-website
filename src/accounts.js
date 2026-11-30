import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { config } from './config.js';

// Admin logins, the album password and the key that signs cookies, kept in /data/accounts.json.
// Passwords are stored as scrypt hashes. The album password is kept as typed: it's printed on the
// invitations and shown on the Share page.
//
// A fresh install has no admins, which starts the setup wizard. An older install configured with
// SESSION_SECRET, ALBUM_PASSWORD and ADMIN_PASSWORD_<ID> (and optionally ADMIN_NAME_<ID>) in .env is
// moved in here on first start, keeping the same signing key so album links and QR codes keep working.

const scrypt = promisify(crypto.scrypt);
const MIN_ADMIN_PASSWORD = 10;

export class AccountError extends Error {}

async function hashPassword(password, salt = crypto.randomBytes(16).toString('base64url')) {
  const hash = (await scrypt(password, salt, 32, { N: 16384, r: 8, p: 1 })).toString('base64url');
  return { salt, hash };
}

const same = (a, b) => {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
};

const cleanName = (name) => String(name || '').replace(/\s+/g, ' ').trim().slice(0, 40);

export class Accounts {
  constructor(dataDir) {
    this.file = path.join(dataDir, 'accounts.json');
    this.data = { secret: '', albumPassword: '', admins: [] };
    this.queue = Promise.resolve();
  }

  async init(env = process.env) {
    let changed = false;
    try {
      Object.assign(this.data, JSON.parse(await fs.readFile(this.file, 'utf8')));
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    if (!this.data.secret) {
      this.data.secret = env.SESSION_SECRET?.length >= 32 ? env.SESSION_SECRET : crypto.randomBytes(48).toString('base64url');
      changed = true;
    }
    // Admin sessions are signed with their own secret, replaced whenever an admin is removed or someone asks to
    // sign everyone out, so a copy of an old secret stops working. Never the same as the link secret, which
    // backups keep (on a site that had only one secret, admins sign in again once).
    if (!this.data.sessionSecret || this.data.sessionSecret === this.data.secret) {
      this.data.sessionSecret = crypto.randomBytes(48).toString('base64url');
      changed = true;
    }
    if (!this.data.albumPassword && env.ALBUM_PASSWORD) {
      this.data.albumPassword = env.ALBUM_PASSWORD;
      changed = true;
    }
    if (!this.data.admins.length) {
      for (const [key, password] of Object.entries(env)) {
        const id = /^ADMIN_PASSWORD_(\w+)$/.exec(key)?.[1]?.toLowerCase();
        if (!id || !password) continue;
        const name = cleanName(env[`ADMIN_NAME_${id.toUpperCase()}`]) || id[0].toUpperCase() + id.slice(1);
        this.data.admins.push({ id, name, ...(await hashPassword(password)), createdAt: new Date().toISOString() });
        console.log(`admin "${name}" moved from .env to accounts.json`);
      }
      changed ||= this.data.admins.length > 0;
    }
    if (changed) await this.save();
  }

  save() {
    const run = this.queue.catch(() => {}).then(async () => {
      const tmp = `${this.file}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(this.data, null, 1), { mode: 0o600 });
      await fs.rename(tmp, this.file);
    });
    this.queue = run;
    return run;
  }

  // Signs the album link token, so printed QR codes keep working. Never rotated.
  get secret() {
    return this.data.secret;
  }

  // Signs admin sessions. Rotated by rotateSessions().
  get sessionSecret() {
    return this.data.sessionSecret;
  }

  // Signs every admin out everywhere (guests stay signed in).
  async rotateSessions() {
    this.data.sessionSecret = crypto.randomBytes(48).toString('base64url');
    await this.save();
  }

  // accounts.json for the backup download: no admin password hashes and no session secret, so a copy of a
  // backup can't sign anyone in as an admin. The link secret stays, so restored sites keep their QR codes
  // (it only signs the album link and guest sessions, which the album password gives anyway).
  redactedForBackup() {
    return {
      note: 'Admin passwords are left out of backups. After restoring, give each admin a new one: docker exec wedding node src/reset-password.js "Name"',
      secret: this.data.secret,
      albumPassword: this.data.albumPassword,
      admins: this.data.admins.map(({ id, name, createdAt }) => ({ id, name, createdAt })),
    };
  }

  get albumPassword() {
    return this.data.albumPassword;
  }

  get needsSetup() {
    return this.data.admins.length === 0;
  }

  admins() {
    return this.data.admins.map(({ id, name, createdAt }) => ({ id, name, createdAt }));
  }

  admin(id) {
    const a = this.data.admins.find((x) => x.id === id);
    return a ? { id: a.id, name: a.name, key: a.hash } : null;
  }

  name(id) {
    return this.data.admins.find((x) => x.id === id)?.name || id;
  }

  // The admin whose password this is, or null. Every admin is checked so the timing doesn't tell which matched.
  async findByPassword(password) {
    if (typeof password !== 'string' || !password) return null;
    let found = null;
    for (const a of this.data.admins) {
      // An admin restored from a backup has no password until reset-password.js gives them one.
      if (!a.hash) continue;
      const { hash } = await hashPassword(password, a.salt);
      if (same(hash, a.hash)) found = a;
    }
    return found ? this.admin(found.id) : null;
  }

  async checkPassword(id, password) {
    const a = this.data.admins.find((x) => x.id === id);
    if (!a || typeof password !== 'string') return false;
    return same((await hashPassword(password, a.salt)).hash, a.hash);
  }

  // Sign-in is by password alone, so two admins can't share one.
  async checkNewPassword(password, exceptId) {
    if (typeof password !== 'string' || password.length < MIN_ADMIN_PASSWORD) {
      throw new AccountError(`Use at least ${MIN_ADMIN_PASSWORD} characters. A few random words work well.`);
    }
    if (password.length > 200) throw new AccountError('That password is too long.');
    const taken = await this.findByPassword(password);
    if (taken && taken.id !== exceptId) throw new AccountError('Choose a different password.');
  }

  addAdmin(...args) {
    return this.serial(() => this.#addAdmin(...args));
  }

  async #addAdmin(name, password) {
    const clean = cleanName(name);
    if (!clean) throw new AccountError('Add a name.');
    await this.checkNewPassword(password);
    if (this.data.admins.length >= 10) throw new AccountError('There can be up to 10 admins.');
    const hashed = await hashPassword(password);
    const base = clean.normalize('NFKD').replace(/[^\w]+/g, '').toLowerCase().slice(0, 20) || 'admin';
    let id = base;
    for (let n = 2; this.data.admins.some((a) => a.id === id); n += 1) id = `${base}${n}`;
    this.data.admins.push({ id, name: clean, ...hashed, createdAt: new Date().toISOString() });
    await this.save();
    return this.admin(id);
  }

  // Runs account changes one at a time, so two requests at once can't both pass the checks (same id,
  // same password, more than 10 admins).
  serial(fn) {
    const run = (this.lock || Promise.resolve()).catch(() => {}).then(fn);
    this.lock = run;
    return run;
  }

  updateAdmin(...args) {
    return this.serial(() => this.#updateAdmin(...args));
  }

  async #updateAdmin(id, { name, password }) {
    const a = this.data.admins.find((x) => x.id === id);
    if (!a) throw new AccountError('No such admin.');
    if (name !== undefined) {
      const clean = cleanName(name);
      if (!clean) throw new AccountError('Add a name.');
      a.name = clean;
    }
    if (password !== undefined) {
      await this.checkNewPassword(password, id);
      Object.assign(a, await hashPassword(password));
    }
    await this.save();
    return this.admin(id);
  }

  removeAdmin(...args) {
    return this.serial(() => this.#removeAdmin(...args));
  }

  async #removeAdmin(id) {
    if (this.data.admins.length <= 1) throw new AccountError('The last admin can’t be removed.');
    const before = this.data.admins.length;
    this.data.admins = this.data.admins.filter((a) => a.id !== id);
    if (this.data.admins.length === before) throw new AccountError('No such admin.');
    // A removed admin may hold a copy of the old session secret (an old backup), so replace it.
    this.data.sessionSecret = crypto.randomBytes(48).toString('base64url');
    await this.save();
  }

  async setAlbumPassword(password) {
    const clean = String(password || '').trim();
    if (clean.length < 4) throw new AccountError('Use at least 4 characters.');
    if (clean.length > 60) throw new AccountError('That password is too long.');
    this.data.albumPassword = clean;
    await this.save();
  }
}

export const accounts = new Accounts(config.dataDir);
