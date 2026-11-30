// The setup wizard: one step at a time beside a live preview. Without this script every step shows at once.
const root = document.querySelector('[data-setup]');
const form = root.querySelector('form');
const steps = [...form.querySelectorAll('[data-step]')];
const dots = [...root.querySelectorAll('[data-dot]')];
const back = form.querySelector('[data-back]');
const next = form.querySelector('[data-next]');
const finish = form.querySelector('[data-finish]');
const data = JSON.parse(document.getElementById('setup-data').textContent);
const mini = root.querySelector('[data-mini]');
const field = (name) => form.querySelector(`[name="${name}"]`);
let current = Math.max(0, steps.findIndex((s) => 'error' in s.dataset));

root.classList.add('is-stepped');

function show(i) {
  current = i;
  steps.forEach((s, n) => { s.hidden = n !== i; });
  dots.forEach((d, n) => {
    d.classList.toggle('is-done', n < i);
    d.classList.toggle('is-current', n === i);
  });
  back.hidden = i === 0;
  next.hidden = i === steps.length - 1;
  finish.hidden = i !== steps.length - 1;
  const first = steps[i].querySelector('.setup__error') || steps[i].querySelector('input:not([type=hidden]):not([type=radio]):not([type=checkbox]):not([type=file])');
  first?.focus({ preventScroll: true });
  window.scrollTo({ top: 0 });
}

function say(step, message) {
  let box = step.querySelector('[data-live-error]');
  if (!box) {
    box = document.createElement('p');
    box.className = 'setup__error';
    box.setAttribute('role', 'alert');
    box.dataset.liveError = '';
    step.querySelector('legend').after(box);
  }
  box.textContent = message;
  return false;
}

// Checks this step before moving on, with the message on the page rather than in a pop-up.
function valid(step) {
  step.querySelector('[data-live-error]')?.remove();
  for (const input of step.querySelectorAll('input:not([type=file])')) {
    if (!input.checkValidity()) {
      input.focus();
      const label = input.closest('.cfield')?.querySelector('.cfield__label')?.textContent || 'This';
      return say(step, `${label.trim()}: ${input.validationMessage}`);
    }
  }
  if (step.dataset.step === 'languages') {
    if (otherInput.value.trim() && !otherLang) return say(step, 'Check the code for your other language, or leave it empty.');
    const langs = chosenLangs();
    const main = form.querySelector('[name=mainLang]:checked')?.value;
    if (!langs.length) return say(step, 'Choose at least one language.');
    if (langs.length > 3) return say(step, 'Choose up to three languages.');
    if (!langs.includes(main)) return say(step, 'Choose the main language from the ones you picked.');
  }
  if (step.dataset.step === 'login') {
    const [a, b] = [field('password').value, field('password2').value];
    if (a.length < 10) return say(step, 'Use at least 10 characters for your password.');
    if (a !== b) return say(step, 'The two passwords don’t match.');
  }
  return true;
}

next.addEventListener('click', () => { if (valid(steps[current])) show(current + 1); });
back.addEventListener('click', () => show(current - 1));
form.addEventListener('keydown', (e) => {
  // Enter that confirms an IME composition (Vietnamese Telex, CJK) is not "next step".
  // Safari reports that keydown with isComposing false but keyCode 229.
  if (e.isComposing || e.keyCode === 229) return;
  if (e.key === 'Enter' && e.target.tagName === 'INPUT' && current < steps.length - 1) { e.preventDefault(); next.click(); }
});
form.addEventListener('submit', (e) => {
  if (!valid(steps[current])) { e.preventDefault(); return; }
  finish.disabled = true;
  finish.textContent = 'Creating your website…';
});

// ---- Live preview ----

// A language typed in "Another language?" counts as chosen once its code is recognised.
const otherInput = form.querySelector('[data-other-lang]');
let otherLang = null;
function readOtherLang() {
  const code = otherInput.value.trim().toLowerCase();
  const nameBox = root.querySelector('[data-other-lang-name]');
  otherLang = null;
  if (!code) { nameBox.textContent = ''; return; }
  try {
    const en = new Intl.DisplayNames(['en'], { type: 'language' }).of(code);
    const own = new Intl.DisplayNames([code], { type: 'language' }).of(code);
    const locale = new Intl.Locale(code);
    const dir = (locale.getTextInfo?.() || locale.textInfo)?.direction;
    if (!en || en === code) throw new Error('unknown');
    if (dir === 'rtl') { nameBox.textContent = `${en} is written right to left, which isn’t supported yet.`; return; }
    otherLang = { id: code, name: en };
    nameBox.textContent = own && own !== en ? `${en} · ${own}` : en;
  } catch {
    nameBox.textContent = 'Not a language code we recognise.';
  }
}
const chosenLangs = () => [...form.querySelectorAll('[name=langs]:checked')].map((i) => i.value).concat(otherLang ? [otherLang.id] : []);
document.querySelectorAll('[data-font]').forEach((el) => { el.style.fontFamily = `'${el.dataset.font}'`; });
document.querySelectorAll('[data-color]').forEach((el) => {
  if (el === mini) el.style.setProperty('--red', el.dataset.color);
  else el.style.background = el.dataset.color;
});

function updatePreview() {
  root.querySelector('[data-mini-name1]').textContent = field('name1').value.trim() || 'Alex';
  root.querySelector('[data-mini-name2]').textContent = field('name2').value.trim() || 'Sam';
  const d = field('date').value;
  root.querySelector('[data-mini-date]').textContent = d ? d.split('-').reverse().join('.') : '12.06.2027';
  const main = form.querySelector('[name=mainLang]:checked')?.value;
  const langs = chosenLangs().sort((a, b) => (a === main ? -1 : b === main ? 1 : 0));
  root.querySelector('[data-mini-announce]').textContent = langs.map((l) => data.announce[l]).filter(Boolean).join(' · ');
  const accent = form.querySelector('[name=accent]:checked')?.value;
  if (accent) mini.style.setProperty('--red', data.presets[accent] || accent);
  // Only the languages that are ticked can be the main one; pick the first if the main one was unticked.
  const otherChip = root.querySelector('[data-main-option="other"]');
  const otherRadio = otherChip.querySelector('input');
  otherRadio.value = otherLang?.id || '';
  otherChip.querySelector('[data-other-main-name]').textContent = otherLang?.name || '';
  const options = [...root.querySelectorAll('[data-main-option]')];
  options.forEach((o) => { o.hidden = o === otherChip ? !otherLang : !langs.includes(o.dataset.mainOption); });
  if (langs.length && !langs.includes(main)) {
    const first = [...form.querySelectorAll('[name=mainLang]')].find((r) => r.value === langs[0]);
    if (first) first.checked = true;
  }
  const font = form.querySelector('[name=font]:checked');
  if (font) root.querySelector('[data-mini-font]').style.fontFamily = font.parentElement.querySelector('[data-font]').style.fontFamily;
  root.querySelectorAll('[data-font-names]').forEach((el) => { el.textContent = `${field('name1').value.trim() || 'Alex'} & ${field('name2').value.trim() || 'Sam'}`; });
  root.querySelector('[data-main-lang]').hidden = langs.length < 2;
}
otherInput.addEventListener('input', () => { readOtherLang(); updatePreview(); });
form.addEventListener('input', updatePreview);
form.addEventListener('change', updatePreview);

const coverInput = form.querySelector('[data-cover-input]');
coverInput.addEventListener('change', () => {
  const file = coverInput.files[0];
  const photo = root.querySelector('[data-mini-photo]');
  root.querySelector('[data-cover-label]').textContent = file ? file.name : 'Choose a photo';
  // With their own photo, offer a caption and description; without one, the preview shows the built-in photo.
  root.querySelector('[data-cover-text]').hidden = !file;
  photo.querySelector('img').src = file ? URL.createObjectURL(file) : photo.dataset.default;
});

// The name typed in step 2 is a good guess for the login name.
field('name1').addEventListener('change', (e) => {
  if (!field('adminName').value) field('adminName').value = e.target.value;
});

readOtherLang();
updatePreview();
show(current);
