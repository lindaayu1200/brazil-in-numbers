// Environment: carbon, forests, energy — each with hover tooltips.
import { INDICATORS, latestOf } from '../data.js';
import { lineChart, C } from '../charts.js';
import { head, series, panel, legend } from './common.js';
import { fixed, pct, int } from '../format.js';

export function renderEnvironment(root) {
  const years = INDICATORS['SP.POP.TOTL'].years;
  const co2 = series('EN.GHG.CO2.PC.CE.AR5', C.red, { area: true, areaOpacity: .1 });
  const forest = series('AG.LND.FRST.ZS', C.green, { area: true, areaOpacity: .1 });
  const energy = series('EG.USE.PCAP.KG.OE', C.gold);
  const migration = series('SM.POP.NETM', C.blue);
  const l = (c) => latestOf(c);

  root.innerHTML = `
    ${head('04 — Land', 'A continental balance sheet', 'Brazil holds one of the largest forest estates on Earth and one of the world’s biggest economies. The tension between those facts is visible in three annual series.')}
    <div class="stat-strip">
      <div class="stat"><span class="num">${fixed(l('EN.GHG.CO2.PC.CE.AR5').value, 2)} t</span><span class="label">CO2 per person · ${l('EN.GHG.CO2.PC.CE.AR5').year}</span></div>
      <div class="stat"><span class="num">${pct(l('AG.LND.FRST.ZS').value, 1)}</span><span class="label">Forest cover · ${l('AG.LND.FRST.ZS').year}</span></div>
      <div class="stat"><span class="num">${int(l('EG.USE.PCAP.KG.OE').value)}</span><span class="label">kg oil eq. per person · ${l('EG.USE.PCAP.KG.OE').year}</span></div>
      <div class="stat"><span class="num">${int(l('SM.POP.NETM').value)}</span><span class="label">Net migration · ${l('SM.POP.NETM').year}</span></div>
    </div>
    ${panel('Carbon per inhabitant', 'CO2 emissions excluding land-use change, tonnes of CO2 equivalent per capita. Low by rich-country standards, and not static.',
      `<div class="chart" id="co2-chart"></div><p class="panel-note">Hover for the exact annual value. The World Bank series uses the AR5 greenhouse-gas accounting method.</p>`, legend([['CO2 per capita', C.red]]))}
    ${panel('The forest, measured', 'Forest area as a share of land area. Brazil’s forest frontier is both a national asset and a global climate question.',
      `<div class="chart" id="forest-chart"></div><p class="panel-note">${pct(l('AG.LND.FRST.ZS').value, 2)} coverage in ${l('AG.LND.FRST.ZS').year}. Hover for any year.</p>`, legend([['Forest area %', C.green]]))}
    ${panel('Energy per person', 'Energy use in kilograms of oil equivalent per capita. A rough proxy for the physical intensity of ordinary life.',
      `<div class="chart" id="energy-chart"></div>`, legend([['Energy use', C.gold]]))}
    ${panel('Net migration', 'People entering minus people leaving, per year. Brazil was a country of immigration for most of the record; recently the balance has turned negative.',
      `<div class="chart" id="migration-chart"></div><p class="panel-note">Negative values are drawn below the zero line. Hover for the yearly net figure.</p>`, legend([['Net migration', C.blue]]))}
  `;
  lineChart(root.querySelector('#co2-chart'), co2, { years, height: 270, aria: 'Carbon dioxide emissions per capita' });
  lineChart(root.querySelector('#forest-chart'), forest, { years, height: 270, aria: 'Forest area as a share of land area' });
  lineChart(root.querySelector('#energy-chart'), energy, { years, height: 250, aria: 'Energy use per capita' });
  lineChart(root.querySelector('#migration-chart'), migration, { years, height: 250, aria: 'Net migration per year' });
  return () => {};
}
