// Society: life expectancy, child mortality, poverty, Gini, education, internet.
import { INDICATORS, latestOf } from '../data.js';
import { lineChart, dualLineChart, C } from '../charts.js';
import { head, series, panel, legend } from './common.js';
import { fixed, pct } from '../format.js';

export function renderSociety(root) {
  const years = INDICATORS['SP.POP.TOTL'].years;
  const life = series('SP.DYN.LE00.IN', C.green, { area: true, areaOpacity: .1 });
  const child = series('SH.DYN.MORT', C.red);
  const poverty = series('SI.POV.DDAY', C.gold);
  const gini = series('SI.POV.GINI', C.violet);
  const school = series('SE.SEC.ENRR', C.blue);
  const internet = series('IT.NET.USER.ZS', C.cyan);
  const l = (c) => latestOf(c);

  root.innerHTML = `
    ${head('03 — Lives', 'Longer lives, unfinished equality', 'A Brazilian born in 1960 could expect about 54 years of life; one born in 2024, more than 76. Child mortality collapsed. Income inequality and poverty proved slower, harder, more stubborn.')}
    <div class="stat-strip">
      <div class="stat"><span class="num">${fixed(l('SP.DYN.LE00.IN').value, 2)}</span><span class="label">Years of life · ${l('SP.DYN.LE00.IN').year}</span></div>
      <div class="stat"><span class="num">${fixed(l('SH.DYN.MORT').value, 1)}</span><span class="label">Under-5 deaths / 1,000 · ${l('SH.DYN.MORT').year}</span></div>
      <div class="stat"><span class="num">${pct(l('SI.POV.DDAY').value, 1)}</span><span class="label">Poverty headcount · ${l('SI.POV.DDAY').year}</span></div>
      <div class="stat"><span class="num">${fixed(l('SI.POV.GINI').value, 1)}</span><span class="label">Gini index · ${l('SI.POV.GINI').year}</span></div>
    </div>
    ${panel('Life expectancy', 'Life expectancy at birth, in years — the great human transformation of modern Brazil.',
      `<div class="chart" id="life-chart"></div><p class="panel-note">${fixed(life.values[0], 1)} years in 1960 → ${fixed(l('SP.DYN.LE00.IN').value, 2)} in ${l('SP.DYN.LE00.IN').year}.</p>`,
      legend([['Life expectancy', C.green]]))}
    ${panel('Child mortality in retreat', 'Deaths before age five per 1,000 live births on a logarithmic axis: a public-health revolution.',
      `<div class="chart" id="child-chart"></div>`, legend([['Under-5 mortality', C.red]]))}
    ${panel('Poverty and inequality, together', 'Two scales, one frame: $2.15/day poverty headcount on the left, Gini index on the right. Both series begin in the 1980s.',
      `<div class="chart" id="poverty-chart"></div><p class="panel-note">Poverty fell sharply; inequality barely moved. Hover for both values in the same year.</p>`,
      legend([['Poverty %', C.gold], ['Gini index', C.violet]]))}
    <div class="grid-2">
      ${panel('Going to school', 'Gross secondary enrollment, percent — near-universal participation, reached late but decisively.',
        `<div class="chart" id="school-chart"></div>`, legend([['Enrollment %', C.blue]]))}
      ${panel('Coming online', 'Individuals using the internet, percent of population: from zero to more than four in five Brazilians.',
        `<div class="chart" id="internet-chart"></div>`, legend([['Internet users %', C.cyan]]))}
    </div>
  `;
  lineChart(root.querySelector('#life-chart'), life, { years, height: 270, aria: 'Life expectancy at birth' });
  lineChart(root.querySelector('#child-chart'), child, { years, height: 250, scale: 'log', aria: 'Under-five mortality, logarithmic' });
  dualLineChart(root.querySelector('#poverty-chart'), poverty, gini, {
    years, height: 280, leftLabel: 'Poverty %', rightLabel: 'Gini',
    left: { domain: [0, 40] }, right: { domain: [40, 70] }, aria: 'Poverty and Gini on separate axes',
  });
  lineChart(root.querySelector('#school-chart'), school, { years, height: 240, aria: 'Secondary school enrollment' });
  lineChart(root.querySelector('#internet-chart'), internet, { years, height: 240, aria: 'Internet adoption' });
  return () => {};
}
