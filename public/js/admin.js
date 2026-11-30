import { ask } from './dialog.js';
import { setupUploader } from './uploader.js';

// The Photos page: review, approve, caption, and add our own.
const root = document.querySelector('[data-admin]');
if (root) setupPhotos(root);
const commentsRoot = document.querySelector('[data-comments-admin]');
if (commentsRoot) setupComments(commentsRoot);

function setupPhotos(root) {
  const list = root.querySelector('[data-list]');
  const empty = root.querySelector('[data-empty]');
  const more = root.querySelector('[data-more]');
  const tabs = root.querySelectorAll('[data-status-tab]');
  const photoUrl = (id, size) => `${root.dataset.photo}/${id}/${size}`;

  let status = 'pending';
  let next = 0;

  function setCounts(counts) {
    for (const [key, n] of Object.entries(counts)) root.querySelector(`[data-count="${key}"]`).textContent = n;
  }

  async function load(reset) {
    if (reset) { next = 0; list.replaceChildren(); }
    const res = await fetch(`${root.dataset.api}?status=${status}&cursor=${next}`);
    if (res.status === 401) return location.reload();
    const data = await res.json();
    data.photos.forEach((p) => list.append(item(p)));
    setCounts(data.counts);
    next = data.next;
    more.hidden = next === null;
    empty.hidden = list.children.length > 0;
  }

  async function patch(id, body) {
    const res = await fetch(`${root.dataset.api}/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.status === 401) return location.reload();
    const data = await res.json();
    setCounts(data.counts);
    return data.photo;
  }

  let fieldCount = 0;

  function button(label, onClick, primary) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (primary) b.dataset.primary = '';
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }

  function field(labelText, name, value, max, multiline) {
    const wrap = document.createElement('div');
    wrap.className = 'admin-field';
    const id = `f${++fieldCount}`;
    const label = document.createElement('label');
    label.htmlFor = id;
    label.textContent = labelText;
    const input = document.createElement(multiline ? 'textarea' : 'input');
    input.id = id;
    input.name = name;
    input.maxLength = max;
    input.value = value;
    if (multiline) input.rows = 2;
    wrap.append(label, input);
    return { wrap, input };
  }

  function item(p) {
    const li = document.createElement('li');
    li.className = 'admin-item';

    const link = document.createElement('a');
    link.href = photoUrl(p.id, 'display');
    link.target = '_blank';
    link.rel = 'noopener';
    const img = document.createElement('img');
    img.src = photoUrl(p.id, 'thumb');
    img.alt = p.by ? `Photo by ${p.by}` : 'Uploaded photo';
    img.loading = 'lazy';
    link.append(img);

    const meta = document.createElement('div');
    meta.className = 'admin-item__meta';
    const when = new Date(p.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
    meta.textContent = p.reviewedBy ? `Uploaded ${when}. Last changed by ${p.reviewedByName || p.reviewedBy}.` : `Uploaded ${when}.`;
    const social = [p.likes && `${p.likes} ${p.likes === 1 ? 'heart' : 'hearts'}`, p.comments && `${p.comments} ${p.comments === 1 ? 'comment' : 'comments'}`].filter(Boolean);
    if (social.length) meta.textContent += ` ${social.join(', ')}.`;

    // Name and caption, editable before or after approving.
    const edit = document.createElement('form');
    edit.className = 'admin-item__edit';
    const byField = field('Name', 'by', p.by, 60);
    const captionField = field('Caption', 'caption', p.caption || '', 280, true);
    const save = button('Save', null);
    save.type = 'submit';
    const saved = document.createElement('span');
    saved.className = 'admin-item__saved';
    saved.setAttribute('role', 'status');
    edit.append(byField.wrap, captionField.wrap, save, saved);
    edit.addEventListener('submit', async (e) => {
      e.preventDefault();
      const updated = await patch(p.id, { by: byField.input.value, caption: captionField.input.value });
      if (updated) { Object.assign(p, updated); saved.textContent = 'Saved'; setTimeout(() => { saved.textContent = ''; }, 2000); }
    });

    const actions = document.createElement('div');
    actions.className = 'admin-item__actions';
    // Approving also saves any edits typed into the name and caption fields.
    const move = (to) => async () => {
      await patch(p.id, { status: to, by: byField.input.value, caption: captionField.input.value });
      li.remove();
      empty.hidden = list.children.length > 0;
    };
    if (p.status !== 'approved') actions.append(button('Approve', move('approved'), true));
    if (p.status !== 'rejected') actions.append(button('Hide', move('rejected')));
    if (p.status === 'rejected') actions.append(button('Back to pending', move('pending')));

    const label = document.createElement('label');
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = p.fromUs;
    check.addEventListener('change', () => patch(p.id, { fromUs: check.checked }));
    label.append(check, 'Ours');
    actions.append(label);

    // Only approved photos can go in the public gallery.
    if (p.status === 'approved') {
      const pubLabel = document.createElement('label');
      const pub = document.createElement('input');
      pub.type = 'checkbox';
      pub.checked = Boolean(p.public);
      pub.addEventListener('change', () => patch(p.id, { public: pub.checked }));
      pubLabel.append(pub, 'Public');
      actions.append(pubLabel);
    }

    li.append(link, edit, actions, meta);
    return li;
  }

  tabs.forEach((t) => t.addEventListener('click', () => {
    status = t.dataset.statusTab;
    tabs.forEach((x) => x.setAttribute('aria-pressed', String(x === t)));
    load(true);
  }));
  more.addEventListener('click', () => load(false));

  setupUploader(root.querySelector('[data-uploader]'), { onDone: () => load(true) });
  load(true);
}

// ---- Maintenance mode ----

const maint = document.querySelector('[data-maintenance]');
maint?.querySelector('[data-maintenance-toggle]').addEventListener('click', async (e) => {
  const turnOn = e.currentTarget.dataset.on !== 'true';
  const rsvp = 'rsvpToggle' in e.currentTarget.dataset;
  const button = e.currentTarget;
  if (rsvp && !turnOn && !(await ask({ title: 'Turn off RSVP?', text: 'Guests won’t be able to reply until you turn it back on. Replies so far are kept.', action: 'Turn off RSVP' }))) return;
  if (!rsvp && turnOn && !(await ask({ title: 'Turn on maintenance mode?', text: 'Guests will see a “Back soon” page until you turn it off. You can still use the whole site.', action: 'Turn on' }))) return;
  if ('launch' in button.dataset && !(await ask({ title: 'Open the website to guests?', text: 'They’ll see everything you’ve written. You can still change anything afterwards.', action: 'Open the website' }))) return;
  const body = { on: turnOn };
  const ping = maint.querySelector('[data-launch-ping]');
  if ('launch' in button.dataset && ping) Object.assign(body, { launchPing: ping.checked, shareAddress: ping.checked && maint.querySelector('[data-share-address]').checked });
  const res = await fetch(maint.dataset.api, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (res.ok) location.reload();
});

// Sharing the address only makes sense with the hello itself.
const pingBox = maint?.querySelector('[data-launch-ping]');
pingBox?.addEventListener('change', () => {
  const share = maint.querySelector('[data-share-address]');
  share.disabled = !pingBox.checked;
  if (!pingBox.checked) share.checked = false;
});

// ---- Share with guests ----

const shareStatus = document.querySelector('[data-share-status]');
const say = (text) => { if (!shareStatus) return; shareStatus.textContent = text; setTimeout(() => { shareStatus.textContent = ''; }, 2500); };

// The clipboard API only works on https (and localhost); on plain http the old copy command still does.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = Object.assign(document.createElement('textarea'), { value: text });
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  const ok = await copyText(b.dataset.copy);
  // Say so next to the button too: on long pages the shared status line can be off screen.
  const label = b.textContent;
  b.textContent = ok ? 'Copied' : 'Select the link and copy it';
  setTimeout(() => { b.textContent = label; }, 2000);
  say(ok ? 'Copied' : 'Couldn’t copy. Select the link and copy it yourself.');
}));

document.querySelectorAll('[data-share]').forEach((b) => b.addEventListener('click', async () => {
  const { shareTitle: title, shareText: text, shareUrl: link } = b.dataset;
  if (navigator.share) {
    try { await navigator.share({ title, text, url: link }); } catch {}
    return;
  }
  // Desktop browsers without a share sheet: copy the whole message instead.
  try {
    await navigator.clipboard.writeText(`${text} ${link}`);
    say('Message copied. Paste it into WhatsApp, email or wherever you like.');
  } catch {
    say('Couldn’t copy. Use Copy link instead.');
  }
}));

// Visitors page: bar sizes (sent as data-* because the CSP blocks inline styles).
for (const prop of ['height', 'width', 'bottom']) {
  document.querySelectorAll(`[data-${prop}]`).forEach((el) => { el.style[prop] = `${el.dataset[prop]}%`; });
}

// Visitors chart: one tooltip that follows the pointer (or a tap on phones) across the day columns.
const chart = document.querySelector('[data-chart]');
if (chart) {
  const tip = chart.querySelector('[data-tip-box]');
  let active;
  const show = (col) => {
    active?.classList.remove('is-active');
    active = col;
    chart.classList.toggle('has-tip', Boolean(col));
    if (!col) { tip.hidden = true; return; }
    col.classList.add('is-active');
    tip.textContent = col.dataset.tip;
    tip.hidden = false;
    const plot = chart.getBoundingClientRect();
    const box = col.getBoundingClientRect();
    const half = tip.offsetWidth / 2;
    const x = Math.min(Math.max(box.left + box.width / 2 - plot.left, half), plot.width - half);
    tip.style.left = `${x}px`;
  };
  chart.addEventListener('pointermove', (e) => {
    const col = e.target.closest('.vchart__col');
    if (col && col !== active) show(col);
  });
  chart.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') show(null); });
}

// The Comments page: approve or hide what guests wrote under album photos.
function setupComments(root) {
  const list = root.querySelector('[data-list]');
  const empty = root.querySelector('[data-empty]');
  const more = root.querySelector('[data-more]');
  const tabs = root.querySelectorAll('[data-status-tab]');
  let status = 'pending';
  let next = 0;

  function setCounts(counts) {
    for (const [key, n] of Object.entries(counts)) root.querySelector(`[data-count="${key}"]`).textContent = n;
  }

  async function load(reset) {
    if (reset) { next = 0; list.replaceChildren(); }
    const res = await fetch(`${root.dataset.api}?status=${status}&cursor=${next}`);
    if (res.status === 401) return location.reload();
    const data = await res.json();
    data.comments.forEach((c) => list.append(item(c)));
    setCounts(data.counts);
    next = data.next;
    more.hidden = next === null;
    empty.hidden = list.children.length > 0;
  }

  function item(c) {
    const li = document.createElement('li');
    li.className = 'comment-admin__item';
    const link = document.createElement('a');
    link.href = `${root.dataset.photo}/${c.photoId}/display`;
    link.target = '_blank';
    link.rel = 'noopener';
    const img = document.createElement('img');
    img.src = `${root.dataset.photo}/${c.photoId}/thumb`;
    img.alt = 'The photo this comment is on';
    img.loading = 'lazy';
    link.append(img);
    const head = document.createElement('p');
    head.className = 'comment-admin__head';
    const name = document.createElement('strong');
    name.textContent = c.name;
    const when = document.createElement('span');
    when.textContent = new Date(c.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
    head.append(name, when);
    const text = document.createElement('p');
    text.className = 'comment-admin__text';
    text.textContent = c.text;
    const actions = document.createElement('div');
    actions.className = 'admin-item__actions';
    const move = (to) => async () => {
      const res = await fetch(`${root.dataset.api}/${c.id}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: to }),
      });
      if (res.status === 401) return location.reload();
      if (!res.ok) return;
      setCounts((await res.json()).counts);
      li.remove();
      empty.hidden = list.children.length > 0;
    };
    const button = (label, to, primary) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      if (primary) b.dataset.primary = '';
      b.addEventListener('click', move(to));
      return b;
    };
    if (c.status !== 'approved') actions.append(button('Approve', 'approved', true));
    if (c.status !== 'rejected') actions.append(button('Hide', 'rejected'));
    if (c.status === 'rejected') actions.append(button('Back to pending', 'pending'));
    li.append(link, head, text, actions);
    return li;
  }

  tabs.forEach((tab) => tab.addEventListener('click', () => {
    status = tab.dataset.statusTab;
    tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
    load(true);
  }));
  more.addEventListener('click', () => load(false));
  load(true);
}

// The Content pages and Wedding details: one form per page, saved as JSON.
document.querySelectorAll('[data-content-form]').forEach(setupContentForm);

function setupContentForm(form) {
  const status = form.querySelector('[data-form-status]');
  const save = form.querySelector('[type="submit"]');
  let dirty = false;

  const autosave = 'autosave' in form.dataset;
  const changed = () => {
    if (autosave) return;
    dirty = true;
    status.textContent = 'Unsaved changes';
  };
  form.addEventListener('input', (e) => {
    changed();
    // Keep a folded card's one-line summary in step with what's typed.
    const row = e.target.closest('[data-row]');
    if (row) updateTitle(row);
  });
  // Switches and colours save as soon as they change.
  if (autosave) form.addEventListener('change', () => form.requestSubmit());

  function updateTitle(row) {
    const inputs = [...row.querySelectorAll('[data-key]')].filter((el) => !el.dataset.lang || el.dataset.lang === row.closest('form').querySelector('[data-lang]')?.dataset.lang);
    row.querySelector('[data-row-title]').textContent = inputs.slice(0, 2).map((el) => el.value.split('\n')[0]).filter(Boolean).join(' · ');
  }

  function renumber(group) {
    group.querySelectorAll(':scope [data-rows] > [data-row]').forEach((row, i) => {
      row.querySelector('[data-row-n]').textContent = `${group.dataset.item} ${i + 1}`;
      row.querySelector('[data-move-up]').hidden = i === 0;
    });
  }
  form.querySelectorAll('[data-group]').forEach(renumber);

  form.addEventListener('click', async (e) => {
    const group = e.target.closest('[data-group]');
    if (!group) return;
    const rows = group.querySelector('[data-rows]');
    const row = e.target.closest('[data-row]');
    if (e.target.closest('[data-add-row]')) {
      rows.append(group.querySelector('[data-row-template]').content.cloneNode(true));
      rows.lastElementChild.querySelector('.cgroup__body input, .cgroup__body textarea')?.focus();
    } else if (e.target.closest('[data-remove-row]')) {
      const title = row.querySelector('[data-row-title]').textContent;
      const label = row.querySelector('[data-row-n]').textContent + (title ? ` (${title})` : '');
      if (!(await ask({ title: `Remove ${label}?`, text: 'It goes from the website when you save.', action: 'Remove', danger: true }))) return;
      row.remove();
    } else if (e.target.closest('[data-move-up]') && row.previousElementSibling) {
      rows.insertBefore(row, row.previousElementSibling);
    } else return;
    renumber(group);
    changed();
  });

  // { values: { key: value or { en, pl, vi } }, groups: { key: [row, …] } }
  function read(scope, out, skipGroups) {
    scope.querySelectorAll('[data-key]').forEach((el) => {
      if (skipGroups && el.closest('[data-group]')) return;
      const key = el.dataset.key;
      if (el.type === 'checkbox') {
        out[key] ??= [];
        if (el.checked) out[key].push(el.value);
      } else if (el.type === 'radio') {
        if (el.checked) out[key] = el.value;
      } else if (el.dataset.lang) (out[key] ??= {})[el.dataset.lang] = el.value;
      else out[key] = el.value;
    });
    return out;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = { values: read(form, {}, true), groups: {} };
    form.querySelectorAll('[data-group]').forEach((g) => {
      body.groups[g.dataset.group] = [...g.querySelectorAll(':scope [data-rows] > [data-row]')].map((row) => read(row, {}, false));
    });
    // Forms that save as they change (switches, colours) have no Save button.
    if (save) save.disabled = true;
    status.textContent = 'Saving…';
    try {
      const res = await fetch(form.dataset.api, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.status === 401) { status.textContent = 'You’ve been signed out. Copy anything you typed, then sign in again.'; return; }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { status.textContent = data.error || `Not saved (${res.status}). Please try again.`; return; }
      dirty = false;
      status.textContent = autosave ? 'Saved.' : 'Saved. The website shows it now.';
      // Changing the languages changes which boxes every other form shows.
      if ('reload' in form.dataset) location.reload();
    } catch {
      status.textContent = 'Not saved: no connection. Please try again.';
    } finally {
      if (save) save.disabled = false;
    }
  });

  window.addEventListener('beforeunload', (e) => {
    if (dirty) e.preventDefault();
  });
}

// Settings: small forms (admins, album password, website address) sent as JSON.
document.querySelectorAll('[data-api-form]').forEach((form) => {
  const status = form.querySelector('[data-status]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.dataset.confirm && !(await ask({
      title: form.dataset.confirmTitle || 'Are you sure?', text: form.dataset.confirm, action: form.dataset.confirmAction || 'Continue', danger: 'danger' in form.dataset,
    }))) return;
    const button = form.querySelector('[type="submit"]');
    // Tick boxes that share a name (like the parts of the day) travel as a list, empty when none are ticked.
    const body = {};
    for (const [key, value] of new FormData(form)) {
      const group = form.querySelectorAll(`[type="checkbox"][name="${key}"]`).length > 1;
      body[key] = key in body ? [].concat(body[key], value) : group ? [value] : value;
    }
    form.querySelectorAll('[type="checkbox"][name]').forEach((box) => { if (!(box.name in body)) body[box.name] = []; });
    button.disabled = true;
    status.textContent = 'Saving…';
    try {
      const res = await fetch(form.dataset.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) { status.textContent = 'You’ve been signed out. Please sign in again.'; return; }
      if (!res.ok) { status.textContent = data.error || `Not saved (${res.status}). Please try again.`; return; }
      status.textContent = 'Saved.';
      form.querySelectorAll('input[type="password"]').forEach((i) => { i.value = ''; });
      if ('reload' in form.dataset) location.reload();
    } catch {
      status.textContent = 'Not saved: no connection. Please try again.';
    } finally {
      button.disabled = false;
    }
  });
});

// Settings → Cover photo.
const coverBox = document.querySelector('[data-cover]');
if (coverBox) {
  const file = coverBox.querySelector('[data-cover-file]');
  const status = coverBox.querySelector('[data-status]');
  coverBox.querySelector('[data-cover-choose]').addEventListener('click', () => file.click());
  file.addEventListener('change', async () => {
    if (!file.files[0]) return;
    const body = new FormData();
    body.append('photo', file.files[0]);
    status.textContent = 'Uploading…';
    const res = await fetch(coverBox.dataset.api, { method: 'POST', body }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (!res?.ok) { status.textContent = data?.error || 'Upload failed. Please try again.'; return; }
    location.reload();
  });
  coverBox.querySelector('[data-cover-remove]')?.addEventListener('click', async () => {
    if (!(await ask({ title: 'Remove the cover photo?', text: 'The home page goes back to the built-in photo, or to your names on their own.', action: 'Remove photo', danger: true }))) return;
    const res = await fetch(`${coverBox.dataset.api}/remove`, { method: 'POST' }).catch(() => null);
    if (res?.ok) location.reload();
    else status.textContent = 'Not removed. Please try again.';
  });
}

// Colours travel as data-color (the page's security policy blocks inline styles).
document.querySelectorAll('[data-color]').forEach((el) => {
  if (el.matches('[data-accent-preview]')) el.style.setProperty('--red', el.dataset.color);
  else el.style.background = el.dataset.color;
});

// Settings → Look → Colour: picking a swatch previews it at once; "Your own" opens the colour picker.
const preview = document.querySelector('[data-accent-preview]');
document.querySelectorAll('.swatch input[type="radio"]').forEach((radio) => radio.addEventListener('change', () => {
  const chip = radio.parentElement.querySelector('[data-color]');
  preview?.style.setProperty('--red', chip.dataset.color);
}));
const customColor = document.querySelector('[data-custom-color]');
customColor?.addEventListener('input', () => {
  const radio = document.querySelector('[data-custom-radio]');
  const chip = customColor.parentElement;
  radio.value = customColor.value;
  radio.checked = true;
  chip.dataset.color = customColor.value;
  chip.style.background = customColor.value;
  preview?.style.setProperty('--red', customColor.value);
});

// RSVPs: show all invitations, or only those waiting, coming or not coming.
document.querySelectorAll('[data-guest-filter]').forEach((b, _, all) => b.addEventListener('click', () => {
  all.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  document.querySelectorAll('.guest').forEach((g) => { g.hidden = b.dataset.guestFilter !== 'all' && g.dataset.status !== b.dataset.guestFilter; });
}));

// Font cards show each pair in its own fonts (named in data-font; inline styles are blocked by the page's policy).
document.querySelectorAll('[data-font]').forEach((el) => { el.style.fontFamily = `'${el.dataset.font}'`; });

// Settings → Languages → Language files: upload a translated file to one language.
document.querySelectorAll('[data-langfile]').forEach((row) => {
  const input = row.querySelector('[data-langfile-input]');
  const status = row.querySelector('[data-status]');
  row.querySelector('[data-langfile-choose]').addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      status.textContent = 'That file isn’t a language file. Download one from this page to see the format.';
      return;
    }
    const name = row.querySelector('.langfiles__name').textContent;
    if (!(await ask({ title: `Upload to ${name}?`, text: `${data.language ? `The file is marked as “${data.language}”. ` : ''}It replaces ${name}’s text. The previous version is kept, so it can be undone.`, action: 'Upload' }))) return;
    status.textContent = 'Uploading…';
    const res = await fetch(row.dataset.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: data.text ?? data }) }).catch(() => null);
    const out = await res?.json().catch(() => ({}));
    if (!res?.ok) { status.textContent = out?.error || 'Upload failed. Please try again.'; return; }
    const parts = [`${out.saved} ${out.saved === 1 ? 'text' : 'texts'} changed`];
    if (out.skipped.length) parts.push(`${out.skipped.length} skipped because a {placeholder} was missing or changed: ${out.skipped.slice(0, 5).join(', ')}${out.skipped.length > 5 ? '…' : ''}`);
    if (out.unknown) parts.push(`${out.unknown} not recognised and ignored`);
    status.textContent = `${parts.join('. ')}.`;
  });
});
