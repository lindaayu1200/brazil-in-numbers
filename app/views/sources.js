// Sources: methodology, all indicators, their World Bank codes and latest values.
import { ALL, META, latestOf } from '../data.js';
import { head, panel } from './common.js';
import { int, pct, fixed, money } from '../format.js';

const show = (s) => {
  const { value, year } = latestOf(s.code);
  if (value === null) return `no data (${year})`;
  if (s.unit === 'US$') return `${money(value)} · ${year}`;
  if (s.unit === 'people') return `${int(value)} · ${year}`;
  if (s.unit.startsWith('%')) return `${pct(value, 2)} · ${year}`;
  return `${fixed(value, 2)} ${s.unit} · ${year}`;
};

export function renderSources(root) {
  root.innerHTML = `
    ${head('07 — Method', 'Where the numbers come from', 'Nothing here was invented, rounded to a narrative, or fetched while you browse. Each series was downloaded once from the World Bank’s public API as a JSON observation list for Brazil, then baked into this static site.')}
    ${panel('The data contract', `<div class="grid-2">
      <div><h3>World Bank API</h3><p class="small muted">Twenty indicators for BRA, annual observations 1960–2025 where reported. Integers are kept as returned; other values are rounded to two decimals. Missing years stay null — never interpolated.</p>
      <p class="small"><b>API last updated:</b> <span style="color:var(--gold)">${META.apiLastUpdated}</span><br><b>Baked:</b> ${META.fetched}<br><b>Endpoint shape:</b> api.worldbank.org/v2/country/BRA/indicator/{code}?format=json&amp;per_page=100</p></div>
      <div><h3>IBGE Census 2022</h3><p class="small muted">The regional table uses the 27 federative units from the Brazilian Institute of Geography and Statistics, Censo Demográfico 2022, SIDRA table 9605, variable 93, total resident population (reference date 1 August 2022). Capital and macro-region follow IBGE’s standard classification.</p>
      <p class="small"><b>Census total:</b> <span style="color:var(--gold)">${int(203080756)} residents</span><br><b>World Bank 2025 population:</b> ${int(META.latest.population.value)}</p></div></div>`, '')}
    ${panel('All ' + ALL.length + ' indicators', 'The complete register: World Bank code, series name, unit and latest available observation.',
      `<div class="source-list">${ALL.map((s) => `<div class="source-item"><div class="code">${s.code}</div><div class="name">${s.name}</div><div class="val">${show(s)}</div><div class="tiny dim">${s.source} · ${s.unit}</div></div>`).join('')}</div>`)}
    ${panel('How the charts are built', `<div class="grid-2">
      <div><h3>Honest axes</h3><p class="small muted">Linear where the level matters. Logarithmic where a long tail would flatten everything else (GDP index, child mortality). Signed-logarithmic for inflation, which peaked near 3,000% in 1990. Dual axes are labelled on both sides.</p></div>
      <div><h3>No runtime requests</h3><p class="small muted">Plain HTML, CSS and ES modules. The chart engine is hand-written SVG. There are no third-party scripts, fonts, images, APIs or analytics loaded over the network. Data lives in app/data.js and app/regions.js.</p></div></div>`, '')}
    <p class="callout">Every number is a historical observation, not a forecast. Where an indicator stops before 2025, the chart stops too — and the latest-value year says so.</p>`;
  return () => {};
}
