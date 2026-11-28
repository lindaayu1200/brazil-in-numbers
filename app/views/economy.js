// Economy: GDP, income, growth with red contraction years, hyperinflation, unemployment.
import { INDICATORS, latestOf } from '../data.js';
import { lineChart, barChart, C } from '../charts.js';
import { head, series, panel, legend } from './common.js';
import { money, pct } from '../format.js';

export function renderEconomy(root) {
  const years = INDICATORS['SP.POP.TOTL'].years;
  const gdp = series('NY.GDP.MKTP.CD', C.gold, { area: true, areaOpacity: .12 });
  const perCapita = series('NY.GDP.PCAP.CD', C.green);
  const growth = series('NY.GDP.MKTP.KD.ZG', C.green);
  const inflation = series('FP.CPI.TOTL.ZG', C.red);
  const unemployment = series('SL.UEM.TOTL.ZS', C.blue);
  const L = (c) => latestOf(c);
  const peak = Math.max(...inflation.values.filter((v) => v !== null));
  const peakYear = inflation.years[inflation.values.indexOf(peak)];
  const band = { from: years.indexOf(1989), to: years.indexOf(1995), label: 'HYPERINFLATION 1989–95' };

  root.innerHTML = `
    ${head('02 — Money', 'Boom, crash, reinvent', 'Brazil is the world’s eighth-largest economy, but the aggregate hides a turbulent history. These series are annual World Bank observations, not smoothed estimates.')}
    <div class="stat-strip">
      <div class="stat"><span class="num">${money(L('NY.GDP.MKTP.CD').value)}</span><span class="label">GDP · ${L('NY.GDP.MKTP.CD').year}</span></div>
      <div class="stat"><span class="num">${money(L('NY.GDP.PCAP.CD').value)}</span><span class="label">Per person · ${L('NY.GDP.PCAP.CD').year}</span></div>
      <div class="stat"><span class="num">${pct(L('NY.GDP.MKTP.KD.ZG').value, 1)}</span><span class="label">Real growth · ${L('NY.GDP.MKTP.KD.ZG').year}</span></div>
      <div class="stat"><span class="num">${pct(L('FP.CPI.TOTL.ZG').value, 1)}</span><span class="label">Inflation · ${L('FP.CPI.TOTL.ZG').year}</span></div>
    </div>
    ${panel('Gross domestic product', 'Current US dollars. Toggle the scale: linear shows the sheer size, logarithmic reveals the rhythm of expansion.',
      `<div class="chart" id="gdp-chart"></div><p class="panel-note">A country that produced ${money(INDICATORS['NY.GDP.MKTP.CD'].values[0], 1)} in 1960 produced ${money(L('NY.GDP.MKTP.CD').value)} in ${L('NY.GDP.MKTP.CD').year}.</p>`,
      `<div class="segmented" id="gdp-scale"><button type="button" class="on" data-scale="linear">Linear</button><button type="button" data-scale="log">Log</button></div>`)}
    ${panel('GDP per person', 'The national account divided among the people who live it. Current US dollars, annual.',
      `<div class="chart" id="pc-chart"></div><p class="panel-note">Hover any year for the exact figure.</p>`, legend([['GDP per capita', C.green]]))}
    ${panel('The years that shrank', 'Real GDP growth, percent. Contraction years are drawn in red: recessions are part of the record, not footnotes.',
      `<div class="chart" id="growth-chart"></div>`, legend([['Expansion', C.green], ['Contraction', C.red]]))}
    ${panel('Inflation and the hyperinflation era', 'Annual consumer-price inflation. The vertical axis is symlogarithmic so the 1990 spike and ordinary years can coexist on one honest chart.',
      `<div class="chart" id="inflation-chart"></div><p class="panel-note">Peak ${pct(peak, 0)} in ${peakYear}. Between 1989 and 1995 inflation devoured savings and planning; the Real Plan of 1994 began the return to stability. Hover for each year's exact rate.</p>`,
      legend([['Inflation', C.red]]))}
    ${panel('Unemployment', 'Share of the labour force without work, from 1991 onward — the series begins where the modern labour survey does.',
      `<div class="chart" id="unemployment-chart"></div>`, legend([['Unemployment', C.blue]]))}
  `;

  const gdpHost = root.querySelector('#gdp-chart');
  const drawGdp = (scale) => lineChart(gdpHost, gdp, { years, scale, height: 290, aria: 'GDP in current US dollars, 1960 to 2025' });
  drawGdp('linear');
  for (const btn of root.querySelectorAll('#gdp-scale button')) btn.addEventListener('click', () => {
    root.querySelectorAll('#gdp-scale button').forEach((b) => b.classList.toggle('on', b === btn));
    drawGdp(btn.dataset.scale);
  });
  lineChart(root.querySelector('#pc-chart'), perCapita, { years, height: 260, aria: 'GDP per capita' });
  barChart(root.querySelector('#growth-chart'), growth, { years, height: 240, color: C.green, negativeColor: C.red, aria: 'GDP growth, negative years in red' });
  lineChart(root.querySelector('#inflation-chart'), inflation, { years, height: 280, scale: 'symlog', bands: [band], aria: 'Annual inflation with hyperinflation era marked' });
  lineChart(root.querySelector('#unemployment-chart'), unemployment, { years, height: 250, aria: 'Unemployment rate' });
  return () => {};
}
