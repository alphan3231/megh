/*
 * Megh UI kit — Futuristic edition: charts. v0.3. Optional, zero dependencies.
 *
 * Renders into the kit's .m-chart markup with SVG. Colours come from CSS
 * variables (--series-N, --seq-N), so a theme switch needs no re-render.
 * Every chart gets a hover/focus tooltip and a table view; two or more
 * series get a legend.
 *
 *   meghChart(el, config) → { update(config), destroy() }
 *
 *   config = {
 *     type:   'line' | 'area' | 'column' | 'stacked' | 'bar' | 'segments' | 'heatmap' | 'sparkline',
 *     labels: ['Mon', 'Tue', ...],            // x categories (or rows for 'bar' / 'segments')
 *     series: [{ name: 'web-1', values: [..], slot: 1 }],
 *                                             // slot: 1–8 fixed colour (default: order), 'other',
 *                                             // or 'success' | 'warning' | 'danger' for status meaning
 *     format: 'number' | 'compact' | 'percent' | 'ms' | (v) => string,
 *     height: 220,                            // plot height in px, axis band included
 *     labels_end: true,                       // line/area: name the series at the line end (≤ 4 series)
 *     table: true,                            // the table view (keep it on)
 *     glass: true,                            // column / bar: frosted fill, lit top edge (false: solid)
 *     // heatmap: { rows: ['Mon',..], columns: ['00',..], values: [[..], ..] }
 *   }
 *
 * Declarative, for server-rendered views (Megh views): put the config as JSON
 * in a child <script type="application/json"> of an element with data-chart.
 * Those render on load and whenever they're added to the page (Inertia), so
 * no init call is needed:
 *
 *   <figure class="m-chart" data-chart>
 *     <figcaption class="m-chart-head"><h3 class="m-chart-title">Requests</h3></figcaption>
 *     <script type="application/json">{"type":"line","labels":[..],"series":[..]}</script>
 *   </figure>
 */
(() => {
  if (window.meghChart) return;
  const SVG = 'http://www.w3.org/2000/svg';
  const DARK_TEXT_SLOTS = new Set(['warning']); // warning takes near-black text; amber (slot 3) is set per theme in CSS

  // ---------- helpers ----------
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, String(v));
    if (parent) parent.appendChild(n);
    return n;
  };
  const h = (tag, cls, text, parent) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = String(text);
    if (parent) parent.appendChild(n);
    return n;
  };
  const slotOf = (s, i) => String(s.slot ?? i + 1);
  let uid = 0;
  // A vertical gradient that takes its colour from the series' --c (set by the s-N class).
  const gradient = (svg, sCls, top, bottom) => {
    let defs = svg.querySelector('defs') || el('defs', {}, null);
    if (!defs.parentNode) svg.prepend(defs);
    const id = 'mg' + ++uid;
    const g = el('linearGradient', { id, class: sCls, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el('stop', { offset: 0, class: top }, g);
    el('stop', { offset: 1, class: bottom }, g);
    return `url(#${id})`;
  };
  const cls = (s, i) => 'm-s-' + slotOf(s, i);

  const formatter = (f) => {
    if (typeof f === 'function') return f;
    const nf = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
    const cf = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 });
    if (f === 'compact') return (v) => cf.format(v);
    if (f === 'percent') return (v) => nf.format(v) + '%';
    if (f === 'ms') return (v) => (v >= 1000 ? nf.format(v / 1000) + ' s' : nf.format(v) + ' ms');
    return (v) => nf.format(v);
  };
  // Axis ticks: clean numbers, full under 10,000, compact above.
  const tickFormat = (max, fmt) => (max >= 10000 ? formatter('compact') : fmt);

  const niceMax = (max, count = 4) => {
    if (max <= 0) return { max: 1, step: 0.25 };
    const raw = max / count;
    const mag = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
    return { max: Math.ceil(max / step) * step, step };
  };
  const textWidth = (s, px = 10.5) => String(s).length * px * 0.62;

  // Column/bar end shape: 4px rounded data end, square at the baseline.
  const columnPath = (x, y, w, hgt, r = 4) => {
    if (hgt <= 0) return '';
    r = Math.min(r, w / 2, hgt);
    return `M${x},${y + hgt}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + hgt}Z`;
  };
  // Glass: the lit top edge of a column (stroked, no fill).
  const capPath = (x, y, w, hgt, r = 4) => {
    if (hgt <= 0) return '';
    r = Math.min(r, w / 2, hgt);
    return `M${x + 0.5},${y + r}Q${x + 0.5},${y + 0.5} ${x + r},${y + 0.5}H${x + w - r}Q${x + w - 0.5},${y + 0.5} ${x + w - 0.5},${y + r}`;
  };
  // Glass: one white sheen per chart, lit from the left.
  const sheen = (svg) => {
    if (svg._sheen) return svg._sheen;
    let defs = svg.querySelector('defs') || el('defs', {}, null);
    if (!defs.parentNode) svg.prepend(defs);
    const id = 'ms' + ++uid;
    const g = el('linearGradient', { id, x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    el('stop', { offset: 0, class: 'm-chart-sheen-on' }, g);
    el('stop', { offset: 0.42, class: 'm-chart-sheen-off' }, g);
    el('stop', { offset: 0.8, class: 'm-chart-sheen-off' }, g);
    el('stop', { offset: 1, class: 'm-chart-sheen-edge' }, g);
    return (svg._sheen = `url(#${id})`);
  };

  // ---------- tooltip ----------
  function tooltip(plot) {
    const tip = h('div', 'm-chart-tooltip', null, plot);
    tip.setAttribute('role', 'status');
    return {
      show(title, rows, x, y, total) {
        tip.replaceChildren();
        if (title != null) h('div', 'm-chart-tooltip-title', title, tip);
        for (const r of rows) {
          const row = h('div', 'm-chart-tooltip-row ' + r.cls, null, tip);
          h('span', 'm-chart-key' + (r.line ? ' is-line' : ''), null, row);
          h('b', null, r.value, row);
          h('span', null, r.name, row);
        }
        if (total) {
          const row = h('div', 'm-chart-tooltip-row m-chart-tooltip-total', null, tip);
          h('b', null, total.value, row);
          h('span', null, total.name, row);
        }
        tip.classList.add('is-visible');
        const pw = plot.clientWidth;
        const tw = tip.offsetWidth;
        let left = x + 14;
        if (left + tw > pw) left = x - tw - 14;
        tip.style.left = Math.max(0, left) + 'px';
        tip.style.top = Math.max(0, y - tip.offsetHeight / 2) + 'px';
      },
      hide() { tip.classList.remove('is-visible'); },
    };
  }

  // ---------- legend & table ----------
  function legend(fig, series, lineKeys) {
    if (series.length < 2) return;
    const ul = h('ul', 'm-chart-legend', null);
    for (const [i, s] of series.entries()) {
      const li = h('li', cls(s, i), null, ul);
      h('span', 'm-chart-key' + (lineKeys ? ' is-line' : ''), null, li);
      h('span', null, s.name, li);
    }
    fig.appendChild(ul);
  }

  function tableView(fig, head, rows) {
    const d = h('details', 'm-chart-table', null, fig);
    h('summary', null, 'Table view', d);
    const wrap = h('div', 'm-table-wrap', null, d);
    const t = h('table', 'm-table m-table-compact', null, wrap);
    const tr = h('tr', null, null, h('thead', null, null, t));
    head.forEach((c, i) => h('th', i ? 'm-num' : null, c, tr));
    const tb = h('tbody', null, null, t);
    for (const r of rows) {
      const row = h('tr', null, null, tb);
      r.forEach((c, i) => h('td', i ? 'm-num' : null, c, row));
    }
  }

  // ---------- axes ----------
  function frame(svg, { W, H, m, yMax, step, fmtTick, labels, xAt, everyNth }) {
    const g = el('g', {}, svg);
    for (let v = 0; v <= yMax + 1e-9; v += step) {
      const y = m.t + (H - m.t - m.b) * (1 - v / yMax);
      el('line', { class: v === 0 ? 'm-chart-axis' : 'm-chart-grid', x1: m.l, x2: W - m.r, y1: Math.round(y) + 0.5, y2: Math.round(y) + 0.5 }, g);
      el('text', { class: 'm-chart-tick', x: m.l - 8, y: y + 3.5, 'text-anchor': 'end' }, g).textContent = fmtTick(v);
    }
    labels.forEach((lab, i) => {
      if (i % everyNth) return;
      el('text', { class: 'm-chart-tick', x: xAt(i), y: H - m.b + 16, 'text-anchor': 'middle' }, g).textContent = lab;
    });
  }
  const yScale = (H, m, yMax) => (v) => m.t + (H - m.t - m.b) * (1 - v / yMax);

  // ---------- line / area ----------
  function lineChart(fig, plot, cfg, fmt, area) {
    const { labels, series } = cfg;
    const W = plot.clientWidth || 600, H = cfg.height || 220;
    const all = series.flatMap((s) => s.values);
    const { max: yMax, step } = niceMax(Math.max(...all, 0));
    const fmtTick = tickFormat(yMax, fmt);
    const endLabels = cfg.labels_end !== false && series.length <= 4;
    const endW = endLabels ? Math.max(...series.map((s) => textWidth(s.name, 11))) + 14 : 12;
    const m = { t: 10, r: endW, b: 26, l: Math.max(...[0, yMax].map((v) => textWidth(fmtTick(v)))) + 14 };
    const n = labels.length;
    const xAt = (i) => m.l + (n === 1 ? 0 : (i * (W - m.l - m.r)) / (n - 1));
    const y = yScale(H, m, yMax);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': fig.querySelector('.m-chart-title')?.textContent || 'Line chart' }, null);
    plot.prepend(svg);
    frame(svg, { W, H, m, yMax, step, fmtTick, labels, xAt, everyNth: Math.ceil(n / Math.max(2, Math.floor((W - m.l - m.r) / 56))) });

    series.forEach((s, i) => {
      const pts = s.values.map((v, j) => [xAt(j), y(v)]);
      const d = pts.map((p, j) => (j ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
      const g = el('g', { class: cls(s, i) }, svg);
      if (area) el('path', { class: 'm-chart-area', d: `${d}L${xAt(n - 1)},${y(0)}L${xAt(0)},${y(0)}Z`, style: `fill:${gradient(svg, cls(s, i), 'm-chart-grad-top', 'm-chart-grad-bottom')}` }, g);
      el('path', { class: 'm-chart-line', d }, g);
      const last = pts[pts.length - 1];
      el('circle', { class: 'm-chart-dot', cx: last[0], cy: last[1], r: 4 }, g);
    });

    // Direct end labels, unless they would collide (then the legend carries identity).
    if (endLabels) {
      const ends = series.map((s, i) => ({ s, i, y: y(s.values[s.values.length - 1]) })).sort((a, b) => a.y - b.y);
      const collide = ends.some((e, k) => k && e.y - ends[k - 1].y < 13);
      if (!collide) for (const e of ends) el('text', { class: 'm-chart-label is-muted', x: W - m.r + 8, y: e.y + 4 }, svg).textContent = e.s.name;
    }

    // Crosshair: snaps to the nearest x; one tooltip lists every series.
    const cross = el('line', { class: 'm-chart-crosshair', y1: m.t, y2: H - m.b, visibility: 'hidden' }, svg);
    const hover = el('g', {}, svg);
    const tip = tooltip(plot);
    const hit = el('rect', { class: 'm-chart-hit', x: m.l - 10, y: 0, width: W - m.l - m.r + 20, height: H, tabindex: 0, 'aria-label': 'Chart values, use arrow keys' }, svg);
    let idx = -1;
    const show = (i) => {
      idx = Math.max(0, Math.min(n - 1, i));
      const x = xAt(idx);
      cross.setAttribute('x1', x); cross.setAttribute('x2', x); cross.setAttribute('visibility', 'visible');
      hover.replaceChildren();
      const rows = series.map((s, k) => {
        el('circle', { class: 'm-chart-dot ' + cls(s, k), cx: x, cy: y(s.values[idx]), r: 4 }, hover);
        return { cls: cls(s, k), line: true, value: fmt(s.values[idx]), name: s.name, v: s.values[idx] };
      }).sort((a, b) => b.v - a.v);
      tip.show(labels[idx], rows, (x / W) * plot.clientWidth, (y(Math.max(...series.map((s) => s.values[idx]))) / H) * H + 20);
    };
    const hide = () => { cross.setAttribute('visibility', 'hidden'); hover.replaceChildren(); tip.hide(); };
    hit.addEventListener('pointermove', (e) => {
      const r = svg.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * W;
      show(Math.round(((px - m.l) / (W - m.l - m.r)) * (n - 1)));
    });
    hit.addEventListener('pointerleave', hide);
    hit.addEventListener('blur', hide);
    hit.addEventListener('focus', () => show(idx < 0 ? n - 1 : idx));
    hit.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(idx + (e.key === 'ArrowLeft' ? -1 : 1)); }
    });

    legend(fig, series, true);
    if (cfg.table !== false) tableView(fig, ['', ...series.map((s) => s.name)], labels.map((l, j) => [l, ...series.map((s) => fmt(s.values[j]))]));
  }

  // ---------- column / stacked column ----------
  function columnChart(fig, plot, cfg, fmt, stacked) {
    const { labels, series } = cfg;
    const W = plot.clientWidth || 600, H = cfg.height || 220;
    const n = labels.length;
    const totals = labels.map((_, j) => series.reduce((a, s) => a + (s.values[j] || 0), 0));
    const peak = stacked ? Math.max(...totals) : Math.max(...series.flatMap((s) => s.values));
    const { max: yMax, step } = niceMax(peak);
    const fmtTick = tickFormat(yMax, fmt);
    const m = { t: 18, r: 8, b: 26, l: Math.max(...[0, yMax].map((v) => textWidth(fmtTick(v)))) + 14 };
    const band = (W - m.l - m.r) / n;
    const xAt = (i) => m.l + band * (i + 0.5);
    const y = yScale(H, m, yMax);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': fig.querySelector('.m-chart-title')?.textContent || 'Column chart' }, null);
    plot.prepend(svg);
    frame(svg, { W, H, m, yMax, step, fmtTick, labels, xAt, everyNth: Math.ceil(n / Math.max(2, Math.floor((W - m.l - m.r) / 44))) });

    const tip = tooltip(plot);
    const glass = cfg.glass !== false;
    const fills = series.map((s, i) => (glass ? gradient(svg, cls(s, i), 'm-chart-glass-top', stacked ? 'm-chart-glass-stack' : 'm-chart-glass-bottom') : gradient(svg, cls(s, i), 'm-chart-bar-top', 'm-chart-bar-bottom')));
    const groups = stacked ? 1 : series.length;
    const barW = glass
      ? Math.min(groups > 1 ? 30 : 46, (band * 0.8 - (groups - 1) * 3) / groups)
      : Math.min(24, (band * 0.72 - (groups - 1) * 2) / groups);
    const gap = glass ? 3 : 2;
    // Glass extras ride along with the mark so hover lights them together.
    const dress = (mine, g, c, x, yTop, w, hgt, top) => {
      if (!glass || hgt <= 0) return;
      mine.push(el('path', { class: 'm-chart-sheen ' + c, d: top ? columnPath(x, yTop, w, hgt) : `M${x},${yTop}h${w}v${hgt}h${-w}Z`, style: `fill:${sheen(svg)}` }, g));
      if (top) mine.push(el('path', { class: 'm-chart-cap ' + c, d: capPath(x, yTop, w, hgt) }, g));
    };
    const marks = [];
    // Selective direct label on the peak: the tallest stack, or the tallest single column.
    const colMax = labels.map((_, j) => Math.max(...series.map((s) => s.values[j] || 0)));
    const maxJ = stacked ? totals.indexOf(Math.max(...totals)) : colMax.indexOf(Math.max(...colMax));

    labels.forEach((lab, j) => {
      const g = el('g', {}, svg);
      const bandRect = el('rect', { class: 'm-chart-band', x: m.l + band * j, y: m.t, width: band, height: H - m.t - m.b, tabindex: 0, 'aria-label': `${lab}: ${series.map((s) => s.name + ' ' + fmt(s.values[j])).join(', ')}` }, g);
      const mine = [];
      if (stacked) {
        let acc = 0;
        const x = xAt(j) - barW / 2;
        const top = series.reduce((k, s, i) => (s.values[j] > 0 ? i : k), -1);
        series.forEach((s, i) => {
          const v = s.values[j] || 0;
          if (v <= 0) return;
          const y0 = y(acc), y1 = y(acc + v);
          // 2px surface gap between segments; only the top one gets the rounded end.
          const hgt = Math.max(0, y0 - y1 - (acc > 0 ? 2 : 0));
          const d = i === top ? columnPath(x, y1, barW, hgt) : `M${x},${y1}h${barW}v${hgt}h${-barW}Z`;
          mine.push(el('path', { class: 'm-chart-mark ' + cls(s, i), d, style: `fill:${fills[i]}` }, g));
          dress(mine, g, cls(s, i), x, y1, barW, hgt, i === top);
          acc += v;
        });
      } else {
        const x0 = xAt(j) - (groups * barW + (groups - 1) * gap) / 2;
        series.forEach((s, i) => {
          const v = s.values[j] || 0;
          const bx = x0 + i * (barW + gap);
          mine.push(el('path', { class: 'm-chart-mark ' + cls(s, i), d: columnPath(bx, y(v), barW, y(0) - y(v)), style: `fill:${fills[i]}` }, g));
          dress(mine, g, cls(s, i), bx, y(v), barW, y(0) - y(v), true);
        });
      }
      marks.push(mine);
      // Selective direct label: the peak only.
      if (j === maxJ) {
        const v = stacked ? totals[j] : colMax[j];
        let x = xAt(j);
        if (!stacked && series.length > 1) {
          const i = series.findIndex((s) => (s.values[j] || 0) === v);
          x = xAt(j) - (groups * barW + (groups - 1) * gap) / 2 + i * (barW + gap) + barW / 2;
        }
        el('text', { class: 'm-chart-label', x, y: y(v) - 6, 'text-anchor': 'middle' }, g).textContent = fmt(v);
      }
      const on = () => {
        plot.classList.add('is-hovering');
        bandRect.classList.add('is-active');
        mine.forEach((mk) => mk.classList.add('is-active'));
        const rows = series.map((s, i) => ({ cls: cls(s, i), value: fmt(s.values[j] || 0), name: s.name }));
        if (stacked) rows.reverse();
        tip.show(lab, rows, (xAt(j) / W) * plot.clientWidth, (y(totals[j]) / H) * H + 30, stacked && series.length > 1 ? { value: fmt(totals[j]), name: 'Total' } : null);
      };
      const off = () => {
        plot.classList.remove('is-hovering');
        bandRect.classList.remove('is-active');
        mine.forEach((mk) => mk.classList.remove('is-active'));
        tip.hide();
      };
      bandRect.addEventListener('pointerenter', on);
      bandRect.addEventListener('focus', on);
      bandRect.addEventListener('pointerleave', off);
      bandRect.addEventListener('blur', off);
    });
    // Bands sit under the marks visually but must catch the pointer: move them on top.
    svg.querySelectorAll('.m-chart-band').forEach((b) => svg.appendChild(b));

    legend(fig, series, false);
    const head = ['', ...series.map((s) => s.name)];
    if (stacked && series.length > 1) head.push('Total');
    if (cfg.table !== false) tableView(fig, head, labels.map((l, j) => {
      const r = [l, ...series.map((s) => fmt(s.values[j] || 0))];
      if (stacked && series.length > 1) r.push(fmt(totals[j]));
      return r;
    }));
  }

  // ---------- ranked horizontal bars (HTML) ----------
  function barChart(fig, plot, cfg, fmt) {
    const s = cfg.series[0];
    const rows = cfg.labels.map((l, i) => ({ l, v: s.values[i] }));
    if (cfg.sort !== false) rows.sort((a, b) => b.v - a.v);
    const max = Math.max(...rows.map((r) => r.v), 0) || 1;
    const wrap = h('div', 'm-hbars' + (cfg.glass !== false ? ' is-glass' : ''), null, plot);
    const tip = tooltip(plot);
    for (const r of rows) {
      const row = h('div', 'm-hbar ' + cls(s, 0), null, wrap);
      h('span', 'm-hbar-label', r.l, row).title = r.l;
      const track = h('span', 'm-hbar-track', null, row);
      const fill = h('span', 'm-hbar-fill', null, track);
      fill.style.width = (r.v / max) * 100 + '%';
      track.tabIndex = 0;
      track.setAttribute('aria-label', `${r.l}: ${fmt(r.v)}`);
      h('span', 'm-hbar-value', fmt(r.v), row);
      const on = () => { const pr = plot.getBoundingClientRect(), tr = track.getBoundingClientRect(); tip.show(null, [{ cls: cls(s, 0), value: fmt(r.v), name: r.l }], tr.left - pr.left + tr.width * Math.min(1, r.v / max), tr.top - pr.top + 6); };
      track.addEventListener('pointerenter', on); track.addEventListener('focus', on);
      track.addEventListener('pointerleave', tip.hide); track.addEventListener('blur', tip.hide);
    }
    if (cfg.table !== false) tableView(fig, ['', s.name], rows.map((r) => [r.l, fmt(r.v)]));
  }

  // ---------- tall segmented bar (HTML) ----------
  function segmentsChart(fig, plot, cfg, fmt) {
    const s = cfg.series[0];
    const total = s.values.reduce((a, v) => a + v, 0) || 1;
    const bar = h('div', 'm-segments' + (cfg.thin ? ' m-segments-thin' : ''), null, plot);
    bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', cfg.labels.map((l, i) => `${l} ${Math.round((s.values[i] / total) * 100)}%`).join(', '));
    const tip = tooltip(plot);
    const parts = cfg.labels.map((l, i) => ({ l, v: s.values[i], slot: cfg.slots?.[i] ?? i + 1 })).filter((p) => p.v > 0);
    const blocks = parts.map((p) => {
      const share = Math.round((p.v / total) * 100);
      const b = h('div', 'm-segment m-s-' + p.slot + (DARK_TEXT_SLOTS.has(String(p.slot)) ? ' is-dark-text' : ''), cfg.thin ? null : share + '%', bar);
      b.style.flex = `${p.v} 1 0`;
      b.tabIndex = 0;
      b.setAttribute('aria-label', `${p.l}: ${fmt(p.v)}, ${share}%`);
      const on = () => { const pr = plot.getBoundingClientRect(), br = b.getBoundingClientRect(); tip.show(p.l, [{ cls: 'm-s-' + p.slot, value: fmt(p.v), name: share + '%' }], br.left - pr.left + br.width / 2, br.top - pr.top + 40); };
      b.addEventListener('pointerenter', on); b.addEventListener('focus', on);
      b.addEventListener('pointerleave', tip.hide); b.addEventListener('blur', tip.hide);
      return b;
    });
    // A block too narrow for its label prints none (the value stays in the tooltip and table).
    requestAnimationFrame(() => blocks.forEach((b) => b.classList.toggle('is-tight', b.scrollWidth > b.clientWidth + 1)));
    const ul = h('ul', 'm-chart-legend', null, fig);
    ul.style.marginTop = '.65rem';
    parts.forEach((p) => { const li = h('li', 'm-s-' + p.slot, null, ul); h('span', 'm-chart-key', null, li); h('span', null, p.l, li); });
    if (cfg.table !== false) tableView(fig, ['', s.name, 'Share'], parts.map((p) => [p.l, fmt(p.v), Math.round((p.v / total) * 100) + '%']));
  }

  // ---------- heatmap (HTML) ----------
  function heatmapChart(fig, plot, cfg, fmt) {
    const { rows, columns, values } = cfg.heatmap;
    const flat = values.flat();
    const lo = Math.min(...flat), hi = Math.max(...flat);
    const stepOf = (v) => (hi === lo ? 3 : Math.min(5, 1 + Math.floor(((v - lo) / (hi - lo)) * 5)));
    const grid = h('div', 'm-heatmap', null, plot);
    grid.style.gridTemplateColumns = `max-content repeat(${columns.length}, minmax(0, 1fr))`;
    const tip = tooltip(plot);
    rows.forEach((r, i) => {
      h('span', 'm-heatmap-row-label', r, grid);
      columns.forEach((c, j) => {
        const v = values[i][j];
        const cell = h('span', 'm-heatmap-cell', null, grid);
        cell.dataset.step = stepOf(v);
        cell.tabIndex = 0;
        cell.setAttribute('aria-label', `${r} ${c}: ${fmt(v)}`);
        const on = () => { const pr = plot.getBoundingClientRect(), cr = cell.getBoundingClientRect(); tip.show(`${r} · ${c}`, [{ cls: 'm-s-1', value: fmt(v), name: cfg.series?.[0]?.name || '' }], cr.right - pr.left, cr.top - pr.top); };
        cell.addEventListener('pointerenter', on); cell.addEventListener('focus', on);
        cell.addEventListener('pointerleave', tip.hide); cell.addEventListener('blur', tip.hide);
      });
    });
    h('span', null, null, grid);
    columns.forEach((c, j) => { const t = h('span', 'm-heatmap-row-label', j % Math.ceil(columns.length / 8) ? '' : c, grid); t.style.textAlign = 'left'; });
    const scale = h('div', 'm-heatmap-scale', null, plot);
    h('span', null, fmt(lo), scale);
    for (let k = 0; k < 5; k++) h('i', null, null, scale);
    h('span', null, fmt(hi), scale);
    if (cfg.table !== false) tableView(fig, ['', ...columns], rows.map((r, i) => [r, ...values[i].map(fmt)]));
  }

  // ---------- sparkline ----------
  function sparkline(fig, plot, cfg, fmt) {
    const v = cfg.series[0].values;
    const W = 120, H = 32, n = v.length;
    const lo = Math.min(...v), hi = Math.max(...v), span = hi - lo || 1;
    const pts = v.map((x, i) => [(i / (n - 1)) * W, H - 3 - ((x - lo) / span) * (H - 6)]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
    const svg = el('svg', { class: 'm-sparkline', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': `${cfg.series[0].name || 'Trend'}: ${fmt(v[0])} to ${fmt(v[n - 1])}` });
    el('path', { class: 'm-chart-area', d: `${d}L${W},${H}L0,${H}Z` }, svg);
    el('path', { class: 'm-chart-line', d, 'vector-effect': 'non-scaling-stroke' }, svg);
    plot.appendChild(svg);
    // The end dot as HTML so it stays round when the SVG stretches.
    const dot = h('span', null, null, plot);
    Object.assign(dot.style, { position: 'absolute', width: '8px', height: '8px', borderRadius: '99px', background: 'var(--series-1)', boxShadow: '0 0 0 2px var(--chart-surface)', right: '-4px', top: `calc(${(pts[n - 1][1] / H) * 100}% - 4px)` });
  }

  // ---------- entry ----------
  const RENDER = {
    line: (f, p, c, fm) => lineChart(f, p, c, fm, false),
    area: (f, p, c, fm) => lineChart(f, p, c, fm, true),
    column: (f, p, c, fm) => columnChart(f, p, c, fm, false),
    stacked: (f, p, c, fm) => columnChart(f, p, c, fm, true),
    bar: barChart,
    segments: segmentsChart,
    heatmap: heatmapChart,
    sparkline,
  };

  function meghChart(fig, config) {
    if (!fig) throw new Error('meghChart: no element');
    fig.classList.add('m-chart');
    let cfg = config;
    let lastW = 0;
    const draw = () => {
      fig.querySelectorAll(':scope > .m-chart-legend, :scope > .m-chart-plot, :scope > .m-chart-table').forEach((n) => n.remove());
      const plot = h('div', 'm-chart-plot', null, fig);
      const render = RENDER[cfg.type];
      if (!render) throw new Error('meghChart: unknown type ' + cfg.type);
      render(fig, plot, cfg, formatter(cfg.format));
      // Keep the order: head, legend, plot, table.
      const lg = fig.querySelector(':scope > .m-chart-legend');
      if (lg && cfg.type !== 'segments') fig.insertBefore(lg, plot);
      lastW = plot.clientWidth;
    };
    draw();
    const ro = new ResizeObserver(() => {
      const p = fig.querySelector(':scope > .m-chart-plot');
      if (p && Math.abs(p.clientWidth - lastW) > 4) draw();
    });
    ro.observe(fig);
    fig._meghChart = {
      update(next) { cfg = next; fig.classList.remove('is-loading'); draw(); },
      destroy() { ro.disconnect(); fig.querySelectorAll(':scope > .m-chart-legend, :scope > .m-chart-plot, :scope > .m-chart-table').forEach((n) => n.remove()); delete fig._meghChart; },
    };
    return fig._meghChart;
  }

  // Declarative charts: <… data-chart><script type="application/json">{…}</script></…>
  const scan = (root = document) => {
    root.querySelectorAll?.('[data-chart]').forEach((n) => {
      if (n._meghChart) return;
      const src = n.querySelector(':scope > script[type="application/json"]');
      if (!src) return;
      try { meghChart(n, JSON.parse(src.textContent)); } catch (e) { console.error('meghChart:', e); }
    });
  };
  meghChart.scan = scan;
  window.meghChart = meghChart;

  const start = () => {
    scan();
    new MutationObserver((muts) => {
      for (const m of muts) for (const n of m.addedNodes) if (n.nodeType === 1) {
        if (n.matches('[data-chart]')) scan(n.parentNode); else scan(n);
      }
    }).observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
