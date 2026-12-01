// Busca texto partido letra por letra o tablas recortadas: celdas y bloques más angostos que su palabra más larga.
// Las palabras se pueden cortar después de "-" o "_"; los recortes intencionales con "…" no cuentan.
export const textFit = () => {
  const cv = document.createElement('canvas').getContext('2d'), bad = [];
  document.querySelectorAll('#step, #check, #lede, #learn, #dots, .side').forEach(root => root.querySelectorAll('th, td, li, p, h2, h3, h4, b, summary, label span, .chip, .met').forEach(el => {
    const t = (el.innerText || '').trim();
    if (!t || el.offsetParent === null || el.closest('.progc') || getComputedStyle(el).textOverflow === 'ellipsis') return;
    const cs = getComputedStyle(el); cv.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const w = el.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const words = t.split(/\s+|(?<=[-_])/).filter(x => x.length <= 22);
    const longest = words.length ? Math.max(...words.map(x => cv.measureText(x).width)) : 0;
    const over = el.scrollWidth > el.clientWidth + 1 && cs.overflowX === 'visible';
    if ((longest > w + 2 && longest < 400) || over) bad.push(`${el.tagName.toLowerCase()} "${t.slice(0, 30)}"`);
  }));
  document.querySelectorAll('.tbl').forEach(t => { if (!t.querySelector('.simmx') && t.offsetParent !== null && t.scrollWidth > t.clientWidth + 1) bad.push(`tabla recortada "${t.innerText.slice(0, 30)}"`); });
  if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('la página se desborda a lo ancho');
  return bad;
};
