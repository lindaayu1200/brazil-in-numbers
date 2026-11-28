// Overview: the cover. Animated headline numbers, a featured multi-line chart, chapter cards.
import { INDICATORS, META, latestOf } from '../data.js';
import { lineChart, C, chartLegend } from '../charts.js';
import { compactNum, money, fixed } from '../format.js';
import { animateStats, legend } from './common.js';

const indexed = (code, color, label) => {
  const s = INDICATORS[code];
  const base = s.values.find((v) => v !== null && v > 0);
  return { label, unit: 'index', color, years: s.years, values: s.values.map((v) => v === null ? null : Math.round(v / base * 1000) / 10) };
};

export function renderOverview(root) {
  const pop = latestOf('SP.POP.TOTL'), gdp = latestOf('NY.GDP.MKTP.CD');
  const life = latestOf('SP.DYN.LE00.IN'), gini = latestOf('SI.POV.GINI');
  root.innerHTML = `
    <section class="hero">
      <div>
        <p class="eyebrow">Brazil, counted in motion · 1960—2025</p>
        <h1>A country<br><span class="accent">in numbers.</span></h1>
        <p class="lead">Brasil em Números is a portrait of a nation told only by what it has measured: 212.8 million people, the world's eighth-largest economy, a lifespan that gained more than two decades. No commentary dressed as data — just sixty-six years, made visible.</p>
        <div class="hero-actions"><a class="btn" href="#/population">Enter the archive →</a><a class="btn ghost" href="#/compare">Build a comparison</a></div>
      </div>
      <div class="hero-stats">
        <div class="stat"><span class="num" data-count="pop" data-count-target="${pop.value}">0</span><span class="label">People · population</span><span class="year">${pop.year} · World Bank</span></div>
        <div class="stat"><span class="num" data-count="money" data-count-target="${gdp.value}">$0</span><span class="label">GDP · current US dollars</span><span class="year">${gdp.year} · 8th largest economy</span></div>
        <div class="stat"><span class="num" data-count="life" data-count-target="${life.value}">0 y</span><span class="label">Life expectancy at birth</span><span class="year">${life.year} · years</span></div>
        <div class="stat"><span class="num" data-count="gini" data-count-target="${gini.value}">0</span><span class="label">Gini index · inequality</span><span class="year">${gini.year} · 0–100 scale</span></div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head"><div><h3>Three curves, one country</h3><p>Income per person, longevity and school enrolment, each rebased to 1960 = 100. Logarithmic scale keeps the very different trajectories legible together.</p></div>
      ${legend([['GDP per capita', C.gold], ['Life expectancy', C.green], ['Secondary enrolment', C.blue]])}</div>
      <div class="chart" id="overview-featured"></div>
      <p class="panel-note">Hover to read any year. The raw values behind these lines are on the Economy and Society pages; the index is a lens, not a level.</p>
    </section>

    <div class="section-head"><div><p class="eyebrow green">Choose a lens</p><h2>Seven ways through the data</h2></div><p>Every chapter stands on its own, with real observations, hover details and controls that actually change the view.</p></div>
    <div class="grid-3">
      <a class="section-card" href="#/population"><span class="num">01 / PEOPLE</span><h3>Population</h3><p>Growth, births, deaths and the great demographic turn. Scrub through 66 years.</p><span class="go">Open chapter →</span></a>
      <a class="section-card" href="#/economy"><span class="num">02 / MONEY</span><h3>Economy</h3><p>GDP, income, boom and bust, hyperinflation, unemployment — told without flinching.</p><span class="go">Open chapter →</span></a>
      <a class="section-card" href="#/society"><span class="num">03 / LIVES</span><h3>Society</h3><p>Longevity, child survival, poverty, inequality, schooling and a very late, very fast internet.</p><span class="go">Open chapter →</span></a>
      <a class="section-card" href="#/environment"><span class="num">04 / LAND</span><h3>Environment</h3><p>Carbon per person, forest cover and energy use: the physical account of a continental economy.</p><span class="go">Open chapter →</span></a>
      <a class="section-card" href="#/regions"><span class="num">05 / PLACES</span><h3>Regions</h3><p>All 27 federative units, real 2022 census counts, grouped by region and sortable.</p><span class="go">Open chapter →</span></a>
      <a class="section-card" href="#/sources"><span class="num">06 / METHOD</span><h3>Sources</h3><p>All indicators, World Bank codes, latest values and the API's own last-updated date.</p><span class="go">Open chapter →</span></a>
    </div>

    <p class="callout">The seventh lens is yours: <a href="#/compare" style="color:var(--gold)">Compare</a> lets you pair any two of ${Object.keys(INDICATORS).length} indicators, switch chart type and choose the years.</p>
    <p class="tiny dim">World Bank API last updated ${META.apiLastUpdated} · data baked into the site · no runtime network requests.</p>`;

  animateStats(root);
  lineChart(root.querySelector('#overview-featured'), [
    indexed('NY.GDP.PCAP.CD', C.gold, 'GDP per capita'),
    indexed('SP.DYN.LE00.IN', C.green, 'Life expectancy'),
    indexed('SE.SEC.ENRR', C.blue, 'Secondary enrolment'),
  ], { years: INDICATORS['SP.POP.TOTL'].years, scale: 'log', height: 300, aria: 'Indexed GDP per capita, life expectancy and secondary enrolment, 1960 to 2025' });
  return () => {};
}
