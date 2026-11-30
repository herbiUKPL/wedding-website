import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

// Hearts and comments on photos, kept in /data/social.json. A guest's browser is known only by a random id in
// a cookie, so each browser can heart a photo once and see its own comments while they wait for approval.

const MAX_LIKES = 5000;

export class Social {
  constructor(dataDir) {
    this.file = path.join(dataDir, 'social.json');
    this.data = { likes: {}, comments: [] };
    this.queue = Promise.resolve();
  }

  async init() {
    try {
      Object.assign(this.data, JSON.parse(await fs.readFile(this.file, 'utf8')));
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
  }

  save() {
    const run = this.queue.catch(() => {}).then(async () => {
      const tmp = `${this.file}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(this.data));
      await fs.rename(tmp, this.file);
    });
    this.queue = run;
    return run;
  }

  // ---- Hearts ----

  likes(photoId) {
    return this.data.likes[photoId]?.length || 0;
  }

  liked(photoId, visitor) {
    return Boolean(visitor && this.data.likes[photoId]?.includes(visitor));
  }

  async setLike(photoId, visitor, on) {
    const list = (this.data.likes[photoId] ??= []);
    const i = list.indexOf(visitor);
    // Each browser gets a fresh random id, so cap a photo's list: counts stay honest at wedding scale and the
    // file can't be grown without limit by clearing cookies.
    if (on && i < 0) {
      if (list.length >= MAX_LIKES) return false;
      list.push(visitor);
    }
    else if (!on && i > -1) list.splice(i, 1);
    else return false;
    if (!list.length) delete this.data.likes[photoId];
    await this.save();
    return true;
  }

  totalLikes() {
    return Object.values(this.data.likes).reduce((n, list) => n + list.length, 0);
  }

  mostLiked(limit) {
    return Object.entries(this.data.likes)
      .map(([id, list]) => ({ id, likes: list.length }))
      .sort((a, b) => b.likes - a.likes)
      .slice(0, limit);
  }

  // ---- Comments ----

  async addComment({ photoId, name, text, visitor }) {
    const comment = {
      id: crypto.randomBytes(9).toString('base64url'),
      photoId, name, text, visitor,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    this.data.comments.push(comment);
    await this.save();
    return comment;
  }

  // What a guest sees under a photo: approved comments plus their own that are still waiting.
  commentsFor(photoId, visitor) {
    return this.data.comments
      .filter((c) => c.photoId === photoId && (c.status === 'approved' || (c.status === 'pending' && visitor && c.visitor === visitor)))
      .map((c) => ({ id: c.id, name: c.name, text: c.text, createdAt: c.createdAt, pending: c.status === 'pending' }));
  }

  approvedCount(photoId) {
    return this.data.comments.filter((c) => c.photoId === photoId && c.status === 'approved').length;
  }

  list({ status, cursor = 0, limit = 40 }) {
    const all = this.data.comments.filter((c) => c.status === status).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const page = all.slice(cursor, cursor + limit);
    return { comments: page, next: cursor + limit < all.length ? cursor + limit : null };
  }

  counts() {
    const out = { pending: 0, approved: 0, rejected: 0 };
    for (const c of this.data.comments) out[c.status] += 1;
    return out;
  }

  async updateComment(id, patch) {
    const comment = this.data.comments.find((c) => c.id === id);
    if (!comment) return null;
    Object.assign(comment, patch);
    await this.save();
    return comment;
  }
}
