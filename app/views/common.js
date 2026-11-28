// Shared view helpers.
import { META, INDICATORS } from '../data.js';
import { compactNum, money, pct, fixed, int } from '../format.js';

export function series(code, color, opts = {}) {
  const s = INDICATORS[code];
  if (!s) throw new Error(`Unknown indicator: ${code}`);
  return { ...opts, code, label: s.name, unit: s.unit, years: s.years, values: s.values, color: opts.color || color || s.color || '#f3b73f' };
}
export function head(kicker, title, text) {
  return `<section class="chapter-head"><p class="eyebrow green">${kicker}</p><h1>${title}</h1><p class="lead">${text}</p></section>`;
}
export function panel(title, text, body, extra = '') {
  return `<section class="panel"><div class="panel-head"><div><h3>${title}</h3><p>${text}</p></div>${extra}</div>${body}</section>`;
}
export function legend(items) {
  return `<div class="legend">${items.map(([label, color]) => `<span><i style="background:${color}"></i>${label}</span>`).join('')}</div>`;
}
export function statStrip(stats) {
  return `<div class="stat-strip">${stats.map(([value, label, year]) => `<div><b>${value}</b><span>${label}</span><small>${year}</small></div>`).join('')}</div>`;
}
export function animateStats(root) {
  for (const el of root.querySelectorAll('[data-count-target]')) {
    const target = Number(el.dataset.countTarget), kind = el.dataset.count, start = performance.now();
    const fmt = { pop: compactNum, money, life: (v) => `${fixed(v, 2)} y`, gini: (v) => fixed(v, 1), pct: (v) => `${fixed(v, 2)}%`, int }[kind] || ((v) => fixed(v, 2));
    const step = (now) => {
      const p = Math.min(1, (now - start) / 1200), eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(target * eased);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}
export const latestLine = (code) => {
  const s = series(code);
  for (let i = s.years.length - 1; i >= 0; i--) if (s.values[i] !== null) return `${s.label}: ${s.values[i].toLocaleString('en-US')} (${s.years[i]})`;
  return `${s.label}: no observation`;
};
export const valueTextLocal = (s, i) => `${s.years[i]} · ${s.values[i] === null ? 'no observation' : `${s.values[i].toLocaleString('en-US')} ${s.unit}`}`;
export const FEATURED = ['SP.POP.TOTL', 'NY.GDP.MKTP.CD', 'SP.DYN.LE00.IN', 'SI.POV.GINI'];
export function navTo(hash) { location.hash = hash; }
export { META };
