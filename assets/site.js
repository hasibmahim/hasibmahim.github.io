(() => {
  'use strict';
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Theme: remembers the visitor's choice, defaults to the system ---------- */
  const themeBtn = document.getElementById('theme');
  const syncTheme = () => {
    const dark = root.dataset.theme === 'dark';
    themeBtn?.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    const meta = document.querySelector('meta[name="theme-color"]:not([media])') || (() => {
      const m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); return m;
    })();
    meta.content = dark ? '#0e131c' : '#ffffff';
  };
  syncTheme();
  themeBtn?.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) { /* private mode */ }
    syncTheme();
  });

  /* ---------- Top bar: rule after scrolling, current section in the nav ---------- */
  const top = document.getElementById('top');
  const navLinks = [...document.querySelectorAll('.nav a[href^="#"]')];
  const navTargets = navLinks.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  let raf = 0;
  const onScroll = () => {
    raf = 0;
    top?.classList.toggle('scrolled', window.scrollY > 8);
    const mark = window.innerHeight * 0.35;
    let id = '';
    for (const s of navTargets) if (s.getBoundingClientRect().top <= mark) id = s.id;
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && navTargets.length) {
      id = navTargets[navTargets.length - 1].id;
    }
    navLinks.forEach((a) => {
      const on = a.getAttribute('href') === `#${id}`;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  };
  window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(onScroll); }, { passive: true });
  onScroll();

  /* ---------- The live figure ----------
     Made-up data that shows the thesis idea. Each dish has a true chance of being disliked.
     For people with long histories the model's score tracks that chance closely.
     For people with little history the score is pulled toward the middle and is noisier,
     so some likely dislikes look safe. One shared cutoff then breaks the promise for them. */
  const fig = document.getElementById('fig');
  if (fig) {
    const rng = (seed) => {
      let s = seed >>> 0;
      return () => {
        s += 0x6D2B79F5; let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };
    const gauss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
    const makeLane = (seed, n, center, shrink, noise, amp) => {
      const r = rng(seed); const out = [];
      for (let i = 0; i < n; i++) {
        const t = r();
        const disliked = r() < 0.005 + amp * Math.pow(t, 2.2);
        let s = center + shrink * (t - center) + noise * gauss(r);
        if (s < 0) s = -s;
        if (s > 1) s = 2 - s;
        s = Math.min(0.999, Math.max(0.001, s));
        out.push({ s, disliked, j: r() });
      }
      return out.sort((a, b) => a.s - b.s);
    };
    const N = 6000;
    const data = [makeLane(7, N, 0.4, 0.5, 0.12, 0.6), makeLane(11, N, 0.35, 1, 0.05, 0.48)];

    // Risk as in the thesis (joint risk): disliked dishes that get suggested, out of all dishes.
    // The cutoff is the largest score that keeps this within the target.
    const cutoffFor = (sets, alpha) => {
      const all = sets.flat().sort((a, b) => a.s - b.s);
      const n = all.length;
      let bad = 0, t = 0;
      for (const d of all) { if (d.disliked) bad++; if (bad / n <= alpha) t = d.s; else break; }
      return t;
    };
    const statsAt = (set, t) => {
      let rec = 0, bad = 0;
      for (const d of set) { if (d.s > t) break; rec++; if (d.disliked) bad++; }
      return { risk: bad / set.length, cov: rec / set.length };
    };

    const SAMPLE = 240;
    const samples = data.map((set) => {
      const step = set.length / SAMPLE; const out = [];
      for (let i = 0; i < SAMPLE; i++) out.push(set[Math.floor(i * step + step / 2)]);
      return out;
    });

    const NS = 'http://www.w3.org/2000/svg';
    const el = (name, attrs) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

    const lanes = [...fig.querySelectorAll('.lane')].map((laneEl, i) => ({
      el: laneEl,
      svg: laneEl.querySelector('.lane-svg'),
      read: laneEl.querySelector('.read'),
      verdict: laneEl.querySelector('.read-verdict'),
      risk: laneEl.querySelector('.read-risk'),
      cov: laneEl.querySelector('.read-cov'),
      bar: laneEl.querySelector('.meter-bar'),
      target: laneEl.querySelector('.meter-target'),
      sample: samples[i],
      dots: [], cutG: null, width: 0,
    }));

    const state = { alpha: 0.025, mode: 'global', cut: [1, 1], intro: !reduceMotion };

    // Wilkinson dot plot: equal-width bins, dots stacked upward.
    const layout = () => {
      const widths = lanes.map((L) => L.svg.getBoundingClientRect().width || 600);
      const W = Math.max(240, Math.min(...widths));
      const bins = Math.round(Math.max(40, Math.min(72, W / 9.5)));
      const d = W / bins;
      const stacks = lanes.map((L) => {
        const counts = new Array(bins).fill(0);
        return L.sample.map((p) => {
          const b = Math.min(bins - 1, Math.floor(p.s * bins));
          return { b, k: counts[b]++ };
        });
      });
      const maxStack = Math.max(...stacks.flat().map((q) => q.k)) + 1;
      const H = Math.ceil(maxStack * d + 22);
      lanes.forEach((L, i) => {
        L.width = W;
        L.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        L.svg.setAttribute('height', H);
        L.svg.replaceChildren();
        const shadeG = el('g', { class: 'cut-g' });
        shadeG.appendChild(el('rect', { class: 'cut-shade', x: 0, y: 0, width: W + 4, height: H }));
        L.svg.style.overflow = 'hidden';
        L.svg.appendChild(shadeG);
        const dotsG = el('g', {});
        L.dots = L.sample.map((p, n) => {
          const q = stacks[i][n];
          const c = el('circle', { class: 'd', cx: (q.b + 0.5) * d, cy: H - d / 2 - q.k * d, r: d * 0.38 });
          dotsG.appendChild(c);
          return c;
        });
        L.svg.appendChild(dotsG);
        const lineG = el('g', { class: 'cut-g' });
        lineG.appendChild(el('line', { class: 'cut-line', x1: 0, x2: 0, y1: 14, y2: H }));
        const label = el('text', { class: 'cut-label', x: 6, y: 11 });
        label.textContent = 'cutoff';
        lineG.appendChild(label);
        L.svg.appendChild(lineG);
        L.cutG = [shadeG, lineG];
        L.dotR = d * 0.36;
      });
      paint(true);
    };

    const per100 = (x) => (Math.round(x * 1000) / 10).toFixed(1);
    const METER_MAX = 0.10;

    const paint = (instant) => {
      lanes.forEach((L, i) => {
        const t = state.cut[i];
        const x = Math.min(L.width + 2, Math.max(0, t * L.width));
        L.cutG.forEach((g) => {
          if (instant) g.style.transition = 'none';
          g.style.transform = `translateX(${x}px)`;
          if (instant) { void g.getBoundingClientRect(); g.style.transition = ''; }
        });
        L.cutG[1].querySelector('text').setAttribute('x', x > L.width - 60 ? -46 : 6);
        L.sample.forEach((p, n) => {
          const c = L.dots[n];
          const cls = p.s <= t ? (p.disliked ? 'd err' : 'd ok') : 'd held';
          if (c.getAttribute('class') !== cls) c.setAttribute('class', cls);
        });
        const st = statsAt(data[i], t);
        const broken = st.risk > state.alpha + 0.0005;
        L.read.classList.toggle('broken', broken);
        L.verdict.textContent = broken ? 'Breaks the promise' : 'Keeps the promise';
        L.risk.textContent = per100(st.risk);
        L.cov.textContent = `${Math.round(st.cov * 100)}%`;
        L.bar.style.width = `${Math.min(100, (st.risk / METER_MAX) * 100)}%`;
        L.target.style.left = `calc(${(state.alpha / METER_MAX) * 100}% - 1px)`;
      });
    };

    const solve = () => {
      if (state.mode === 'global') {
        const t = cutoffFor(data, state.alpha); state.cut = [t, t];
      } else {
        state.cut = data.map((set) => cutoffFor([set], state.alpha));
      }
    };

    // Controls
    const slider = fig.querySelector('#alpha');
    const out = fig.querySelector('#alpha-out');
    const setSliderFill = () => {
      const p = ((slider.value - slider.min) / (slider.max - slider.min)) * 100;
      slider.style.setProperty('--p', `${p}%`);
    };
    slider.addEventListener('input', () => {
      state.alpha = Number(slider.value) / 100;
      out.textContent = Number(slider.value).toFixed(1);
      setSliderFill(); solve(); paint(false);
    });
    setSliderFill();

    const segBtns = [...fig.querySelectorAll('.seg button')];
    segBtns.forEach((b) => b.addEventListener('click', () => {
      state.mode = b.dataset.mode;
      segBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      solve(); paint(false);
    }));

    // First paint: every dish suggested, then the cutoffs slide in once.
    state.cut = [1, 1];
    layout();
    solve();
    if (state.intro) {
      lanes.forEach((L) => L.cutG.forEach((g) => g.classList.add('intro')));
      const go = () => {
        requestAnimationFrame(() => requestAnimationFrame(() => {
          paint(false);
          setTimeout(() => lanes.forEach((L) => L.cutG.forEach((g) => g.classList.remove('intro'))), 1500);
        }));
      };
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting)) { io.disconnect(); setTimeout(go, 250); }
        }, { threshold: 0.35 });
        io.observe(fig);
      } else go();
    } else {
      paint(true);
    }

    let lastW = 0;
    const ro = new ResizeObserver(() => {
      const w = Math.round(lanes[0].svg.getBoundingClientRect().width);
      if (Math.abs(w - lastW) < 2) return;
      lastW = w;
      layout();
    });
    ro.observe(lanes[0].svg);
  }

  /* ---------- Copy BibTeX ---------- */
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
      catch (e) { show('Copy failed. Your browser blocked the clipboard.'); }
    });
  });

  /* ---------- Year and new-tab labels ---------- */
  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
  document.querySelectorAll('a[target="_blank"]').forEach((a) => {
    if (!a.getAttribute('aria-label')) a.setAttribute('aria-label', `${a.textContent.trim()} (opens in a new tab)`);
  });
})();
