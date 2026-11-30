import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

// One libvips thread per image and no decoded-image cache: keeps memory flat under bursts of uploads.
sharp.concurrency(1);
sharp.cache(false);

// At most this many images are decoded at once; the rest wait their turn instead of all decoding together.
// The waiting line is short too: past it, the upload is refused with Busy and the uploader tries again.
const MAX_RENDERS = 2;
const MAX_WAITING = Number(process.env.MAX_UPLOADS || 6) + 2;
let renders = 0;
const waiting = [];
export class Busy extends Error {}
async function renderSlot(fn) {
  if (renders >= MAX_RENDERS) {
    if (waiting.length >= MAX_WAITING) throw new Busy('too many images waiting');
    await new Promise((resolve) => waiting.push(resolve));
  }
  renders += 1;
  try {
    return await fn();
  } finally {
    renders -= 1;
    waiting.shift()?.();
  }
}

// Refuse new uploads when the server disk is nearly full (MIN_FREE_GB, default 2).
const MIN_FREE_BYTES = Number(process.env.MIN_FREE_GB || 2) * 1024 ** 3;
export class DiskFull extends Error {}

export const SIZES = ['thumb', 'display', 'original'];
const FILES = { thumb: 'thumb.webp', display: 'display.webp', original: 'original.jpg' };
const ID_RE = /^[A-Za-z0-9_-]{12}$/;

export class UnsupportedImage extends Error {}

// Photo records live in one JSON file next to the photo folders. Writes are queued so they never interleave.
export class Store {
  constructor(dataDir) {
    this.dir = path.join(dataDir, 'photos');
    this.dbFile = path.join(dataDir, 'photos.json');
    this.photos = [];
    this.queue = Promise.resolve();
  }

  async init() {
    await fs.mkdir(this.dir, { recursive: true });
    try {
      this.photos = JSON.parse(await fs.readFile(this.dbFile, 'utf8'));
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
  }

  save() {
    const json = JSON.stringify(this.photos, null, 1);
    // One failed write (e.g. disk full) must not poison every later save.
    const run = this.queue.catch(() => {}).then(async () => {
      const tmp = `${this.dbFile}.tmp`;
      await fs.writeFile(tmp, json);
      await fs.rename(tmp, this.dbFile);
    });
    this.queue = run;
    return run;
  }

  get(id) {
    return ID_RE.test(id) ? this.photos.find((p) => p.id === id) : undefined;
  }

  file(photo, size) {
    return path.join(this.dir, photo.id, FILES[size]);
  }

  // Newest first. `cursor` is a plain offset into the filtered list.
  list({ status, fromUs, isPublic, cursor = 0, limit = 24 }) {
    const matches = this.photos
      .filter((p) => (status ? p.status === status : true))
      .filter((p) => (fromUs === undefined ? true : p.fromUs === fromUs))
      .filter((p) => (isPublic === undefined ? true : Boolean(p.public) === isPublic))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const page = matches.slice(cursor, cursor + limit);
    const next = cursor + limit < matches.length ? cursor + limit : null;
    return { photos: page, next, total: matches.length };
  }

  counts() {
    const out = { pending: 0, approved: 0, rejected: 0 };
    for (const p of this.photos) out[p.status] += 1;
    return out;
  }

  async add(buffer, { by, status, fromUs }) {
    const disk = await fs.statfs(this.dir);
    if (disk.bavail * disk.bsize < MIN_FREE_BYTES) throw new DiskFull('server disk nearly full');
    const id = crypto.randomBytes(9).toString('base64url');
    const finalDir = path.join(this.dir, id);
    const tmpDir = path.join(this.dir, `.tmp-${id}`);
    await fs.mkdir(tmpDir);
    try {
      const { width, height } = await renderSlot(() => renderVariants(buffer, tmpDir));
      await fs.rename(tmpDir, finalDir);
      const photo = { id, by, status, fromUs, width, height, createdAt: new Date().toISOString() };
      this.photos.push(photo);
      await this.save();
      return photo;
    } catch (err) {
      await fs.rm(tmpDir, { recursive: true, force: true });
      throw err;
    }
  }

  async update(id, patch) {
    const photo = this.get(id);
    if (!photo) return null;
    Object.assign(photo, patch);
    await this.save();
    return photo;
  }
}

const INPUT = { limitInputPixels: 80_000_000, failOn: 'error' };
const ACCEPTED = new Set(['jpeg', 'png', 'webp', 'avif', 'gif', 'tiff']);

// Re-encoding drops all metadata, which removes GPS location from every stored file, the "original" included.
async function renderVariants(buffer, dir) {
  let meta;
  try {
    meta = await sharp(buffer, INPUT).metadata();
  } catch (err) {
    throw new UnsupportedImage('not an image', { cause: err });
  }
  if (!ACCEPTED.has(meta.format)) throw new UnsupportedImage(meta.format);

  const img = sharp(buffer, INPUT).rotate();
  try {
    const info = await img.clone().jpeg({ quality: 90, mozjpeg: true }).toFile(path.join(dir, FILES.original));
    await img.clone()
      .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(path.join(dir, FILES.display));
    await img.clone()
      .resize({ width: 640, withoutEnlargement: true })
      .webp({ quality: 74 })
      .toFile(path.join(dir, FILES.thumb));
    return { width: info.width, height: info.height };
  } catch (err) {
    throw new UnsupportedImage(meta.format, { cause: err });
  }
}
