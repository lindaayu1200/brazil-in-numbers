// Presentation helpers: number formatting and the count-up animation used by the headline figures.
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 });
const compact1 = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

export const int = (v) => v === null || v === undefined ? '—' : Math.round(v).toLocaleString('en-US');
export const compactNum = (v, digits = 2) => v === null || v === undefined ? '—' : (digits === 1 ? compact1 : compact).format(v);
export const money = (v, digits = 2) => v === null || v === undefined ? '—' : '$' + compactNum(v, digits);
export const pct = (v, digits = 1) => v === null || v === undefined ? '—' : `${v.toFixed(digits)}%`;
export const fixed = (v, digits = 1) => v === null || v === undefined ? '—' : v.toFixed(digits);
export const year = (v) => String(v);

// Unit-aware value display for tooltips and tables.
export function valueText(v, unit = '') {
  if (v === null || v === undefined) return 'no data';
  if (unit === 'US$') return money(v);
  if (unit === 'people') return int(v);
  if (unit === '%' || unit.startsWith('%')) return pct(v, 2);
  if (unit === 'years') return `${fixed(v, 2)} y`;
  if (unit === 'index') return fixed(v, 1);
  if (unit.startsWith('per 1,000') || unit.startsWith('t CO2')) return fixed(v, 2);
  return compactNum(v);
}

export function countUp(el, target, format, duration = 1250) {
  if (el.dataset.counted) return;
  el.dataset.counted = '1';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.textContent = format(target);
    return;
  }
  const t0 = performance.now();
  const tick = (now) => {
    const t = Math.min(1, (now - t0) / duration);
    const ease = 1 - Math.pow(1 - t, 3);
    el.textContent = format(target * ease);
    if (t < 1) requestAnimationFrame(tick);
    else el.textContent = format(target);
  };
  requestAnimationFrame(tick);
}

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
