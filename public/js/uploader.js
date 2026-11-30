import { fill, plural, ui } from './i18n.js';

// Uploads photos one at a time so a phone on hotel wifi gets steady progress and a failed photo doesn't sink the rest.

function send(endpoint, file, { by, takenBy }, onProgress) {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    const body = new FormData();
    if (takenBy) body.append('takenBy', takenBy);
    if (by) body.append('by', by);
    body.append('photo', file);
    xhr.open('POST', endpoint);
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
    xhr.onload = () => {
      let data = {};
      try { data = JSON.parse(xhr.responseText); } catch {}
      resolve(xhr.status >= 200 && xhr.status < 300 ? { ok: true } : { ok: false, error: data.error || fill(ui.uploadFailed, { status: xhr.status }), status: xhr.status });
    };
    xhr.onerror = () => resolve({ ok: false, error: ui.connection });
    xhr.send(body);
  });
}

export function setupUploader(el, { onDone } = {}) {
  if (!el) return;
  const input = el.querySelector('[data-file]');
  const button = el.querySelector('[data-choose]');
  const nameField = el.querySelector('input[name="by"]');
  const progress = el.querySelector('[data-progress]');
  const bar = el.querySelector('[data-bar]');
  const status = el.querySelector('[data-status]');
  const admin = 'admin' in el.dataset;
  const guestBox = el.querySelector('[data-guest]');
  const takenBy = () => el.querySelector('input[name="takenBy"]:checked')?.value;
  let busy = false;

  if (admin) {
    el.querySelectorAll('input[name="takenBy"]').forEach((r) => r.addEventListener('change', () => { guestBox.hidden = takenBy() !== 'guest'; }));
  } else {
    try { nameField.value = localStorage.getItem('uploaderName') || ''; } catch {}
  }

  async function run(files) {
    files = [...files].filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif|avif|gif|tiff?)$/i.test(f.name));
    if (!files.length || busy) return;
    busy = true;
    button.disabled = true;
    progress.hidden = false;
    const meta = admin ? { takenBy: takenBy(), by: takenBy() === 'guest' ? nameField.value.trim() : '' } : { by: nameField.value.trim() };
    try { if (!admin) localStorage.setItem('uploaderName', meta.by); } catch {}

    let done = 0;
    const errors = [];
    for (const [i, file] of files.entries()) {
      status.textContent = fill(ui.uploading, { i: i + 1, n: files.length });
      let result;
      // A busy server (many guests uploading at once) answers 503: wait a moment and send the same photo again.
      for (let attempt = 0; ; attempt += 1) {
        result = await send(el.dataset.endpoint, file, meta, (p) => { bar.style.width = `${((i + p) / files.length) * 100}%`; });
        if (result.status !== 503 || attempt >= 20) break;
        await new Promise((r) => setTimeout(r, 2000 + Math.random() * 3000));
      }
      if (result.ok) done += 1;
      else {
        errors.push(result.error);
        if (result.status === 401) break;
      }
    }

    bar.style.width = '100%';
    status.textContent = done ? plural(admin ? ui.added : ui.sent, done) : '';
    if (errors.length) status.textContent += ` ${fill(ui.failed, { n: errors.length })} ${[...new Set(errors)].join(' ')}`;
    input.value = '';
    button.disabled = false;
    busy = false;
    setTimeout(() => { progress.hidden = true; bar.style.width = '0'; }, 1200);
    if (done && onDone) onDone();
  }

  button.addEventListener('click', () => input.click());
  input.addEventListener('change', () => run(input.files));

  // Desktop: drop photos onto the panel.
  ['dragenter', 'dragover'].forEach((type) => el.addEventListener(type, (e) => { e.preventDefault(); el.classList.add('is-dragging'); }));
  ['dragleave', 'drop'].forEach((type) => el.addEventListener(type, () => el.classList.remove('is-dragging')));
  el.addEventListener('drop', (e) => { e.preventDefault(); run(e.dataTransfer.files); });
}
