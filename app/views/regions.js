// Regions: 27 federative units, IBGE census 2022, sortable and filterable.
import { UNITS, REGIONS } from '../regions.js';
import { barChart, C } from '../charts.js';
import { head, panel, legend } from './common.js';
import { int, pct } from '../format.js';

const UF = { 'Rondônia':'RO','Acre':'AC','Amazonas':'AM','Roraima':'RR','Pará':'PA','Amapá':'AP','Tocantins':'TO','Maranhão':'MA','Piauí':'PI','Ceará':'CE','Rio Grande do Norte':'RN','Paraíba':'PB','Pernambuco':'PE','Alagoas':'AL','Sergipe':'SE','Bahia':'BA','Mato Grosso':'MT','Mato Grosso do Sul':'MS','Goiás':'GO','Distrito Federal':'DF','Minas Gerais':'MG','Espírito Santo':'ES','Rio de Janeiro':'RJ','São Paulo':'SP','Paraná':'PR','Santa Catarina':'SC','Rio Grande do Sul':'RS' };
const TOTAL = UNITS.reduce((s, u) => s + u.population, 0);
const TOTALS = REGIONS.map((r) => UNITS.filter((u) => u.region === r).reduce((s, u) => s + u.population, 0));

export function renderRegions(root) {
  let key = 'population', dir = -1, filter = 'All';
  const visible = () => UNITS.filter((u) => filter === 'All' || u.region === filter)
    .sort((a, b) => dir * (typeof a[key] === 'number' ? a[key] - b[key] : String(a[key]).localeCompare(String(b[key]))));

  root.innerHTML = `
    ${head('05 — Places', 'One country, five regions', 'Brazil’s 27 federative units range from São Paulo’s 44 million residents to Roraima’s 637 thousand. Real 2022 census figures, grouped by macro-region and sortable by any column.')}
    ${panel('Population by region', 'IBGE Census 2022, residents on 1 August 2022. Hover a bar for the exact count.',
      `<div class="chart" id="region-chart"></div><p class="panel-note">The Southeast alone holds ${pct(TOTALS[REGIONS.indexOf('Southeast')] / TOTAL * 100, 1)} of the national population.</p>`, legend([['Residents', C.green]]))}
    <section class="panel"><div class="panel-head"><div><h3>All 27 federative units</h3><p>Click a heading to sort; use the chips to filter. Census residents, not estimates.</p></div>
    <div>${['All', ...REGIONS].map((r) => `<button class="btn ghost btn-chip" data-filter="${r}" type="button" style="padding:6px 9px;margin:2px">${r}</button>`).join('')}</div></div>
    <div class="table-wrap"><table><thead><tr><th class="sortable" data-key="name">Federative unit</th><th class="sortable" data-key="capital">Capital</th><th class="sortable" data-key="region">Region</th><th class="sortable num" data-key="population">Population</th><th class="num">Share</th></tr></thead><tbody id="region-rows"></tbody></table></div>
    <p class="panel-note">Source: IBGE SIDRA table 9605, variable 93, total resident population, 2022 census. Capitals and macro-regions use IBGE’s standard classification.</p></section>`;

  const draw = () => {
    const rows = visible(), max = Math.max(...UNITS.map((u) => u.population));
    root.querySelector('#region-rows').innerHTML = REGIONS.map((region) => {
      const group = rows.filter((u) => u.region === region);
      if (!group.length) return '';
      return `<tr class="group-row"><td colspan="5">${region} · ${group.length} units · ${int(group.reduce((s, u) => s + u.population, 0))} residents</td></tr>` + group.map((u) =>
        `<tr><td><b>${UF[u.name]}</b> &nbsp;${u.name}</td><td>${u.capital}</td><td><span class="chip">${u.region}</span></td><td class="num">${int(u.population)}</td><td class="num"><span class="bar-inline" style="width:${Math.max(3, u.population / max * 55).toFixed(0)}px"></span>${pct(u.population / TOTAL * 100, 2)}</td></tr>`).join('');
    }).join('');
    root.querySelectorAll('th.sortable').forEach((th) => th.classList.toggle('sorted', th.dataset.key === key));
    root.querySelectorAll('.btn-chip').forEach((b) => b.classList.toggle('on', b.dataset.filter === filter));
  };
  for (const th of root.querySelectorAll('th.sortable')) th.addEventListener('click', () => {
    const k = th.dataset.key;
    dir = k === key ? -dir : (k === 'population' ? -1 : 1);
    key = k; draw();
  });
  for (const b of root.querySelectorAll('.btn-chip')) b.addEventListener('click', () => { filter = b.dataset.filter; draw(); });
  draw();
  barChart(root.querySelector('#region-chart'), { years: REGIONS, values: TOTALS, label: 'Residents', unit: 'people', color: C.green }, { height: 270, barWidth: .58, title: 'Residents', aria: 'Population of Brazil’s five regions, 2022 census' });
  return () => {};
}
