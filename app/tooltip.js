// One shared tooltip for every chart. It is a plain DOM node, never a network resource.
let tip = null;

export const tooltip = {
  show(html, x, y) {
    if (!tip) tip = document.getElementById('tooltip') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'tooltip', className: 'tooltip' }));
    tip.innerHTML = html;
    tip.classList.add('on');
    const rect = tip.getBoundingClientRect();
    const px = Math.min(Math.max(x, rect.width / 2 + 8), window.innerWidth - rect.width / 2 - 8);
    const py = y - 14 < rect.height + 8 ? y + rect.height + 26 : y - 14;
    tip.style.left = `${px}px`;
    tip.style.top = `${Math.min(Math.max(py, rect.height + 8), window.innerHeight - 8)}px`;
  },
  hide() {
    if (tip) tip.classList.remove('on');
  },
};
