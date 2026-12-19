// Original schematic town plans in atlas coordinates. Rebuild with node tools/city-plans.mjs.
import { writeFileSync } from 'node:fs';

const pi = Math.PI;
const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const point = (x, y) => x.toFixed(1) + ' ' + y.toFixed(1);
let seed;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const path = (d, fill, stroke = 'none', width = 1, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
const circle = (r, fill, stroke = 'none', width = 1, extra = '') =>
  `<circle r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
const group = (x, y, a, children, scale = 1) =>
  `<g transform="translate(${point(x, y)}) rotate(${((a * 180) / pi).toFixed(1)}) scale(${scale.toFixed(2)})">${children}</g>`;
const use = (id, x, y, a = 0, scale = 1) => group(x, y, a, `<use href="#${id}"/>`, scale);
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f((i * 2 * pi) / n, i)).join('\n');
const dot = (x, y, r, color) => group(x, y, 0, circle(r, color));
const defs = `<defs>
<radialGradient id="hill" cx=".36" cy=".28" r=".72"><stop stop-color="#c5bd68"/><stop offset=".66" stop-color="#879248"/><stop offset="1" stop-color="#49522e"/></radialGradient>
<linearGradient id="stone" x2=".55" y2="1"><stop stop-color="#f7f0d6"/><stop offset="1" stop-color="#928c7c"/></linearGradient>
<linearGradient id="basalt" x2=".6" y2="1"><stop stop-color="#555b60"/><stop offset="1" stop-color="#171b21"/></linearGradient>
<g id="tree"><circle cx="3" cy="4" r="5" fill="#1c2118" opacity=".48"/><circle r="5" fill="#344827"/><circle cx="-1" cy="-1" r="4" fill="#526c35"/><circle cx="-2" cy="-2" r="2.5" fill="#91a050"/></g>
<g id="tower"><circle cx="3" cy="5" r="9" fill="#161c23" opacity=".6"/><circle r="8" fill="#675e52" stroke="#393631" stroke-width="1.5"/><circle r="6.7" fill="#89837a" stroke="#f4ecd3" stroke-width="2.4" stroke-dasharray="4 1"/><circle r="3" fill="#48484a"/></g>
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
const palettes = [
  ['#572f20', '#c17842', '#85432a', '#ffc887'],
  ['#52412e', '#c6a469', '#8f693c', '#eed397'],
  ['#414349', '#98a3aa', '#54616e', '#d9e4dd'],
  ['#392a1b', '#f1c14f', '#b37221', '#ffeb95'],
];
function roof(x, y, a, scale, palette) {
  const [wall, lit, dark, trim] = palettes[palette];
  return group(
    x,
    y,
    a,
    path('M-9-4H13V10H-9Z', '#241f1c99') +
      path('M-11-6H11V7H-11Z', wall, wall, 1.5) +
      path('M-11-6H11V0H-11Z', lit) +
      path('M-11 0H11V5H-11Z', dark) +
      path('M-12 0H12', 'none', trim, 1.3) +
      path('M6-4h2v3H6Z', wall),
    scale,
  );
}
function belt(radius, count, size, style, skip = () => false) {
  return repeat(count, (a, i) => {
    if (skip(a, i)) return '';
    const r = radius + (random() - 0.5) * size * 8;
    if (random() < 0.13) return use('tree', ...polar(r, a), 0, size * 1.22);
    return roof(
      ...polar(r, a),
      a + pi / 2 + (random() - 0.5) * 0.34,
      size * (0.63 + 0.38 * random()),
      style ?? i % 2,
    );
  });
}
function orchard(r, n) {
  return repeat(n, (a) => use('tree', ...polar(r + random() * 8, a), 0, 0.55 + 0.7 * random()));
}
function ring(r, w = 5) {
  return (
    group(3, 5, 0, circle(r, 'none', '#282627a8', w + 3)) +
    circle(r, 'none', '#564e43', w + 2) +
    circle(r, 'none', '#f1e6cc', w) +
    circle(r, 'none', '#a09886', w * 0.52, 'stroke-dasharray="2 4"')
  );
}
function edoras() {
  seed = 750;
  const outline =
    'M-12-210L63-198 127-153 177-81 193 2 178 97 110 168 25 201 -65 192 -137 151 -192 71 -198-22 -166-117 -106-177Z';
  let art =
    group(5, 8, 0, path(outline, '#25221799', '#27221680', 12)) + path(outline, 'url(#hill)');
  const road =
    'M0 223Q-30 130 6 74T1-58 M-168-81Q-73-73 0 42Q86-44 177-18 M-119 126Q-62 147 -10 126T110 124';
  art += path(road, 'none', '#635338', 13) + path(road, 'none', '#d8bc80', 9);
  art += path(
    'M-167-16Q-145-157-22-163T162-23Q186 111 57 161T-167-16Z M-132-22Q-106-133-22-127T132-16Q151 113 24 132T-132-22Z M-76-8Q-62-85 2-80T79-2Q80 87 10 79T-76-8Z',
    'none',
    '#d4b47b',
    5,
  );
  art += path(
    'M-119 107L-35 28 M-32-40L-89-146 M33-39L95-154 M37 34L128 116',
    'none',
    '#d4b47b',
    5,
  );
  const gap = (a) => Math.abs(a - 1.66) < 0.14 || Math.abs(a - 3.62) < 0.1 || a > 6.05 || a < 0.1;
  art += repeat(54, (a) => use('tree', ...polar(138 + random() * 38, a), 0, 0.5 + random() * 0.42));
  art +=
    orchard(181, 60) +
    belt(155, 36, 1.02, null, gap) +
    belt(112, 26, 1, null, gap) +
    belt(92, 27, 0.76, null, gap) +
    belt(60, 13, 0.95, 1, (a) => Math.abs(a - 1.56) < 0.4);
  art +=
    path(outline, 'none', '#472c1b', 9) +
    path(outline, 'none', '#c09557', 5, 'stroke-dasharray="2 2"');
  art += path('M-13 207L9 206', 'none', '#c2a369', 15);
  for (const x of [-19, 15]) art += roof(x, 201, pi / 2, 0.98, 1);
  art += group(
    0,
    -7,
    0,
    circle(45, '#a58a56', '#e7ce94', 4) + path('M-26 23H25V45H-26Z', '#e5cd93', '#815c29', 2),
  );
  art += roof(0, -5, pi / 2, 2.9, 3) + roof(0, 9, 0, 2.6, 3) + roof(0, -20, 0, 2.1, 3);
  art += path('M0-42V28', 'none', '#ffef98', 3);
  return group(0, 0, -0.31, art);
}
function minas() {
  seed = 944;
  let art = group(6, 10, 0, circle(220, '#171b2199'));
  for (let i = 0; i < 7; i++) {
    const r = 215 - i * 30;
    const gate = i === 0 ? 0 : i % 2 ? 1.14 : -1.14;
    let tier = circle(r, 'url(#stone)') + circle(r - 12, 'none', '#e8d9b9', 8);
    if (i < 6) {
      tier += belt(
        r - 21,
        Math.floor((r - 21) * 0.3),
        0.78,
        2,
        (a) => Math.cos(a - gate) > 0.979 || Math.cos(a) > 0.985,
      );
      tier += group(0, 0, gate, path(`M${r - 31} 0h33`, 'none', '#f9e7c2', 8));
    }
    if (i < 6) {
      tier += repeat(17 - i, (a, j) => {
        if (Math.cos(a - gate) > 0.97 || Math.cos(a) > 0.965) return '';
        const angle = a + i * 0.1;
        return group(
          0,
          0,
          angle,
          path(`M${r - 26} 0h20`, 'none', '#88785b', 1.2) +
            roof(r - 9, 3, pi / 2, 0.42, j % 4 === 0 ? 1 : 2),
        );
      });
    }
    tier += ring(r, 5) + repeat(16 - i * 2, (a) => use('tower', ...polar(r, a), 0, 0.78));
    tier += group(
      0,
      0,
      gate,
      path(`M${r - 8} 0h13`, 'none', '#4a4039', 7) + use('tower', r, 11) + use('tower', r, -11),
    );
    art += group(-i * 7, 0, 0, tier);
  }
  art += path('M-35-12L211-4 156 12-35 18Z', '#5d5f65') + path('M-38-14L211-4-32 2Z', '#fff6de');
  art += group(
    -45,
    0,
    0,
    circle(22, '#e0dac7', '#716b5a', 2) +
      path('M-9 10L-9-33 0-49 10-34 11 10Z', '#faf6e8', '#726e68', 2) +
      path('M0-46L10-34 11 10 0 7Z', '#adb2b2'),
  );
  return group(0, 0, 0.07, art);
}
function isengard() {
  seed = 81;
  let art = circle(211, 'url(#basalt)') + circle(190, '#797555', '#25261e', 12);
  for (const r of [60, 135, 176]) art += circle(r, 'none', '#b9ad89', 5);
  art += repeat(8, (a) =>
    group(
      0,
      0,
      a,
      path('M20 0H197', 'none', '#4a4536', 12) + path('M20 0H196', 'none', '#ccb791', 7),
    ),
  );
  art +=
    belt(155, 48, 0.74, 2, (_, i) => i % 6 === 0) + belt(116, 40, 0.69, 2, (_, i) => i % 5 === 0);
  art += repeat(8, (a) => group(0, 0, a + 0.393, circleAtPit()));
  art +=
    ring(204, 10) +
    circle(211, 'none', '#26292b', 4) +
    repeat(32, (a) => use('tower', ...polar(204, a), 0, 0.85));
  art +=
    path('M0 181V228', 'none', '#b9a680', 18) +
    use('tower', 16, 204, 0, 1.6) +
    use('tower', -16, 204, 0, 1.6);
  art += circle(49, '#404043', '#a3a299', 3) + path('M-29 17L28-22 92 83 56 95Z', '#11161aaa');
  art += path(
    'M-33 23L-42-76-24-48-14-102 1-58 21-96 26-45 45-68 32 24 0 43Z',
    '#17181d',
    '#a7a89e',
    3,
  );
  art += path(
    'M-38-64L-24-42-17 26-30 18ZM-13-92L0-49 0 37-10 28ZM22-76L25-39 18 23 14-14Z',
    '#646977',
  );
  return art;
}
function circleAtPit() {
  return group(
    84,
    0,
    0,
    circle(14, '#292627', '#999386', 4) + circle(9, 'none', '#c38445', 2, 'stroke-dasharray="6 6"'),
  );
}
function moria() {
  seed = 352;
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
save('edoras', 'Едорас', edoras());
save('minas-tirith', 'Мінас-Тіріт', minas());
save('isengard', 'Ізенґард', isengard());
save('moria', 'Морія', moria());
