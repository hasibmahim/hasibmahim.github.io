/* Thesis companion figures. Every number below is copied from the thesis tables named beside it. */
(() => {
  'use strict';
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const fmt = (v, d = 2) => `${v.toFixed(d)}%`;

  /* Segmented buttons: one pressed per group, calls back with the chosen value */
  const segment = (fig, attr, onChange) => {
    const btns = $$(`button[data-${attr}]`, fig);
    btns.forEach((b) => b.addEventListener('click', () => {
      btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      onChange(b.dataset[attr]);
    }));
    return (btns.find((b) => b.getAttribute('aria-pressed') === 'true') || btns[0]).dataset[attr];
  };

  /* Horizontal bars with optional interval whiskers and a target line */
  const drawBars = (box, rows, { max, ticks, target, suffix = '%', digits = 2 }) => {
    let rowsEls = $$('.b-row', box);
    if (rowsEls.length !== rows.length) {
      box.replaceChildren();
      rows.forEach(() => {
        const r = h('div', 'b-row');
        const track = h('div', 'b-track');
        track.append(h('span', 'b-fill'), h('span', 'b-ci'), h('span', 'b-tgt'));
        r.append(h('span', 'b-label'), track, h('span', 'b-val'));
        box.appendChild(r);
      });
      const axis = h('div', 'b-axis');
      axis.append(h('span'), h('div', 'b-ticks'), h('span'));
      box.appendChild(axis);
      rowsEls = $$('.b-row', box);
    }
    rows.forEach((d, i) => {
      const r = rowsEls[i];
      r.classList.toggle('hi', !!d.hi);
      $('.b-label', r).textContent = d.label;
      const fill = $('.b-fill', r);
      fill.className = `b-fill ${d.tone || ''}`;
      fill.style.width = `${Math.min(100, (d.v / max) * 100)}%`;
      const ci = $('.b-ci', r);
      if (d.lo != null) {
        ci.style.display = '';
        ci.style.left = `${(d.lo / max) * 100}%`;
        ci.style.width = `${((Math.min(d.hi_, max) - d.lo) / max) * 100}%`;
      } else ci.style.display = 'none';
      const tgt = $('.b-tgt', r);
      if (target != null) { tgt.style.display = ''; tgt.style.left = `${(target / max) * 100}%`; } else tgt.style.display = 'none';
      $('.b-val', r).textContent = `${d.v.toFixed(digits)}${suffix}`;
    });
    const tk = $('.b-ticks', box);
    tk.replaceChildren(...ticks.map((t) => { const s = h('span', '', `${t}${suffix}`); s.style.left = `${(t / max) * 100}%`; return s; }));
  };

  /* ---------- Question 1: change in AUROC, forest plot (Table 6) ---------- */
  const auroc = $('#auroc');
  if (auroc) {
    const rows = [
      { label: 'All users, defect blend', d: 0.0292, lo: 0.0122, hi: 0.0476 },
      { label: 'Sparse users', d: 0.0384, lo: 0.0118, hi: 0.0640 },
      { label: 'Warm users', d: 0.0202, lo: -0.0197, hi: 0.0618 },
      { label: 'Review claims added', d: 0.0016, lo: -0.0002, hi: 0.0033 },
    ];
    const min = -0.03, max = 0.07;
    const x = (v) => `${((v - min) / (max - min)) * 100}%`;
    rows.forEach((r) => {
      const row = h('div', `ci-row${r.lo > 0 ? ' sig' : ''}`);
      const track = h('div', 'ci-track');
      const zero = h('span', 'ci-zero'); zero.style.left = x(0);
      const bar = h('span', 'ci-bar'); bar.style.left = x(r.lo); bar.style.width = `${((r.hi - r.lo) / (max - min)) * 100}%`;
      const dot = h('span', 'ci-dot'); dot.style.left = x(r.d);
      track.append(zero, bar, dot);
      row.append(h('span', 'ci-label', r.label), track, h('span', 'ci-val', `${r.d >= 0 ? '+' : '−'}${Math.abs(r.d).toFixed(4)}`));
      auroc.appendChild(row);
    });
    const axis = h('div', 'ci-axis');
    const ticks = h('div', 'b-ticks');
    [-0.02, 0, 0.02, 0.04, 0.06].forEach((t) => {
      const s = h('span', '', t === 0 ? 'no change' : `${t > 0 ? '+' : '−'}${Math.abs(t).toFixed(2)}`);
      s.style.left = x(t); ticks.appendChild(s);
    });
    axis.append(h('span'), ticks, h('span'));
    auroc.appendChild(axis);
  }

  /* ---------- Question 3: who carries the risk (Table 11, 1,000 splits, B0, 2.5%) ---------- */
  const T11 = {
    global: [
      { g: 'Warm', cov: 44.74, j: 1.43, lo: 0.96, hi: 1.90, over: 0.0, sel: 3.19 },
      { g: 'Stale', cov: 41.82, j: 1.58, lo: 0.87, hi: 2.30, over: 0.7, sel: 3.78 },
      { g: 'Sparse', cov: 47.72, j: 3.22, lo: 2.31, hi: 4.31, over: 93.6, sel: 6.71 },
      { g: 'All', cov: 46.16, j: 2.49, lo: 1.91, hi: 3.18, over: 46.2, sel: 5.36 },
    ],
    group: [
      { g: 'Warm', cov: 65.64, j: 2.45, lo: 1.32, hi: 3.73, over: 46.5, sel: 3.68 },
      { g: 'Stale', cov: 48.63, j: 2.32, lo: 0.69, hi: 4.44, over: 39.4, sel: 4.60 },
      { g: 'Sparse', cov: 36.81, j: 2.49, lo: 1.68, hi: 3.45, over: 45.4, sel: 6.70 },
      { g: 'All', cov: 47.06, j: 2.46, lo: 1.84, hi: 3.15, over: 45.1, sel: 5.20 },
    ],
  };
  const figRisk = $('#fig-risk');
  if (figRisk) {
    const tb = $('[data-risk-table]', figRisk);
    [['global', 'One shared cutoff'], ['group', 'One per group']].forEach(([k, name]) => {
      T11[k].forEach((d, i) => {
        const tr = document.createElement('tr');
        if (d.g === 'Sparse') tr.className = 'hi';
        const cells = [i === 0 ? name : '', d.g, `${d.cov.toFixed(2)}%`, `${d.j.toFixed(2)}% [${d.lo.toFixed(2)}, ${d.hi.toFixed(2)}]`, `${d.over.toFixed(1)}%`, `${d.sel.toFixed(2)}%`];
        cells.forEach((c, ci) => { const el = h(ci === 0 ? 'th' : 'td', '', c); if (ci === 0) el.scope = 'row'; tr.appendChild(el); });
        tb.appendChild(tr);
      });
    });
    const state = { rule: 'global', measure: 'joint' };
    const box = $('[data-bars]', figRisk);
    const out = $('[data-readout]', figRisk);
    const render = () => {
      const data = T11[state.rule];
      const sp = data.find((d) => d.g === 'Sparse');
      const wa = data.find((d) => d.g === 'Warm');
      if (state.measure === 'joint') {
        drawBars(box, data.map((d) => ({ label: d.g, v: d.j, lo: d.lo, hi_: d.hi, hi: d.g === 'Sparse', tone: d.j > 2.5 ? 'err' : 'ok' })), { max: 5, ticks: [0, 1, 2, 3, 4, 5], target: 2.5 });
        out.textContent = state.rule === 'global'
          ? `All users together average ${fmt(data[3].j)}, just under the 2.5% target. Sparse users average ${fmt(sp.j)} and are above the target in ${sp.over}% of splits, while Warm users sit at ${fmt(wa.j)}.`
          : `Every group now averages under 2.5%. Sparse users are at ${fmt(sp.j)}, and above it in ${sp.over}% of splits, which is what you expect when the average sits right at the target.`;
      } else if (state.measure === 'cov') {
        drawBars(box, data.map((d) => ({ label: d.g, v: d.cov, hi: d.g === 'Sparse', tone: d.g === 'Sparse' ? 'ok' : '' })), { max: 100, ticks: [0, 25, 50, 75, 100], digits: 1 });
        out.textContent = state.rule === 'global'
          ? `With one cutoff, Sparse users get the most suggestions, ${sp.cov.toFixed(1)}%. That is where the extra wrong ones come from.`
          : `Per-group cutoffs move suggestions from Sparse users (${sp.cov.toFixed(1)}%, down from 47.7%) to Warm users (${wa.cov.toFixed(1)}%, up from 44.7%).`;
      } else {
        drawBars(box, data.map((d) => ({ label: d.g, v: d.sel, hi: d.g === 'Sparse', tone: d.g === 'Sparse' ? 'ok' : '' })), { max: 8, ticks: [0, 2, 4, 6, 8] });
        out.textContent = `Of the suggestions actually made, ${fmt(sp.sel)} are disliked for Sparse users and ${fmt(wa.sel)} for Warm users. The promise caps joint risk, not this share.`;
      }
    };
    state.rule = segment(figRisk, 'rule', (v) => { state.rule = v; render(); });
    state.measure = segment(figRisk, 'measure', (v) => { state.measure = v; render(); });
    render();
  }

  /* ---------- Question 4: eight methods (Table 13, B3ratings, post-2013) ---------- */
  const methods = ['Static global', 'Static per group', 'Yearly refit, hindsight', 'Global ACI', 'Group ACI', 'Group DtACI', 'Group PID', 'Hindsight oracle'];
  // [Sparse risk, lo, hi, Sparse coverage, Warm risk, Warm coverage]
  const T13 = {
    2.5: [[5.54, 4.46, 6.63, 69.1, 0.48, 44.9], [2.88, 2.20, 3.60, 37.7, 1.45, 56.5], [2.66, 2.02, 3.37, 36.5, 1.45, 57.0], [2.77, 2.15, 3.37, 38.2, 1.45, 39.6], [2.56, 1.96, 3.16, 35.6, 1.45, 56.0], [2.56, 1.98, 3.13, 32.3, 1.45, 51.2], [2.56, 2.02, 3.11, 32.1, 1.45, 58.5], [2.45, 1.81, 3.13, 34.5, 2.42, 69.1]],
    5: [[7.88, 6.65, 9.18, 85.0, 2.90, 76.3], [7.51, 6.28, 8.79, 81.6, 3.38, 80.7], [6.34, 5.25, 7.43, 75.8, 3.38, 81.6], [5.27, 4.40, 6.17, 62.0, 2.90, 68.1], [5.06, 4.24, 5.89, 60.7, 3.38, 86.5], [5.06, 4.26, 5.89, 58.1, 3.38, 82.6], [5.06, 4.29, 5.83, 58.6, 3.38, 87.0], [4.95, 3.99, 5.93, 62.5, 4.83, 94.2]],
    7.5: [[10.82, 9.52, 12.19, 95.4, 5.31, 99.5], [10.66, 9.35, 12.09, 94.9, 5.31, 100.0], [9.54, 8.29, 10.88, 91.9, 5.31, 100.0], [7.99, 6.86, 9.08, 80.5, 4.35, 88.4], [7.57, 6.55, 8.60, 77.7, 4.83, 94.2], [7.57, 6.63, 8.45, 74.0, 4.83, 95.7], [7.57, 6.58, 8.52, 76.2, 4.83, 95.7], [7.46, 6.22, 8.72, 81.3, 5.31, 100.0]],
  };
  const figDrift = $('#fig-drift');
  if (figDrift) {
    const box = $('[data-bars]', figDrift);
    const out = $('[data-readout]', figDrift);
    const tb = $('[data-drift-table]', figDrift);
    const state = { alpha: '5', measure: 'sp' };
    const fillTable = () => {
      tb.replaceChildren();
      T13[state.alpha].forEach((r, i) => {
        const tr = document.createElement('tr');
        if (methods[i] === 'Group ACI') tr.className = 'hi';
        const th = h('th', '', methods[i]); th.scope = 'row'; tr.appendChild(th);
        [`${r[0].toFixed(2)}% [${r[1].toFixed(2)}, ${r[2].toFixed(2)}]`, `${r[3].toFixed(1)}%`, `${r[4].toFixed(2)}%`, `${r[5].toFixed(1)}%`].forEach((c) => tr.appendChild(h('td', '', c)));
        tb.appendChild(tr);
      });
    };
    const render = () => {
      const a = Number(state.alpha);
      const rows = T13[state.alpha];
      const gi = methods.indexOf('Group ACI');
      const gl = methods.indexOf('Global ACI');
      if (state.measure === 'sp') {
        const max = a === 7.5 ? 14 : a === 5 ? 10 : 8;
        const ticks = a === 7.5 ? [0, 3.5, 7, 10.5, 14] : a === 5 ? [0, 2.5, 5, 7.5, 10] : [0, 2, 4, 6, 8];
        drawBars(box, rows.map((r, i) => ({ label: methods[i], v: r[0], lo: r[1], hi_: r[2], hi: i === gi, tone: r[1] > a ? 'err' : 'ok' })), { max, ticks, target: a });
        const broke = rows.filter((r) => r[1] > a).length;
        out.textContent = `At a ${a}% target, ${broke} of 8 methods have their whole interval above it. Group ACI holds Sparse users at ${fmt(rows[gi][0])}.`;
      } else {
        const col = state.measure === 'spc' ? 3 : 5;
        drawBars(box, rows.map((r, i) => ({ label: methods[i], v: r[col], hi: i === gi, tone: i === gi ? 'ok' : (r[1] > a ? 'err' : '') })), { max: 100, ticks: [0, 25, 50, 75, 100], digits: 1 });
        out.textContent = state.measure === 'wc'
          ? `Warm users keep ${rows[gi][5].toFixed(1)}% coverage with Group ACI, against ${rows[gl][5].toFixed(1)}% with one shared online cutoff. Red bars come from methods that break the promise.`
          : `Sparse coverage is ${rows[gi][3].toFixed(1)}% with Group ACI and ${rows[gl][3].toFixed(1)}% with Global ACI. High coverage on a red bar is bought by breaking the promise.`;
      }
      fillTable();
    };
    state.alpha = segment(figDrift, 'alpha', (v) => { state.alpha = v; render(); });
    state.measure = segment(figDrift, 'measure', (v) => { state.measure = v; render(); });
    render();
  }

  /* ---------- Question 4: Sparse risk by year (Table 14, 5% target) ---------- */
  const years = ['2013', '2014', '2015', '2016', '2017+'];
  const T14 = [
    { m: 'Static global', v: [5.64, 6.47, 7.49, 9.09, 9.40], c: 'var(--err)', show: true },
    { m: 'Static per group', v: [5.39, 6.12, 7.49, 8.61, 8.87], c: 'var(--held)', show: false },
    { m: 'Yearly refit, hindsight', v: [5.39, 5.76, 7.05, 8.61, 6.23], c: 'var(--muted)', show: true },
    { m: 'Global ACI', v: [5.39, 5.76, 5.29, 4.78, 5.17], c: 'var(--held)', show: false },
    { m: 'Group ACI', v: [5.15, 4.68, 5.29, 5.26, 5.03], c: 'var(--ok)', show: true },
    { m: 'Group DtACI', v: [5.15, 5.04, 5.29, 5.26, 4.90], c: 'var(--held)', show: false },
    { m: 'Group PID', v: [4.90, 5.40, 4.85, 5.26, 5.03], c: 'var(--held)', show: false },
    { m: 'Hindsight oracle', v: [3.68, 3.24, 6.17, 7.18, 5.30], c: 'var(--held)', show: false },
  ];
  const figYears = $('#fig-years');
  if (figYears) {
    const tb = $('[data-years-table]', figYears);
    T14.forEach((r) => {
      const tr = document.createElement('tr');
      if (r.m === 'Group ACI') tr.className = 'hi';
      const th = h('th', '', r.m); th.scope = 'row'; tr.appendChild(th);
      r.v.forEach((v) => tr.appendChild(h('td', '', `${v.toFixed(2)}%`)));
      tb.appendChild(tr);
    });
    const host = $('[data-lines]', figYears);
    const NS = 'http://www.w3.org/2000/svg';
    const draw = () => {
      const W = host.clientWidth, H = host.clientHeight;
      if (!W) return;
      const narrow = W < 520;
      const padL = 34, padR = narrow ? 12 : 150, padT = 14, padB = 30;
      const y0 = 3, y1 = 10;
      const X = (i) => padL + (i / (years.length - 1)) * (W - padL - padR);
      const Y = (v) => padT + (1 - (v - y0) / (y1 - y0)) * (H - padT - padB);
      let svg = `<svg xmlns="${NS}" viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
      [4, 6, 8, 10].forEach((t) => { svg += `<line class="ln-grid" x1="${padL}" x2="${W - padR}" y1="${Y(t)}" y2="${Y(t)}"/><text class="ln-txt" x="${padL - 8}" y="${Y(t) + 4}" text-anchor="end">${t}%</text>`; });
      svg += `<line class="ln-tgt" x1="${padL}" x2="${W - padR}" y1="${Y(5)}" y2="${Y(5)}"/>`;
      years.forEach((yr, i) => { svg += `<text class="ln-txt" x="${X(i)}" y="${H - 8}" text-anchor="middle">${yr}</text>`; });
      const shown = T14.filter((r) => r.show);
      shown.forEach((r) => {
        const d = r.v.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('');
        svg += `<path class="ln" d="${d}" style="stroke:${r.c}"/>`;
        r.v.forEach((v, i) => { svg += `<circle class="ln-pt" cx="${X(i)}" cy="${Y(v)}" r="4" style="fill:${r.c}"/>`; });
      });
      if (!narrow) {
        // Labels at line ends, nudged apart so they never overlap
        const ends = shown.map((r) => ({ r, y: Y(r.v[r.v.length - 1]) }));
        ends.push({ r: { m: '5% target', c: 'var(--ink)' }, y: Y(5), tgt: true });
        ends.sort((a, b) => a.y - b.y);
        for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 18) ends[i].y = ends[i - 1].y + 18;
        ends.forEach(({ r, y, tgt }) => { svg += `<text class="${tgt ? 'ln-txt' : 'ln-lab'}" x="${W - padR + 12}" y="${y + 4}" style="fill:${r.c}">${r.m}</text>`; });
      }
      svg += '</svg>';
      host.innerHTML = svg;
      if (narrow) {
        svg = svg.replace('</svg>', `<text class="ln-txt" x="${padL + 4}" y="${Y(5) - 8}">5% target</text></svg>`);
        host.innerHTML = svg;
        let key = figYears.querySelector('.t-legend');
        if (!key) {
          key = h('ul', 'legend t-legend');
          shown.forEach((r) => { const li = h('li'); const sw = h('span', 'sw'); sw.style.background = r.c; li.append(sw, document.createTextNode(r.m)); key.appendChild(li); });
          host.after(key);
        }
      } else figYears.querySelector('.t-legend')?.remove();
    };
    const roYears = new ResizeObserver(draw);
    roYears.observe(host);
    draw();
  }
})();
