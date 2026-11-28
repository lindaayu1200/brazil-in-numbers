// Population: the long arc, a year scrubber, growth bars and the converging birth/death rates.
import { INDICATORS, latestOf } from '../data.js';
import { lineChart, barChart, scrubber, C, chartLegend } from '../charts.js';
import { compactNum, pct, fixed } from '../format.js';
import { head, series, panel, legend, animateStats } from './common.js';

export function renderPopulation(root) {
  const years = INDICATORS['SP.POP.TOTL'].years;
  const pop = series('SP.POP.TOTL', C.gold, { area: true, areaOpacity: .13 });
  const growth = series('SP.POP.GROW', C.green);
  const births = series('SP.DYN.CBRT.IN', C.blue);
  const deaths = series('SP.DYN.CDRT.IN', C.red);
  const lp = latestOf('SP.POP.TOTL'), lg = latestOf('SP.POP.GROW');
  const lb = latestOf('SP.DYN.CBRT.IN'), ld = latestOf('SP.DYN.CDRT.IN');

  root.innerHTML = `
    ${head('01 — People', 'A nation multiplying, then slowing', 'Brazil passed 100 million people in the 1970s and 200 million in 2012. The curve is still rising, but its slope is changing faster than the headline.')}
    <div class="stat-strip">
      <div class="stat"><span class="num" data-count="pop" data-count-target="${lp.value}">0</span><span class="label">Inhabitants · ${lp.year}</span></div>
      <div class="stat"><span class="num">${pct(lg.value, 2)}</span><span class="label">Annual growth · ${lg.year}</span></div>
      <div class="stat"><span class="num">${fixed(lb.value, 2)}</span><span class="label">Births / 1,000 · ${lb.year}</span></div>
      <div class="stat"><span class="num">${fixed(ld.value, 2)}</span><span class="label">Deaths / 1,000 · ${ld.year}</span></div>
    </div>
    ${panel('212.8 million and still counting', 'Move the slider or press play. The crosshair, dots and tooltip follow the selected year.',
      `<div class="chart" id="pop-chart"></div><div id="pop-scrub"></div><p class="panel-note">1960: ${compactNum(INDICATORS['SP.POP.TOTL'].values[0], 1)} people → ${lp.year}: ${compactNum(lp.value, 1)}. The population rose ${(lp.value / INDICATORS['SP.POP.TOTL'].values[0]).toFixed(1)}× in 65 years.</p>`,
      legend([['Population, total', C.gold]]))}
    ${panel('The deceleration', 'Annual population growth, percent. Every bar is a real year; the peak decade is unmistakable.',
      `<div class="chart" id="growth-chart"></div><p class="panel-note">Growth above 3% a year in the late 1960s is now below 0.5% — a demographic transition compressed into two generations.</p>`,
      legend([['Population growth %', C.green]]))}
    ${panel('Births and deaths, closing in', 'Crude rates per 1,000 people. Two curves that once ran far apart now approach each other from opposite directions.',
      `<div class="chart" id="rates-chart"></div><p class="panel-note">In 1960, ${fixed(INDICATORS['SP.DYN.CBRT.IN'].values[0], 1)} births per 1,000 against ${fixed(INDICATORS['SP.DYN.CDRT.IN'].values[0], 1)} deaths. By ${lb.year} the gap had narrowed to ${fixed(lb.value - ld.value, 2)} — the approaching crossover of a young country becoming an old one.</p>`,
      legend([['Birth rate', C.blue], ['Death rate', C.red]]))}
  `;
  animateStats(root);

  const chart = lineChart(root.querySelector('#pop-chart'), pop, { years, height: 320, title: 'Population', aria: 'Brazil population from 1960 to 2025' });
  scrubber(root.querySelector('#pop-scrub'), years, (i) => chart.setIndex(i));
  barChart(root.querySelector('#growth-chart'), growth, { years, height: 230, title: 'Growth', aria: 'Annual population growth rate, 1960 to 2025' });
  lineChart(root.querySelector('#rates-chart'), [births, { ...deaths, color: C.red }], { years, height: 270, title: 'Per 1,000 people', aria: 'Birth and death rates per thousand people' });
  return () => {};
}
