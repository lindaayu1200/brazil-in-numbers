// Hand-written SVG chart engine: axes, gridlines, animated lines, bars, scatter, tooltips, scrubbers.
// No libraries, no network. Every chart draws from the local arrays in data.js.
import { tooltip } from './tooltip.js';
import { compactNum, fixed, int, pct, valueText } from './format.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, text) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
  if (text !== undefined) n.textContent = String(text);
  return n;
};
const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html !== undefined) n.innerHTML = html;
  return n;
};
export const C = { gold: '#f3b73f', green: '#38d7a6', blue: '#67a7ef', red: '#f0756a', violet: '#b99cf5', cyan: '#68c9d8' };

// Live timer registry so navigation always stops playback.
const timers = new Set();
export function stopCharts() {
  for (const t of timers) clearInterval(t);
  timers.clear();
  tooltip.hide();
}

const SYMLOG_TICKS = [-10000, -1000, -100, -10, -1, 0, 1, 10, 100, 1000, 10000];
const symlog = (v) => Math.sign(v) * Math.log10(1 + Math.abs(v));
const tickLabel = (v, scale) => {
  if (scale === 'symlog' || scale === 'log') return Math.abs(v) >= 1000 ? compactNum(v, 1) : String(Math.round(v * 100) / 100);
  if (Math.abs(v) >= 1000) return compactNum(v, 1);
  return String(Math.round(v * 100) / 100);
};
function niceStep(raw) {
  const mag = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
}
function makeScale(values, opts = {}, top = 14, plotH = 220) {
  const scale = opts.scale || 'linear';
  const good = values.filter((v) => v !== null && v !== undefined && Number.isFinite(v) && (scale !== 'log' || v > 0));
  let min = opts.domain ? opts.domain[0] : (scale === 'symlog' ? Math.min(0, ...good) : Math.min(...good));
  let max = opts.domain ? opts.domain[1] : (scale === 'symlog' ? Math.max(0, ...good) : Math.max(...good));
  if (!Number.isFinite(min) || !Number.isFinite(max)) { min = 0; max = 1; }
  if (scale === 'log') { min = Math.max(min, 1e-6); max = Math.max(max, min * 10); }
  else if (max - min < 1e-9) { max = min + 1; }
  else if (!opts.domain) { const pad = (max - min) * .07; min -= pad; max += pad; }
  const tf = (v) => scale === 'log' ? Math.log10(v) : scale === 'symlog' ? symlog(v) : v;
  const tmin = tf(min), tmax = tf(max);
  const map = (v) => top + (tmax - tf(v)) / (tmax - tmin) * plotH;
  let ticks = [];
  if (scale === 'log') {
    const from = Math.ceil(Math.log10(min)), to = Math.floor(Math.log10(max));
    for (let e = from; e <= to; e++) ticks.push(Math.pow(10, e));
    if (ticks.length < 2) ticks = [min, max];
  } else if (scale === 'symlog') {
    const lo = Math.min(...good), hi = Math.max(...good);
    ticks = SYMLOG_TICKS.filter((t) => t >= lo - .001 && t <= hi + .001 && t >= min && t <= max);
    if (ticks.length < 2) ticks = [min, 0, max];
  } else {
    const step = niceStep((max - min) / 4);
    for (let v = Math.ceil(min / step) * step; v <= max + step * .001; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  }
  return { map, min, max, scale, ticks, top, plotH, zeroY: min <= 0 && max >= 0 ? map(0) : null };
}

function layout(elHost, opts, dual = false) {
  const w = Math.max(260, Math.floor(elHost.clientWidth || elHost.getBoundingClientRect().width || 900));
  const h = opts.height || (w < 500 ? 224 : 286);
  const left = opts.leftPad || (dual ? 48 : 50);
  const right = dual ? 50 : (opts.rightPad || 16);
  const top = opts.topPad || 18;
  const bottom = opts.bottomPad || 30;
  const plotW = Math.max(60, w - left - right);
  const plotH = Math.max(80, h - top - bottom);
  return { w, h, left, right, top, bottom, plotW, plotH };
}
function drawFrame(root, L, xScale, yScale, opts) {
  for (const t of yScale.ticks) {
    const y = yScale.map(t);
    if (y < yScale.top - 1 || y > yScale.top + yScale.plotH + 1) continue;
    root.appendChild(svg('line', { class: 'gridline', x1: L.left, x2: L.left + L.plotW, y1: y, y2: y }));
    root.appendChild(svg('text', { class: 'axis-label', x: L.left - 8, y: y + 3.5, 'text-anchor': 'end' }, tickLabel(t, yScale.scale)));
  }
  if (yScale.zeroY !== null && yScale.zeroY > yScale.top && yScale.zeroY < yScale.top + yScale.plotH) {
    root.appendChild(svg('line', { class: 'axis-line', x1: L.left, x2: L.left + L.plotW, y1: yScale.zeroY, y2: yScale.zeroY }));
  }
  if (opts.bands) for (const b of opts.bands) {
    const x1 = Math.max(L.left, xScale(b.from)), x2 = Math.min(L.left + L.plotW, xScale(b.to));
    if (x2 <= x1) continue;
    root.appendChild(svg('rect', { class: 'era-band', x: x1, y: yScale.top, width: x2 - x1, height: yScale.plotH, rx: 3 }));
    root.appendChild(svg('text', { class: 'era-label', x: (x1 + x2) / 2, y: yScale.top + 13, 'text-anchor': 'middle' }, b.label));
  }
  if (opts.markers) for (const m of opts.markers) {
    const x = xScale(m.year);
    root.appendChild(svg('line', { class: 'annot-line', x1: x, x2: x, y1: yScale.top, y2: yScale.top + yScale.plotH }));
    root.appendChild(svg('text', { class: 'axis-label', x: Math.min(x + 5, L.left + L.plotW - 4), y: yScale.top + 12, 'text-anchor': x > L.left + L.plotW - 110 ? 'end' : 'start' }, m.label));
  }
  const count = L.w < 500 ? 3 : 5;
  for (let k = 0; k <= count; k++) {
    const i = Math.round(k / count * (xScale.years.length - 1));
    const year = xScale.years[i];
    root.appendChild(svg('text', { class: 'axis-label', x: xScale(year), y: L.h - 9, 'text-anchor': k === 0 ? 'start' : k === count ? 'end' : 'middle' }, year));
  }
  root.appendChild(svg('line', { class: 'axis-line', x1: L.left, x2: L.left + L.plotW, y1: yScale.top + yScale.plotH, y2: yScale.top + yScale.plotH }));
}
function makeX(years, L) {
  const f = (year) => {
    const i = years.findIndex((y) => String(y) === String(year));
    return L.left + (years.length <= 1 ? 0 : i / (years.length - 1) * L.plotW);
  };
  f.years = years;
  return f;
}
function nearestIndex(years, px, L) {
  if (years.length <= 1) return 0;
  return Math.max(0, Math.min(years.length - 1, Math.round((px - L.left) / L.plotW * (years.length - 1))));
}
function animatePath(path) {
  const len = path.getTotalLength ? path.getTotalLength() : 0;
  if (len > 0) {
    path.style.strokeDasharray = `${len}`;
    path.style.strokeDashoffset = `${len}`;
    requestAnimationFrame(() => requestAnimationFrame(() => { path.style.strokeDashoffset = '0'; }));
  }
}
function row(label, color, val, unit) {
  return `<div class="row"><span><i style="background:${color}"></i>${label}</span><strong>${valueText(val, unit)}</strong></div>`;
}
function tipHtml(title, rows) { return `<b>${title}</b>${rows.join('')}`; }
function commonRoot(host, L, opts, xScale, yScales) {
  host.innerHTML = '';
  const s = svg('svg', { viewBox: `0 0 ${L.w} ${L.h}`, width: '100%', height: L.h, preserveAspectRatio: 'none', role: 'img', 'aria-label': opts.aria || 'Data chart' });
  host.appendChild(s);
  const frame = svg('g'); s.appendChild(frame);
  const seriesLayer = svg('g'); s.appendChild(seriesLayer);
  const hoverLayer = svg('g'); s.appendChild(hoverLayer);
  const cross = svg('line', { class: 'crosshair', y1: yScales[0].top, y2: yScales[0].top + yScales[0].plotH, opacity: 0 });
  hoverLayer.appendChild(cross);
  return { s, frame, seriesLayer, hoverLayer, cross };
}
function drawLineSeries(seriesLayer, s, xScale, yScale, L, opts, index) {
  const dots = [];
  const usable = s.values.map((v, i) => ({ v, i, year: s.years[i] })).filter((p) => p.v !== null && p.v !== undefined && Number.isFinite(p.v) && (yScale.scale !== 'log' || p.v > 0));
  const segs = [];
  let seg = [];
  for (const p of usable) {
    if (seg.length && p.i !== seg.at(-1).i + 1) { segs.push(seg); seg = []; }
    seg.push(p);
  }
  if (seg.length) segs.push(seg);
  for (const g of segs) {
    if (s.area && g.length > 1) {
      const base = yScale.zeroY !== null ? yScale.zeroY : yScale.top + yScale.plotH;
      let d = `M ${xScale(g[0].year)} ${base}`;
      for (const p of g) d += ` L ${xScale(p.year)} ${yScale.map(p.v)}`;
      d += ` L ${xScale(g.at(-1).year)} ${base} Z`;
      seriesLayer.appendChild(svg('path', { d, fill: s.color, opacity: s.areaOpacity ?? .14, class: 'area-shade', stroke: 'none' }));
    }
    if (g.length > 1) {
      const d = g.map((p, k) => `${k ? 'L' : 'M'} ${xScale(p.year).toFixed(2)} ${yScale.map(p.v).toFixed(2)}`).join(' ');
      const path = svg('path', { d, class: 'chart-line', stroke: s.color, 'stroke-width': s.width || (opts.thin ? 1.7 : 2.4), opacity: s.opacity ?? 1 });
      if (s.dashed) path.setAttribute('stroke-dasharray', '6 5');
      seriesLayer.appendChild(path);
      if (!s.dashed) animatePath(path);
    }
    for (const p of g) {
      const c = svg('circle', { class: 'hover-dot', cx: xScale(p.year), cy: yScale.map(p.v), r: 4, fill: s.color, opacity: 0 });
      hoverLayerOf(s, index).appendChild(c);
      dots.push({ i: p.i, v: p.v, node: c });
    }
  }
  return dots;
}
// hover layers are stored per chart instance (one per series set).
const hoverLayers = new WeakMap();
function hoverLayerOf(s, key) {
  if (!hoverLayers.has(s)) hoverLayers.set(s, {});
  return hoverLayers.get(s)[key] || (hoverLayers.get(s)[key] = s.__hoverLayer);
}

/** A multi-line chart with gridlines, animated stroke draw-in, hover crosshair and an optional area fill. */
export function lineChart(host, input, opts = {}) {
  if (!host) return null;
  const series = Array.isArray(input) ? input : [input];
  const years = opts.years || series.find((s) => s?.years?.length)?.years || [];
  const L = layout(host, opts);
  const x = makeX(years, L);
  const y = makeScale(series.flatMap((s) => s.values || []), opts, L.top, L.plotH);
  const g = commonRoot(host, L, opts, x, [y]);
  drawFrame(g.frame, L, x, y, opts);
  const dotSets = [];
  series.forEach((s, i) => {
    if (!s) return;
    const layer = svg('g');
    g.hoverLayer.appendChild(layer);
    s.__hoverLayer = layer;
    dotSets.push({ series: s, dots: drawLineSeries(g.seriesLayer, s, x, y, L, opts, i) });
  });
  const overlay = svg('rect', { x: L.left, y: y.top, width: L.plotW, height: y.plotH, fill: 'transparent', style: 'cursor:crosshair' });
  g.s.appendChild(overlay);
  let active = years.length - 1;
  const setIndex = (i, cx, cy) => {
    active = Math.max(0, Math.min(years.length - 1, i));
    const px = x(years[active]);
    g.cross.setAttribute('x1', px); g.cross.setAttribute('x2', px); g.cross.setAttribute('opacity', 1);
    const rows = [];
    for (const set of dotSets) {
      const d = set.dots.find((p) => p.i === active);
      for (const p of set.dots) p.node.setAttribute('opacity', p.i === active ? 1 : 0);
      if (d) rows.push(row(set.series.label || 'Series', set.series.color || C.gold, d.v, set.series.unit));
    }
    if (rows.length) {
      const r = host.getBoundingClientRect();
      tooltip.show(tipHtml(`${opts.title || 'Year'} · ${years[active]}`, rows), cx ?? r.left + px, cy ?? r.top + y.map(dotSets[0].dots[0]?.v ?? 0));
    }
  };
  const pointFromEvent = (e) => {
    const r = g.s.getBoundingClientRect();
    const px = (e.clientX - r.left) / (r.width || 1) * L.w;
    return nearestIndex(years, px, L);
  };
  overlay.addEventListener('pointermove', (e) => setIndex(pointFromEvent(e), e.clientX, e.clientY));
  overlay.addEventListener('pointerleave', () => { g.cross.setAttribute('opacity', 0); tooltip.hide(); });
  return { setIndex, get index() { return active; }, years, scale: y, layout: L };
}

/** Vertical bars, with negative values highlighted, animated in from the baseline. */
export function barChart(host, input, opts = {}) {
  if (!host) return null;
  const s = Array.isArray(input) ? input[0] : input;
  const years = opts.years || s.years;
  const L = layout(host, opts);
  const x = makeX(years, L);
  const y = makeScale(s.values, { ...opts, domain: undefined }, L.top, L.plotH);
  if (opts.zero !== undefined) { y.min = Math.min(y.min, opts.zero); y.max = Math.max(y.max, opts.zero); }
  const g = commonRoot(host, L, opts, x, [y]);
  drawFrame(g.frame, L, x, y, opts);
  const zero = y.zeroY ?? y.top + y.plotH;
  const bw = Math.max(2, Math.min(22, L.plotW / years.length * (opts.barWidth || .72)));
  s.values.forEach((v, i) => {
    if (v === null || v === undefined) return;
    const yy = y.map(v);
    const rect = svg('rect', {
      class: 'bar', x: x(years[i]) - bw / 2, y: Math.min(yy, zero), width: bw,
      height: Math.max(1, Math.abs(yy - zero)), rx: Math.min(2, bw / 3),
      fill: opts.negativeColor && v < 0 ? opts.negativeColor : (s.color || C.gold),
      opacity: opts.negativeColor && v < 0 ? 1 : .88,
      style: `animation-delay:${Math.min(i * 9, 480)}ms`,
    });
    g.seriesLayer.appendChild(rect);
  });
  const overlay = svg('rect', { x: L.left, y: y.top, width: L.plotW, height: y.plotH, fill: 'transparent', style: 'cursor:crosshair' });
  g.s.appendChild(overlay);
  overlay.addEventListener('pointermove', (e) => {
    const r = g.s.getBoundingClientRect();
    const i = nearestIndex(years, (e.clientX - r.left) / (r.width || 1) * L.w, L);
    const v = s.values[i];
    if (v === null || v === undefined) return;
    g.cross.setAttribute('x1', x(years[i])); g.cross.setAttribute('x2', x(years[i])); g.cross.setAttribute('opacity', 1);
    tooltip.show(tipHtml(`${s.label || 'Year'} · ${years[i]}`, [row(s.label || 'Value', s.color || C.gold, v, s.unit)]), e.clientX, e.clientY);
  });
  overlay.addEventListener('pointerleave', () => { g.cross.setAttribute('opacity', 0); tooltip.hide(); });
  return { years };
}

/** Two series with separate left and right axes. */
export function dualLineChart(host, left, right, opts = {}) {
  if (!host) return null;
  const years = opts.years || left.years;
  const L = layout(host, { ...opts, topPad: 24 }, true);
  const x = makeX(years, L);
  const yl = makeScale(left.values, opts.left || {}, L.top, L.plotH);
  const yr = makeScale(right.values, opts.right || {}, L.top, L.plotH);
  const g = commonRoot(host, L, opts, x, [yl, yr]);
  drawFrame(g.frame, L, x, yl, opts);
  for (const t of yr.ticks) {
    const y = yr.map(t);
    if (y < yr.top - 1 || y > yr.top + yr.plotH + 1) continue;
    g.frame.appendChild(svg('text', { class: 'axis-label', x: L.left + L.plotW + 8, y: y + 3.5, 'text-anchor': 'start' }, tickLabel(t, yr.scale)));
  }
  g.frame.appendChild(svg('text', { class: 'axis-label', x: L.left - 8, y: 11, 'text-anchor': 'end' }, opts.leftLabel || left.label || ''));
  g.frame.appendChild(svg('text', { class: 'axis-label', x: L.left + L.plotW + 8, y: 11, 'text-anchor': 'start' }, opts.rightLabel || right.label || ''));
  const sets = [];
  for (const [s, sc] of [[left, yl], [right, yr]]) {
    const layer = svg('g'); g.hoverLayer.appendChild(layer); s.__hoverLayer = layer;
    sets.push({ s, sc, dots: drawLineSeries(g.seriesLayer, s, x, sc, L, opts, sets.length) });
  }
  const overlay = svg('rect', { x: L.left, y: yl.top, width: L.plotW, height: yl.plotH, fill: 'transparent', style: 'cursor:crosshair' });
  g.s.appendChild(overlay);
  overlay.addEventListener('pointermove', (e) => {
    const r = g.s.getBoundingClientRect();
    const i = nearestIndex(years, (e.clientX - r.left) / (r.width || 1) * L.w, L);
    g.cross.setAttribute('x1', x(years[i])); g.cross.setAttribute('x2', x(years[i])); g.cross.setAttribute('opacity', 1);
    const rows = [];
    for (const set of sets) {
      const d = set.dots.find((p) => p.i === i);
      for (const p of set.dots) p.node.setAttribute('opacity', p.i === i ? 1 : 0);
      if (d) rows.push(row(set.s.label, set.s.color, d.v, set.s.unit));
    }
    tooltip.show(tipHtml(`Year · ${years[i]}`, rows), e.clientX, e.clientY);
  });
  overlay.addEventListener('pointerleave', () => { g.cross.setAttribute('opacity', 0); tooltip.hide(); });
  return { years };
}

/** X–Y scatter of two indicators, one dot per year. */
export function scatterChart(host, xSeries, ySeries, opts = {}) {
  if (!host) return null;
  const years = opts.years || xSeries.years;
  const pairs = years.map((yr, i) => ({ year: yr, x: xSeries.values[xSeries.years.indexOf(yr)], y: ySeries.values[ySeries.years.indexOf(yr)] }))
    .filter((p) => p.x !== null && p.x !== undefined && p.y !== null && p.y !== undefined);
  const L = layout(host, opts, true);
  const y = makeScale(pairs.map((p) => p.y), opts.yScale || {}, L.top, L.plotH);
  const xvals = pairs.map((p) => p.x);
  const xAxis = makeScale(xvals, opts.xScale || {}, 0, 1);
  const xScale = (v) => L.left + (1 - xAxis.map(v)) * L.plotW;
  const g = commonRoot(host, L, opts, makeX(years, L), [y]);
  // replace the year grid with a numeric x axis
  g.frame.innerHTML = '';
  for (const t of y.ticks) {
    const yy = y.map(t);
    g.frame.appendChild(svg('line', { class: 'gridline', x1: L.left, x2: L.left + L.plotW, y1: yy, y2: yy }));
    g.frame.appendChild(svg('text', { class: 'axis-label', x: L.left - 8, y: yy + 3.5, 'text-anchor': 'end' }, tickLabel(t, y.scale)));
  }
  for (const t of xAxis.ticks) {
    const xx = xScale(t);
    g.frame.appendChild(svg('line', { class: 'gridline', x1: xx, x2: xx, y1: y.top, y2: y.top + L.plotH }));
    g.frame.appendChild(svg('text', { class: 'axis-label', x: xx, y: L.h - 9, 'text-anchor': 'middle' }, tickLabel(t, xAxis.scale)));
  }
  g.frame.appendChild(svg('line', { class: 'axis-line', x1: L.left, x2: L.left + L.plotW, y1: y.top + y.plotH, y2: y.top + y.plotH }));
  g.frame.appendChild(svg('text', { class: 'axis-label', x: L.left, y: 10 }, opts.xLabel || xSeries.label));
  g.frame.appendChild(svg('text', { class: 'axis-label', x: L.left + L.plotW + 8, y: 10, 'text-anchor': 'start' }, opts.yLabelShort || 'Y'));
  const first = years[0], last = years.at(-1);
  pairs.forEach((p) => {
    const age = (p.year - first) / Math.max(1, last - first);
    const color = `hsl(${168 - age * 145} 72% ${58 + age * 5}%)`;
    const c = svg('circle', { cx: xScale(p.x), cy: y.map(p.y), r: 4.5, fill: color, 'fill-opacity': .82, stroke: '#050a14', 'stroke-width': 1.2, style: 'cursor:pointer' });
    c.addEventListener('pointermove', (e) => tooltip.show(tipHtml(`Year ${p.year}`, [
      row(xSeries.label, C.gold, p.x, xSeries.unit), row(ySeries.label, C.green, p.y, ySeries.unit),
    ]), e.clientX, e.clientY));
    c.addEventListener('pointerleave', tooltip.hide);
    g.seriesLayer.appendChild(c);
  });
  return { pairs };
}

/** Shared year scrubber with play/pause. `onIndex(i)` receives the selected year index. */
export function scrubber(host, years, onIndex, start) {
  if (!host) return { setIndex() {}, stop() {} };
  host.innerHTML = `<div class="scrubber"><button class="btn ghost play" type="button" aria-label="Play timeline">▶ Play</button>
    <input type="range" min="0" max="${Math.max(0, years.length - 1)}" value="${start ?? years.length - 1}" aria-label="Year">
    <output class="mono">${years[start ?? years.length - 1] ?? ''}</output></div>`;
  const input = host.querySelector('input'), out = host.querySelector('output'), play = host.querySelector('.play');
  const apply = (i) => { input.value = String(i); out.textContent = years[i]; onIndex(i); };
  input.addEventListener('input', () => { pause(); apply(Number(input.value)); });
  let timer = null;
  const pause = () => { if (timer) { clearInterval(timer); timers.delete(timer); timer = null; } play.textContent = '▶ Play'; };
  play.addEventListener('click', () => {
    if (timer) { pause(); return; }
    if (Number(input.value) >= years.length - 1) apply(0);
    play.textContent = '❚❚ Pause';
    timer = setInterval(() => {
      const i = Number(input.value);
      if (i >= years.length - 1) { pause(); return; }
      apply(i + 1);
    }, 105);
    timers.add(timer);
  });
  return { setIndex: apply, stop: pause };
}

/** Two-ended range control used by the chart builder. */
export function yearRange(host, years, onChange) {
  host.innerHTML = `<div class="range-row">
    <label class="field"><span class="tiny">From year</span><input type="range" class="from" min="0" max="${years.length - 2}" value="${Math.max(0, years.length - 41)}"><span class="range-val from-val"></span></label>
    <label class="field"><span class="tiny">To year</span><input type="range" class="to" min="1" max="${years.length - 1}" value="${years.length - 1}"><span class="range-val to-val"></span></label>
  </div>`;
  const from = host.querySelector('.from'), to = host.querySelector('.to');
  const fv = host.querySelector('.from-val'), tv = host.querySelector('.to-val');
  const update = () => {
    let a = Number(from.value), b = Number(to.value);
    if (a >= b) { if (document.activeElement === from) { b = Math.min(years.length - 1, a + 1); to.value = String(b); } else { a = Math.max(0, b - 1); from.value = String(a); } }
    fv.textContent = years[a]; tv.textContent = years[b];
    onChange(a, b);
  };
  from.addEventListener('input', update); to.addEventListener('input', update);
  update();
  return { get range() { return [Number(from.value), Number(to.value)]; } };
}

export const chartLegend = (items) => `<div class="legend">${items.map(([label, color]) => `<span><i style="background:${color}"></i>${label}</span>`).join('')}</div>`;
