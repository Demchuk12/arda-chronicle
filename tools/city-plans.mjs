// Original cutaway plan of Moria in atlas coordinates. Rebuild with node tools/city-plans.mjs.
import { writeFileSync } from 'node:fs';

const pi = Math.PI;
const point = (x, y) => x.toFixed(1) + ' ' + y.toFixed(1);
const path = (d, fill, stroke = 'none', width = 1, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
const circle = (r, fill, stroke = 'none', width = 1, extra = '') =>
  `<circle r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
const group = (x, y, a, children, scale = 1) =>
  `<g transform="translate(${point(x, y)}) rotate(${((a * 180) / pi).toFixed(1)}) scale(${scale.toFixed(2)})">${children}</g>`;
const use = (id, x, y, a = 0, scale = 1) => group(x, y, a, `<use href="#${id}"/>`, scale);
const defs = `<defs>
<linearGradient id="basalt" x2=".6" y2="1"><stop stop-color="#555b60"/><stop offset="1" stop-color="#171b21"/></linearGradient>
<g id="column"><path d="M-6 3L6-4 16 12 6 17Z" fill="#080a0f" opacity=".7"/><rect x="-6" y="-6" width="12" height="12" fill="#565961" stroke="#a6a496"/><path d="M-5-5H5L-5 5Z" fill="#888e8b"/><rect x="-3" y="-3" width="6" height="6" fill="#34363b"/></g>
</defs>`;
function save(name, title, art) {
  writeFileSync(
    `public/settlements/${name}-plan.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-250 -250 500 500" stroke-linejoin="round" stroke-linecap="round">
<title>${title} · художня реконструкція</title>
${defs}
${art}
</svg>\n`,
  );
}
function moria() {
  let art = '';
  const tunnels = 'M-225 5H224M-130-87V106M130-100V98M-130-86H126M-130 101H130M0-200V197';
  art += path(tunnels, 'none', '#181921', 20) + path(tunnels, 'none', '#a49a80', 11);
  const hall = (x, y, cols, rows) => {
    const w = cols * 19,
      h = rows * 19;
    let room = path(`M${-w / 2} ${-h / 2}h${w}v${h}h-${w}Z`, 'url(#basalt)', '#202129', 12);
    room += path(`M${-w / 2} ${-h / 2}h${w}v${h}h-${w}Z`, 'none', '#b1a58b', 4);
    room += path(`M${-w / 2} 0h${w} M0 ${-h / 2}v${h}`, 'none', '#958a75', 7);
    for (let i = 1; i < cols; i++)
      for (let j = 1; j < rows; j++) {
        if (i === cols / 2 || j === rows / 2) continue;
        room += use('column', 19 * i - w / 2, 19 * j - h / 2, 0, 0.76);
      }
    return group(x, y, 0, room);
  };
  art += hall(0, 0, 8, 10) + hall(0, -157, 6, 4) + hall(0, 153, 4, 4);
  for (const x of [-130, 130]) art += hall(x, -87, 4, 4) + hall(x, 101, 4, 4) + hall(x, 5, 2, 2);
  art += path(
    'M178-81L196-37 182-14 198 46 183 76 177 41 169 18 173-21 165-50Z',
    '#090b13',
    '#635957',
    4,
  );
  art +=
    path('M153 5H218', 'none', '#e0d3b5', 5) +
    path('M-238 32L-238-19 -211-40 -185-18V32Z', '#1a1f29', '#bfb599', 5) +
    path('M-225 32V-11L-211-22 -198-11V32Z', '#080b0f', '#8b969d', 3);
  art += group(
    0,
    0,
    pi / 4,
    circle(17, '#171b23', '#dab870', 3) + path('M0-14L4-4 14 0 4 4 0 14-4 4-14 0-4-4Z', '#f0d08e'),
  );
  return group(0, 0, -0.22, art);
}
save('moria', 'Морія', moria());
