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

// Eriador. Keep the roads aligned with the entry directions in atlas-geography.
function lane(d, width = 8) {
  return path(d, 'none', '#45372899', width + 3) + path(d, 'none', '#ddc494', width);
}
function grove(x, y, n, r) {
  return repeat(n, (a) =>
    use(
      'tree',
      x + r * random() * Math.cos(a),
      y + r * random() * Math.sin(a),
      0,
      0.7 + random() * 1.2,
    ),
  );
}
function row(x, y, angle, n, style, spacing = 25) {
  return group(
    x,
    y,
    angle,
    Array.from({ length: n }, (_, i) =>
      roof(
        i * spacing,
        random() * 5,
        (random() - 0.5) * 0.26,
        0.72 + random() * 0.25,
        style ?? i % 2,
      ),
    ).join(''),
  );
}
function bree() {
  seed = 496;
  const hedge =
    'M-201 1Q-183-152-85-171Q29-222 148-130Q207-92 195-20Q194 144 84 170Q-67 215-155 137Q-198 88-201 1Z';
  let art =
    path(hedge, 'url(#hill)', '#463824', 14) +
    path(hedge, 'none', '#364d27', 10) +
    path(hedge, 'none', '#8c9b4d', 4, 'stroke-dasharray="2 5"');
  for (const [x, y, a] of [
    [-156, -57, -0.8],
    [-50, 152, 0.22],
    [18, -153, -0.21],
    [99, -83, -0.37],
    [149, 69, -1.13],
    [-76, -120, -0.53],
  ]) {
    art += group(
      x,
      y,
      a,
      path('M-23-14H23V14H-23Z', '#866533', '#484f2e', 3) +
        path(
          'M-19-12V12 M-13-12V12 M-7-12V12 M-1-12V12 M5-12V12 M11-12V12 M17-12V12',
          'none',
          '#c8b461',
          3,
        ),
    );
  }
  for (const [x, y] of [
    [-152, 89],
    [82, -131],
    [135, 33],
    [-15, 138],
    [-112, -103],
    [156, -70],
  ]) {
    art += grove(x, y, 28, 24);
  }
  art += lane(
    'M-162 5Q-123-42-74-65T-14-143 M-80-61L-93-11 M-55 4Q-82 72-26 115L61 131 M-62 71L13 44 M50-10Q42-73 11-125 M40-56L109-80 M25 52Q128 79 156-28',
    5,
  );
  art += lane('M-238 11Q-111 3 0 0L229-48', 14) + lane('M-115-208L-40-73 0 0 98 209', 11);
  art +=
    row(-164, -14, -0.06, 5) +
    row(-150, 23, -0.06, 4) +
    row(-115, -63, -0.56, 4) +
    row(-50, 91, -0.45, 3) +
    row(-6, 110, 0.3, 3);
  art +=
    row(72, -39, -0.2, 5) + row(55, 11, -0.2, 4) + row(64, 78, -0.1, 3) + row(89, 111, -0.35, 3);
  art += row(4, -109, 1.04, 3) + row(43, -102, -0.28, 3) + row(-46, -134, 1.04, 3);
  for (const [x, y, a] of [
    [-201, 9, 0],
    [195, -41, -0.2],
    [-92, -166, 1.06],
    [80, 171, 1.1],
  ]) {
    art += group(
      x,
      y,
      a,
      roof(0, -13, 0, 0.87, 0) + roof(0, 13, 0, 0.87, 0) + path('M-3-8V8', 'none', '#644524', 3),
    );
  }
  // Half-buried homes on the hillside and the inn's enclosed stable yard.
  for (const [x, y] of [
    [-93, 63],
    [-110, 87],
    [-88, 111],
    [106, 39],
    [132, 15],
  ]) {
    art += group(
      x,
      y,
      -0.25,
      path('M-14 4Q-9-16 7-9L16 4Z', '#a6ae57', '#465829', 2) +
        path('M-14 4H16', 'none', '#614525', 4) +
        circle(4, '#4c6447', '#d7b664', 1.5),
    );
  }
  art += group(
    -36,
    34,
    -0.08,
    path('M-26-17H25V24H-26Z', '#c7a367', '#5c4128', 2) +
      roof(0, -13, 0, 1.97, 0) +
      roof(-20, 5, pi / 2, 1.36, 0) +
      roof(17, 12, pi / 2, 0.98, 1) +
      circle(4, '#387678', '#ede1b3', 2),
  );
  art +=
    path('M-34 10V-1H-17', 'none', '#4f341c', 2) +
    group(
      -23,
      4,
      0,
      circle(7, '#56351e', '#d7b86a', 1) + path('M-4 3L-1-5 4-1 1 0 1 4Z', '#fff1d0'),
    );
  return art;
}

function pavilion(x, y, a, scale = 1) {
  return group(
    x,
    y,
    a,
    path('M-34 15L-22-6 0-20 23-8 35 14 4 23Z', '#24232888') +
      path('M-34 10Q-17 0 0-25Q12-3 34 10L0 16Z', '#35596b', '#f6e4be', 2) +
      path('M-34 10L0-25V8Z', '#85b9b9') +
      path('M-34 10L0 6 34 10M0 6V-28', 'none', '#ffdf92', 2) +
      dot(0, -28, 2.6, '#ffdb7d'),
    scale,
  );
}
function rivendell() {
  seed = 1697;
  const shelf = 'M-185-13Q-143-196 14-187Q183-202 192-39L132 47 20 85-90 79Z';
  let art =
    group(4, 18, 0, path(shelf, '#383738', '#262a28aa', 8)) +
    path(shelf, 'url(#hill)', '#aeb38b', 6);
  const gorge = 'M203-153Q217-14 99 43T-69 104Q-129 99-160 194';
  art +=
    path(gorge, 'none', '#414449', 53) +
    path(gorge, 'none', '#7a8378', 44) +
    path(gorge, 'none', '#28556c', 29) +
    path(gorge, 'none', '#63aaa9', 17);
  for (const d of [-6, 2, 7])
    art += group(d, 0, 0, path(gorge, 'none', '#cfede8', 1.5, 'stroke-dasharray="14 6 4 8"'));
  art += path('M178-58l35 11-7 25-36-8Z M32 56l10 28-34 7-8-23Z', '#d3eff0aa');
  // Cascades at the head of the ravine and a plunge pool below the bridge.
  art += path(
    'M156-151L164-187 189-198 199-185 222-199 239-177 232-145 216-129 188-130Z',
    'url(#basalt)',
    '#484c43',
    4,
  );
  art += path('M192-174Q186-148 191-113Q201-103 218-115L209-170Z', '#98cfcc', '#487787', 2);
  for (let i = 0; i < 6; i++)
    art += path(`M${192 + i * 3} -169q-4 22 ${i * 1.6} 54`, 'none', '#e9ffff', 1.6);
  art += path(
    'M-174 161Q-209 148-217 176T-182 219Q-135 227-121 188L-134 171-153 177Z',
    '#477774',
    '#40524b',
    5,
  );
  art += path('M-159 153Q-161 179-188 186L-154 199-139 160Z', '#adddda');
  for (const [x, y] of [
    [200, -111],
    [-164, 191],
    [187, -27],
    [25, 75],
  ]) {
    art += repeat(19, () =>
      dot(x + random() * 28 - 14, y + random() * 12 - 6, 1 + random() * 3, '#ecffffbd'),
    );
  }
  art += grove(-204, 160, 16, 17) + grove(-124, 193, 15, 15) + grove(172, -176, 14, 13);
  art += lane('M-194 245Q-128 141-39 19T135-100', 13);
  art += lane(
    'M-163-17Q-101-122 12-135T171-49 M-138 29Q-104-61-30-54T112-32 M-53 30Q39 38 98-4',
    6,
  );
  for (const [x, y] of [
    [-116, -92],
    [-49, -133],
    [19, -155],
    [120, -103],
    [152, -51],
    [-127, 23],
    [52, 5],
    [-74, -38],
    [-67, 55],
    [94, -64],
  ]) {
    art += grove(x, y, 21, 23);
  }
  for (const [x, y, a] of [
    [-135, -42, -0.45],
    [96, -105, 0.25],
    [124, -10, 0.3],
    [-10, 16, 0.05],
    [-80, -91, -0.22],
    [56, -121, 0.25],
  ])
    art += pavilion(x, y, a, 0.74);
  art += group(
    -87,
    94,
    -0.97,
    path('M-57-13Q0-7 57-13V13Q0 7-57 13Z', '#ebdcc2', '#534334', 3) +
      path('M-56 0H56', 'none', '#bb9a6d', 11, 'stroke-dasharray="2 3"') +
      use('tower', -52, -12, 0, 0.57) +
      use('tower', 51, 12, 0, 0.57),
  );
  art += group(
    5,
    -59,
    -0.13,
    circle(54, '#cbc79e', '#fff2cb', 4) +
      circle(41, 'none', '#96784e', 3) +
      pavilion(-39, 2, -0.24, 0.95) +
      pavilion(39, 2, 0.24, 0.95) +
      pavilion(0, -13, 0, 1.46) +
      pavilion(0, 14, 0, 0.9) +
      dot(0, 37, 9, '#427888') +
      dot(-2, 35, 5, '#a9dbd7'),
  );
  return art;
}

function ship(x, y, a, s) {
  return group(
    x,
    y,
    a,
    path('M-5 45Q-32 2 0-40Q30 0-5 45Z', '#16354788') +
      path('M0 39Q-23-2 0-46Q23-2 0 39Z', '#854c26', '#ffd695', 2) +
      path('M-18-19Q0-33 18-19L13 8Q0-1-13 8Z', '#fff6d6', '#c2bdaf', 1) +
      path('M0-27V27M-19-18H19', 'none', '#654d34', 2) +
      path('M0-14L13 19 0 14Z', '#f1f6f7'),
    s,
  );
}
function havens() {
  seed = 511;
  const port =
    'M-141-169Q-2-231 122-150L194-71 198 74Q165 174 56 190L-96 179-156 133-34 71 11 1-32-91Z';
  let art = path(port, 'url(#stone)', '#534f48', 7);
  const basin = 'M-231-119Q-110-194-22-98L16-10-23 93L-100 143-176 144Q-226 118-224 39L-231-119Z';
  art +=
    '<defs><linearGradient id="sea"><stop stop-color="#205776" stop-opacity="0"/><stop offset=".36" stop-color="#205776"/><stop offset="1" stop-color="#317b85"/></linearGradient></defs>';
  art += path(basin, 'url(#sea)');
  for (let i = 0; i < 100; i++) {
    const x = -209 + random() * 148,
      y = -106 + random() * 200;
    art += path(`M${point(x, y)}q6 -3 13 0t9 0`, 'none', '#9cded974', 1.4);
  }
  art += lane('M-184-145L-118-143-28-90 18-9-24 90-100 143-185 145', 13);
  art += lane(
    'M15 0Q95-33 230-74 M43-10Q86-76 74-151 M37 1Q44 107 91 164 M-65 139L60 113 174 58 M87-30Q148-6 140 66',
    7,
  );
  art +=
    row(-63, -143, 0.17, 5, 2) +
    row(-34, -116, 0.26, 4, 2) +
    row(48, 151, 0.03, 3, 2) +
    row(-43, 154, -0.04, 4, 2) +
    row(166, 44, -1.53, 4, 2);
  art += grove(120, 97, 24, 22) + grove(133, -91, 18, 15) + grove(30, -162, 19, 14);
  for (const [x, y, a] of [
    [-42, -98, 2.87],
    [-2, -40, 2.92],
    [-5, 43, 3.3],
    [-59, 114, 3.42],
  ]) {
    art += group(
      x,
      y,
      a,
      path('M0 0H82', 'none', '#553e2c', 13) +
        path('M0 0H82', 'none', '#d3b48c', 10, 'stroke-dasharray="2 1"') +
        ship(44, y < -80 ? -16 : 17, -pi / 2, 0.51),
    );
  }
  // Slipways with exposed timber ribs, alongside the sailmakers' sheds.
  for (const [x, y, a] of [
    [-73, -114, 0.56],
    [-70, 121, -0.56],
  ]) {
    art += group(
      x,
      y,
      a,
      path('M-38-6Q0-21 35 0Q0 21-38 6Z', '#865432', '#442d1c', 2) +
        path(
          'M-26-7V7 M-19-8V8 M-12-9V9 M-5-9V9 M2-8V8 M9-7V7 M16-6V6 M22-4V4',
          'none',
          '#e4c287',
          2,
        ),
    );
  }
  art += row(-3, -76, 0.24, 3, 1, 22) + row(31, 119, -0.14, 4, 2, 22);
  art += ship(-167, -59, 0.52, 0.84) + ship(-157, 39, -0.7, 0.96);
  art +=
    path('M-176 144Q-226 118-224 39', 'none', '#45423c', 14) +
    path('M-176 144Q-226 118-224 39', 'none', '#d8ceb4', 10) +
    use('tower', -224, 39, 0, 1.3);
  for (const y of [-144, 144])
    art += group(
      -176,
      y,
      0,
      circle(21, '#384757', '#f0e1b9', 4) +
        circle(13, '#c49334', '#f9ebc8', 3) +
        dot(0, 0, 6, '#fff9bc'),
    );
  art +=
    pavilion(94, -78, 0.22, 1.05) +
    pavilion(12, 88, -0.21, 0.9) +
    pavilion(90, 46, -0.26, 1.42) +
    pavilion(54, 61, 0.05, 0.78);
  return art;
}
save('bree', 'Брі', bree());
save('rivendell', 'Рівендел', rivendell());
save('grey-havens', 'Сірі Гавані', havens());
