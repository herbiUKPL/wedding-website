import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { UnsupportedImage } from './store.js';

// The big photo on the home page, uploaded in Settings or the setup wizard and kept in /data/cover.jpg.
// Without one, the home page uses public/img/hero.jpg if the code ships one, and otherwise shows no photo.

export class Cover {
  constructor(dataDir, fallbackFile) {
    this.file = path.join(dataDir, 'cover.jpg');
    this.fallbackFile = fallbackFile;
    this.version = null;
    this.size = null;
  }

  async init() {
    for (const file of [this.file, this.fallbackFile]) {
      try {
        const [stat, meta] = await Promise.all([fs.stat(file), sharp(file).metadata()]);
        this.current = file;
        this.version = Math.round(stat.mtimeMs).toString(36);
        this.size = { width: meta.width, height: meta.height };
        return;
      } catch (err) {
        if (err.code !== 'ENOENT') console.warn(`cover photo ${file} unreadable: ${err.message}`);
      }
    }
    this.current = null;
  }

  get custom() {
    return this.current === this.file;
  }

  // Turned upright, no bigger than 2400px, location and camera data removed by re-encoding.
  async save(buffer) {
    let out;
    try {
      out = await sharp(buffer, { limitInputPixels: 80_000_000 })
        .rotate()
        .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 84, mozjpeg: true })
        .toBuffer();
    } catch (err) {
      throw new UnsupportedImage('cover', { cause: err });
    }
    const tmp = `${this.file}.tmp`;
    await fs.writeFile(tmp, out);
    await fs.rename(tmp, this.file);
    await this.init();
  }

  async remove() {
    await fs.rm(this.file, { force: true });
    await this.init();
  }
}
