// Our own confirm dialog, in place of the browser's: a heading, the details, and buttons named after what
// they do. ask() resolves true for the action, false for Cancel, Esc or a tap outside.
//
//   if (!(await ask({ title: 'Remove Alex?', text: 'They won’t be able to sign in.', action: 'Remove', danger: true }))) return;

let dialog;

function build() {
  dialog = document.createElement('dialog');
  dialog.className = 'ask';
  dialog.setAttribute('aria-labelledby', 'ask-title');
  dialog.setAttribute('aria-describedby', 'ask-text');
  dialog.innerHTML = `<form method="dialog" class="ask__box">
    <h2 class="ask__title" id="ask-title"></h2>
    <p class="ask__text" id="ask-text"></p>
    <div class="ask__actions">
      <button class="btn btn--outline btn--small" value="cancel" data-ask-cancel>Cancel</button>
      <button class="btn btn--red btn--small" value="ok" data-ask-ok></button>
    </div>
  </form>`;
  // A tap on the dimmed backdrop (the dialog itself, outside the box) cancels.
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close('cancel'); });
  document.body.append(dialog);
}

export function ask({ title, text = '', action = 'OK', danger = false }) {
  if (!dialog) build();
  dialog.querySelector('.ask__title').textContent = title;
  const p = dialog.querySelector('.ask__text');
  p.textContent = text;
  p.hidden = !text;
  const ok = dialog.querySelector('[data-ask-ok]');
  ok.textContent = action;
  ok.classList.toggle('btn--danger', danger);
  dialog.returnValue = '';
  dialog.showModal();
  // Start on Cancel when the action can't be undone, so Enter doesn't do it by accident.
  (danger ? dialog.querySelector('[data-ask-cancel]') : ok).focus();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'), { once: true });
  });
}
