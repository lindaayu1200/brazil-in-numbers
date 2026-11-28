// Compare: pick two indicators, choose dual lines or X–Y scatter, narrow the year range.
import { ALL, INDICATORS, META } from '../data.js';
import { dualLineChart, scatterChart, yearRange, C } from '../charts.js';
import { head, panel } from './common.js';

const options = ALL.map((s) => `<option value="${s.code}">${s.name} (${s.code})</option>`).join('');

export function renderCompare(root) {
  const years = INDICATORS['SP.POP.TOTL'].years;
  let a = 'SP.POP.TOTL', b = 'NY.GDP.PCAP.CD', type = 'dual', log = false;
  let from = 0, to = years.length - 1;

  root.innerHTML = `
    ${head('06 — The workbench', 'Make your own comparison', 'Pick any two of the twenty indicators, choose a chart type, then drag the year window. Every control changes the chart immediately — nothing here is a mock-up.')}
    ${panel('Chart builder', 'Dual lines give each series its own vertical axis. X–Y scatter asks whether the two series moved together across years.',
      `<div class="compare-grid">
        <label class="field"><span class="tiny">A · left axis / X</span><select id="cmp-a">${options}</select></label>
        <label class="field"><span class="tiny">B · right axis / Y</span><select id="cmp-b">${options}</select></label>
        <div><span class="tiny">Chart type</span><div class="segmented" id="cmp-type"><button class="on" data-type="dual" type="button">Dual line</button><button data-type="scatter" type="button">X–Y scatter</button></div></div>
        <div><span class="tiny">Options</span><button class="btn ghost" id="cmp-swap" type="button">⇄ Swap</button> <label class="tiny" style="display:inline-flex;align-items:center;gap:6px;margin-left:6px"><input type="checkbox" id="cmp-log"> Log scales</label></div>
      </div>
      <div id="cmp-range"></div>
      <p class="small muted" id="cmp-status"></p>
      <div class="chart" id="cmp-chart"></div>
      <p class="panel-note" id="cmp-help"></p>`)}
    <p class="callout">Missing observations are skipped, never interpolated. In a scatter, each dot is a year: cool colours for early years, warm for recent ones. Hover any dot for both exact values.</p>
    <p class="small dim">World Bank API last updated ${META.apiLastUpdated}. Data is local; the browser makes no requests.</p>`;
  root.querySelector('#cmp-a').value = a;
  root.querySelector('#cmp-b').value = b;

  const slice = (code) => {
    const s = INDICATORS[code];
    return { code, label: s.name, unit: s.unit, years: s.years.slice(from, to + 1), values: s.values.slice(from, to + 1) };
  };
  const allPositive = (s) => s.values.every((v) => v === null || v > 0);
  const draw = () => {
    const sa = { ...slice(a), color: C.gold }, sb = { ...slice(b), color: C.green };
    const yy = years.slice(from, to + 1);
    const useLog = log && allPositive(sa) && allPositive(sb);
    root.querySelector('#cmp-status').textContent = `${sa.label} vs ${sb.label} · ${yy[0]}—${yy.at(-1)} · ${yy.length} years${log && !useLog ? ' · log axes unavailable (negative values), showing linear' : ''}`;
    root.querySelector('#cmp-help').textContent = type === 'dual'
      ? `Left axis: ${sa.label}. Right axis: ${sb.label}. Hover to read both.`
      : `X: ${sa.label}. Y: ${sb.label}. One dot per observed year.`;
    if (type === 'dual') dualLineChart(root.querySelector('#cmp-chart'), sa, sb, {
      years: yy, height: 360, leftLabel: 'A · LEFT', rightLabel: 'B · RIGHT',
      left: useLog ? { scale: 'log' } : {}, right: useLog ? { scale: 'log' } : {},
      aria: 'Dual-axis chart of the two selected indicators',
    });
    else scatterChart(root.querySelector('#cmp-chart'), sa, sb, {
      years: yy, height: 360, xScale: useLog ? { scale: 'log' } : {}, yScale: useLog ? { scale: 'log' } : {},
      xLabel: sa.label, yLabelShort: sb.label, aria: 'Scatter plot of two indicators by year',
    });
  };
  root.querySelector('#cmp-a').addEventListener('change', (e) => { a = e.target.value; draw(); });
  root.querySelector('#cmp-b').addEventListener('change', (e) => { b = e.target.value; draw(); });
  root.querySelector('#cmp-swap').addEventListener('click', () => {
    [a, b] = [b, a];
    root.querySelector('#cmp-a').value = a; root.querySelector('#cmp-b').value = b; draw();
  });
  root.querySelector('#cmp-log').addEventListener('change', (e) => { log = e.target.checked; draw(); });
  for (const btn of root.querySelectorAll('#cmp-type button')) btn.addEventListener('click', () => {
    type = btn.dataset.type;
    root.querySelectorAll('#cmp-type button').forEach((x) => x.classList.toggle('on', x === btn));
    draw();
  });
  yearRange(root.querySelector('#cmp-range'), years, (x, y) => { from = x; to = y; draw(); });
  draw();
  return () => {};
}
