import { fill, ui } from './i18n.js';
import { setupUploader } from './uploader.js';

const root = document.querySelector('[data-album]');
const grid = root.querySelector('[data-grid]');
const more = root.querySelector('[data-more]');
const empty = root.querySelector('[data-empty]');
const filters = root.querySelectorAll('[data-filter]');
const photoUrl = (id, size) => `${root.dataset.photo}/${id}/${size}`;

const HEART = '<svg class="heart-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.2 0 3.6 1.2 5.4 3.2 1.8-2 3.2-3.2 5.4-3.2 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z"/></svg>';
const BUBBLE = '<svg class="bubble-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>';

const altText = (p) => p.caption || (p.by ? fill(ui.photoBy, { name: p.by }) : ui.weddingPhoto);

// Starts on whichever filter the page marks as pressed (the album opens on our photos first).
let filter = root.querySelector('[data-filter][aria-pressed="true"]')?.dataset.filter || 'all';
let next = 0;
let photos = [];
let loading = false;

async function load(reset) {
  if (loading) return;
  loading = true;
  more.disabled = true;
  if (reset) { next = 0; photos = []; grid.replaceChildren(); }
  try {
    const res = await fetch(`${root.dataset.api}?filter=${filter}&cursor=${next}`);
    if (res.status === 401) return location.reload();
    const data = await res.json();
    data.photos.forEach((p) => { grid.append(tile(p, photos.length)); photos.push(p); });
    next = data.next;
    more.hidden = next === null;
    empty.hidden = photos.length > 0;
  } finally {
    loading = false;
    more.disabled = false;
  }
}

function tile(p, index) {
  const figure = document.createElement('figure');
  figure.className = 'tile';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tile__open';
  const img = document.createElement('img');
  img.src = photoUrl(p.id, 'thumb');
  img.alt = altText(p);
  img.loading = 'lazy';
  img.width = 640;
  img.height = Math.round((640 * p.height) / p.width) || 640;
  button.append(img);
  button.addEventListener('click', () => openLightbox(index));
  figure.append(button);

  // Under the photo: who took it, then its hearts and comments. Hearting happens in the full-size view.
  const meta = document.createElement('figcaption');
  meta.className = 'tile__meta';
  const by = document.createElement('span');
  by.className = 'tile__by';
  by.textContent = p.by || '';
  const counts = document.createElement('span');
  counts.className = 'tile__counts';
  counts.setAttribute('aria-hidden', 'true');
  meta.append(by, counts);
  tileCounts.set(p.id, { meta, counts });
  renderTileCounts(p);
  figure.append(meta);
  return figure;
}

// ---- Hearts ----

// The little "♥ 3  💬 1" under each tile, kept in step when someone hearts a photo in the full-size view.
const tileCounts = new Map();

function renderTileCounts(p) {
  const entry = tileCounts.get(p.id);
  if (!entry) return;
  entry.counts.replaceChildren();
  if (p.likes) {
    const likes = document.createElement('span');
    likes.className = `tile__count${p.liked ? ' is-liked' : ''}`;
    likes.innerHTML = HEART;
    likes.append(String(p.likes));
    entry.counts.append(likes);
  }
  if (p.comments) {
    const comments = document.createElement('span');
    comments.className = 'tile__count';
    comments.innerHTML = BUBBLE;
    comments.append(String(p.comments));
    entry.counts.append(comments);
  }
  entry.meta.hidden = !p.by && !p.likes && !p.comments;
}

// Every heart button for a photo shows the same state.
const hearts = new Map();

function heartButton(p, existing) {
  const b = existing || document.createElement('button');
  if (!existing) {
    b.type = 'button';
    b.className = 'heart';
    b.innerHTML = HEART;
    const label = document.createElement('span');
    label.className = 'visually-hidden';
    label.textContent = ui.like;
    const n = document.createElement('span');
    n.dataset.n = '';
    b.append(label, n);
    b.addEventListener('click', () => toggleLike(photos.find((x) => x.id === b.dataset.id)));
    if (!hearts.has(p.id)) hearts.set(p.id, new Set());
    hearts.get(p.id).add(b);
  }
  b.dataset.id = p.id;
  b.setAttribute('aria-pressed', String(Boolean(p.liked)));
  b.querySelector('[data-n]').textContent = p.likes ? String(p.likes) : '';
  return b;
}

function refreshHearts(p) {
  hearts.get(p.id)?.forEach((b) => heartButton(p, b));
  renderTileCounts(p);
  if (photos[current] === p) heartButton(p, boxLike);
}

async function toggleLike(p) {
  if (!p) return;
  const before = { liked: p.liked, likes: p.likes };
  p.liked = !p.liked;
  p.likes += p.liked ? 1 : -1;
  refreshHearts(p);
  if (p.liked) [...(hearts.get(p.id) || []), boxLike].forEach((b) => { b.classList.remove('is-pop'); void b.offsetWidth; b.classList.add('is-pop'); });
  try {
    const res = await fetch(`${root.dataset.like}/${p.id}/like`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ liked: p.liked }),
    });
    if (!res.ok) throw new Error(res.status);
    Object.assign(p, await res.json());
  } catch {
    Object.assign(p, before);
  }
  refreshHearts(p);
}

filters.forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.filter === filter) return;
  filter = b.dataset.filter;
  filters.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  load(true);
}));
more.addEventListener('click', () => load(false));

// ---- Lightbox ----

const box = document.querySelector('[data-lightbox]');
const boxImg = box.querySelector('[data-lightbox-img]');
const caption = box.querySelector('[data-lightbox-caption]');
const boxLike = box.querySelector('[data-lightbox-like]');
let current = 0;
boxLike.addEventListener('click', () => toggleLike(photos[current]));

function show(i) {
  current = (i + photos.length) % photos.length;
  const p = photos[current];
  boxImg.src = photoUrl(p.id, 'display');
  boxImg.alt = altText(p);
  caption.textContent = [p.caption, p.by && fill(ui.photoBy, { name: p.by })].filter(Boolean).join('. ');
  heartButton(p, boxLike);
  comments?.show(p);
  if (current >= photos.length - 3 && next !== null) load(false);
}

function openLightbox(i) {
  show(i);
  box.showModal();
}

box.querySelector('[data-prev]').addEventListener('click', () => show(current - 1));
box.querySelector('[data-next]').addEventListener('click', () => show(current + 1));
box.querySelector('[data-close]').addEventListener('click', () => box.close());
box.addEventListener('click', (e) => { if (e.target === box || e.target.classList.contains('lightbox__figure')) box.close(); });
box.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea')) return;
  if (e.key === 'ArrowLeft') show(current - 1);
  if (e.key === 'ArrowRight') show(current + 1);
});
let touchX = null;
box.addEventListener('touchstart', (e) => { touchX = e.target.closest('[data-comments-panel]') ? null : e.touches[0].clientX; }, { passive: true });
box.addEventListener('touchend', (e) => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
  touchX = null;
});
box.addEventListener('close', () => { boxImg.removeAttribute('src'); comments?.close(); });

// ---- Comments (album only) ----

const comments = root.dataset.comments ? setupComments() : null;

function setupComments() {
  const panel = box.querySelector('[data-comments-panel]');
  const list = panel.querySelector('[data-comments-list]');
  const empty = panel.querySelector('[data-comments-empty]');
  const form = panel.querySelector('[data-comment-form]');
  const status = panel.querySelector('[data-comment-status]');
  const openButton = box.querySelector('[data-open-comments]');
  const api = (p) => `${root.dataset.comments}/${p.id}/comments`;
  let photo = null;
  let request = 0;

  try { form.elements.name.value = localStorage.getItem('uploaderName') || ''; } catch {}

  function item(c) {
    const li = document.createElement('li');
    li.className = 'comment';
    const head = document.createElement('p');
    head.className = 'comment__head';
    const name = document.createElement('strong');
    name.textContent = c.name;
    const when = document.createElement('time');
    when.dateTime = c.createdAt;
    when.textContent = new Date(c.createdAt).toLocaleDateString(ui.lang === 'en' ? 'en-GB' : ui.lang, { day: 'numeric', month: 'short' });
    head.append(name, ' ', when);
    const text = document.createElement('p');
    text.className = 'comment__text';
    text.textContent = c.text;
    li.append(head, text);
    if (c.pending) {
      const note = document.createElement('p');
      note.className = 'comment__pending';
      note.textContent = ui.commentPending;
      li.append(note);
    }
    return li;
  }

  async function load() {
    const mine = ++request;
    list.replaceChildren();
    empty.hidden = true;
    const res = await fetch(api(photo));
    if (mine !== request || !res.ok) return;
    const data = await res.json();
    data.comments.forEach((c) => list.append(item(c)));
    empty.hidden = data.comments.length > 0;
  }

  const isOpen = () => !panel.hidden;
  function open() {
    panel.hidden = false;
    box.classList.add('has-comments');
    load();
    panel.querySelector('[data-close-comments]').focus();
  }
  function close() {
    panel.hidden = true;
    box.classList.remove('has-comments');
    status.textContent = '';
  }

  openButton.addEventListener('click', () => (isOpen() ? close() : open()));
  panel.querySelector('[data-close-comments]').addEventListener('click', () => { close(); openButton.focus(); });
  // Escape closes the comments first, then the photo.
  box.addEventListener('cancel', (e) => { if (isOpen()) { e.preventDefault(); close(); openButton.focus(); } });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = form.elements.name.value.trim();
    const text = form.elements.text.value.trim();
    if (!name || !text) return;
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      const res = await fetch(api(photo), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || ui.commentFailed);
      list.append(item(data.comment));
      empty.hidden = true;
      form.elements.text.value = '';
      status.textContent = ui.commentThanks;
      try { localStorage.setItem('uploaderName', name); } catch {}
    } catch (err) {
      status.textContent = err.message || ui.commentFailed;
    } finally {
      button.disabled = false;
    }
  });

  return {
    show(p) {
      photo = p;
      openButton.querySelector('[data-n]').textContent = p.comments ? String(p.comments) : '';
      status.textContent = '';
      if (isOpen()) load();
    },
    close,
  };
}

setupUploader(document.querySelector('[data-uploader]'));
load(true);
