(() => {
  'use strict';
  const root = document.documentElement;

  /* Theme: remembers the visitor's choice, defaults to the system setting */
  const themeBtn = document.getElementById('theme');
  const label = themeBtn?.querySelector('.theme-label');
  const sync = () => {
    const dark = root.dataset.theme === 'dark';
    const text = dark ? 'Switch to light mode' : 'Switch to dark mode';
    themeBtn?.setAttribute('aria-label', text);
    if (label) label.textContent = dark ? 'Light mode' : 'Dark mode';
  };
  sync();
  themeBtn?.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) { /* private mode */ }
    sync();
  });

  /* Section highlight in the side list and the phone bar */
  const links = [...document.querySelectorAll('.toc a, .mbar a')];
  const ids = [...new Set(links.map((a) => a.getAttribute('href').slice(1)))];
  const sections = ids.map((id) => document.getElementById(id)).filter(Boolean);
  const mbar = document.querySelector('.mbar');
  let current = '';
  const setActive = (id) => {
    if (id === current) return;
    current = id;
    links.forEach((a) => {
      const on = a.getAttribute('href') === `#${id}`;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      if (on && a.parentElement === mbar && getComputedStyle(mbar).display !== 'none') {
        mbar.scrollTo({ left: a.offsetLeft - 20, behavior: 'smooth' });
      }
    });
  };
  let raf = 0;
  const update = () => {
    raf = 0;
    const bottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (bottom) { setActive(sections[sections.length - 1].id); return; }
    const mark = window.innerHeight * 0.3;
    let id = sections[0].id;
    for (const s of sections) { if (s.getBoundingClientRect().top <= mark) id = s.id; else break; }
    setActive(id);
  };
  if (sections.length) {
    update();
    window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  }

  /* Copy BibTeX */
  const bibtex = `@inproceedings{almahim2024airquality,
  author    = {Al Mahim, Syed Amin and Monir, M. Fahad and Chowdhury, A. H. and Amin, M. Ashraful},
  title     = {Towards A Low-Cost Air Quality Monitoring System in Mega-Cities: Design and Deployment},
  booktitle = {2024 IEEE 9th International Conference for Convergence in Technology (I2CT)},
  year      = {2024},
  doi       = {10.1109/I2CT61223.2024.10544206}
}`;
  const toast = document.getElementById('toast');
  let toastTimer = 0;
  const show = (msg) => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
  };
  document.querySelectorAll('[data-copy="bibtex"]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(bibtex); show('BibTeX copied'); }
      catch (e) { show('Could not copy. Your browser blocked the clipboard.'); }
    });
  });

  /* Year and new-tab labels */
  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
  document.querySelectorAll('a[target="_blank"]').forEach((a) => {
    if (!a.getAttribute('aria-label')) a.setAttribute('aria-label', `${a.textContent.trim()} (opens in a new tab)`);
  });
})();
