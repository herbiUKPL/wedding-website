// Mobile menu. Loaded on every page. (The language switch is plain links handled by the server.)
(() => {
  const menuButton = document.querySelector('.site-header__menu');
  const nav = document.getElementById('site-nav');
  if (!menuButton || !nav) return;
  const setOpen = (open) => {
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? menuButton.dataset.closeLabel : menuButton.dataset.openLabel);
    nav.classList.toggle('is-open', open);
  };
  menuButton.addEventListener('click', () => setOpen(menuButton.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); menuButton.focus(); }
  });
})();

// Admin tips start folded on phones, where they'd push the form down; on wider screens they sit beside it.
if (window.matchMedia('(max-width: 999px)').matches) document.querySelectorAll('[data-tips]').forEach((d) => d.removeAttribute('open'));
