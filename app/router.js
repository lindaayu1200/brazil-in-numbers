// Hash router: a rendering function for each visible navigation link.
import { stopCharts } from './charts.js';
import { renderOverview } from './views/overview.js';
import { renderPopulation } from './views/population.js';
import { renderEconomy } from './views/economy.js';
import { renderSociety } from './views/society.js';
import { renderEnvironment } from './views/environment.js';
import { renderRegions } from './views/regions.js';
import { renderCompare } from './views/compare.js';
import { renderSources } from './views/sources.js';

const routes = {
  'overview': renderOverview,
  'population': renderPopulation,
  'economy': renderEconomy,
  'society': renderSociety,
  'environment': renderEnvironment,
  'regions': renderRegions,
  'compare': renderCompare,
  'sources': renderSources,
};
const app = document.getElementById('app');

function navigate() {
  stopCharts();
  const raw = (location.hash || '#/').replace(/^#\/?/, '').split('?')[0].toLowerCase();
  const name = raw === '' || raw === '/' ? 'overview' : raw;
  const view = routes[name] || renderOverview;
  app.innerHTML = '';
  document.querySelectorAll('.nav a').forEach((a) => {
    const target = a.getAttribute('href').replace(/^#\/?/, '');
    const active = target === name || (name === 'overview' && target === '');
    a.classList.toggle('active', active);
    if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  view(app);
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', navigate);
navigate();
let resizeTimer;
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(navigate, 250); });
