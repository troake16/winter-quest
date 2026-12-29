// Pixel art drawn from text grids. One letter is one pixel.
const INK = { k: '#1b2a3a', w: '#f7fbfc', s: '#a9bfca', e: '#e0592a', y: '#ffc75a', p: '#23614f', b: '#7a4a32', d: '#533022', g: '#4d6b7c', h: '#7b4526', f: '#f2c39b', r: '#d9986c', t: '#2f7f69', u: '#1f5b4b' };
const HERO = ['.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...', '...khhhhhhhhk...', '...khhfhffhhk...', '...khffffffhk...', '...khfkffkfhk...', '...khfkffkfhk...', '....kffffffk....', '.....kfrrfk.....', '....keeeeeek....', '...ktteetttuk...', '..kttktteukuuk..', '..kttkttttkuuk..', '..kffkbbybkffk..', '...kkkttttkkk...', '....kggggggk....', '....kggkkggk....', '....kggkkggk....', '...kdddkkdddk...', '...kkkkkkkkkk...'];
const GRIDS = {
  hero: HERO,
  heroAsleep: HERO.map((r, i) => (i === 6 ? '...khffffffhk...' : i === 7 ? '...khkkffkkhk...' : r)),
  sword: ['..........kk', '.........kwk', '........kwsk', '.......kwsk.', '......kwsk..', '.kk..kwsk...', '.kykkwsk....', '..kywsk.....', '..kkyk......', '.kbkkyk.....', 'kbk..kk.....', 'kk..........'],
  bolt: ['...kkkkkk...', '..kggggggk..', '..kgkkkkgk..', '..kgk..kgk..', '..kgkkkkgk..', '.kggggggggk.', 'kgggyyggggsk', 'kggyyggggssk', 'kggyyyygggsk', 'kggggyygggsk', '.kggyyggggk.', '..kkkkkkkk..'],
  peak: ['.....kk.....', '....kwwk....', '....kwwk....', '...kwwwsk...', '..kwwwssk...', '..kgwsgsk.k.', '.kgggggskkwk', '.kggggggkwwk', 'kgggggggkgsk', 'kggggggggggk', 'kggggggggggk', 'kkkkkkkkkkkk'],
  boot: ['..kkkkk.....', '..kbbbk.....', '..kbbbk.....', '..kbbbk.....', '..kybbk.....', '..kbbbk.....', '..kybbbkk...', '..kbbbbbbkk.', '..kbbbbbbbbk', '..kddddddddk', '..kdkkkddddk', '..kkk..kkkk.'],
  candle: ['.....e......', '....eye.....', '....eye.....', '.....k......', '....kkkk....', '....kwsk....', '....kwsk....', '....kwsk....', '....kwsk....', '.kkkkwskkkk.', '.kyyyyyyyyk.', '..kkkkkkkk..'],
  flag: ['...kk.......', '...keekk....', '...keeeekk..', '...keeeeeek.', '...keeeekk..', '...keekk....', '...kk.......', '...kk.......', '...kk..kk...', '.ppkkppkwkp.', 'pppkkpppkppp', '.pppppppppp.'],
  inn: ['................', '..........kk....', '....kkkkkkkkkk..', '...kwwwwwwwwwwk.', '..kwwwwwwwwwwwwk', '.kbbbbbbbbbbbbbk', 'kkkkkkkkkkkkkkkk', '.kbbbbbbbbbbbbk.', '.kbyykbbbkyybbk.', '.kbyykbbbkyybbk.', '.kbbbbbdkbbbbbk.', '.kbbbbkddkbbbbk.', '.kbbbbkdykbbbbk.', '.kbbbbkddkbbbbk.', 'wwwwwwwwwwwwwwww'],
};
function rows(g) {
  let out = '';
  g.forEach((row, j) => {
    for (let i = 0; i < row.length;) {
      let n = i + 1;
      while (row[n] === row[i]) n++;
      if (row[i] !== '.') out += `<rect x="${i}" y="${j}" width="${n - i}" height="1" fill="${INK[row[i]]}"/>`;
      i = n;
    }
  });
  return out;
}
export function art(name, size, x = 0, y = 0) {
  const g = GRIDS[name];
  const w = Math.max(...g.map((r) => r.length));
  return `<svg class="art" aria-hidden="true" x="${x}" y="${y}" width="${size}" height="${(size * g.length) / w}" viewBox="0 0 ${w} ${g.length}" shape-rendering="crispEdges">${rows(g)}</svg>`;
}
const zed = (a, b) => `<path fill="#f7fbfc" d="M${a} ${b}h4v1h-4zM${a + 2} ${b + 1}h1v1h-1zM${a + 1} ${b + 2}h1v1h-1zM${a} ${b + 3}h4v1h-4z"/>`;

// Turns filled boxes [x, y, w, h, colour] into one pixel layer with a dark outline around it.
function layer(boxes, outline = '#1b2a3a') {
  const px = new Map();
  for (const [x, y, w, h, c] of boxes) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px.set(`${i},${j}`, INK[c] || c);
  if (outline) for (const k of [...px.keys()]) {
    const [i, j] = k.split(',').map(Number);
    for (const n of [`${i - 1},${j}`, `${i + 1},${j}`, `${i},${j - 1}`, `${i},${j + 1}`]) if (!px.has(n)) px.set(n, outline);
  }
  const rows = {};
  for (const [k, c] of px) { const [i, j] = k.split(',').map(Number); (rows[j] ||= []).push([i, c]); }
  let out = '';
  for (const [j, row] of Object.entries(rows)) {
    row.sort((a, b) => a[0] - b[0]);
    for (let a = 0; a < row.length;) {
      let b = a + 1;
      while (b < row.length && row[b][1] === row[a][1] && row[b][0] === row[b - 1][0] + 1) b++;
      out += `<rect x="${row[a][0]}" y="${j}" width="${b - a}" height="1" fill="${row[a][1]}"/>`;
      a = b;
    }
  }
  return out;
}

// The hero stands on a 34 by 28 grid, centred on x = 17, with feet at y = 26.
// grow: stage 0 to 3 for each stat. level: 1 to 8, each adding a piece of gear.
export function hero(unit, { grow = {}, level = 1, resting = false, x = 0, y = 0 } = {}) {
  const { Strength: st = 0, Power: pw = 0, Grip: gr = 0, Stamina: sm = 0, Focus: fo = 0 } = grow;
  const half = [2, 3, 3, 4][st]; // torso, each side of centre
  const arm = [2, 2, 3, 3][st];
  const leg = st > 1 ? 3 : 2;
  const L = 17 - half - 1 - arm; // outer edge of the left arm
  const R = 17 + half + 1; // inner edge of the right arm
  const parts = [];

  if (fo) {
    const ring = (r, o) => Array.from({ length: 2 * r }, (_, j) => {
      const w = Math.round(Math.sqrt(r * r - (j - r + 0.5) ** 2));
      return `<rect x="${17 - w}" y="${15 - r + j}" width="${2 * w}" height="1" fill="#ffc75a" opacity="${o}"/>`;
    }).join('');
    const motes = [[5, 12], [28, 8], [8, 4], [30, 20], [3, 21], [25, 3], [1, 15], [32, 13], [14, 1]].slice(0, fo * 3);
    parts.push((fo > 1 ? ring(13, 0.16) : '') + (fo > 2 ? ring(16, 0.16) + ring(10, 0.16) : '')
      + `<g class="motes">${motes.map(([a, b]) => `<rect x="${a}" y="${b}" width="1" height="1" fill="#ffc75a"/>`).join('')}</g>`);
  }
  if (sm) {
    const w = half + arm + 3;
    const len = [0, 6, 9, 10][sm];
    const flare = sm - 1;
    parts.push(layer([[17 - w, 16, 2 * w, len, '#6a4f94'], [17 - w - flare, 19, 2 * (w + flare), len - 3, '#6a4f94'],
      [17 - w - flare, 19, 1, len - 3, '#4f3a73'], [16 + w + flare, 19, 1, len - 3, '#4f3a73'], ...(sm > 2 ? [[17 - w - flare, 15 + len, 2 * (w + flare), 1, 'y']] : [])]));
  }
  if (gr > 2) parts.push(layer([[6, 6, 1, 14, 'b'], [3, 6, 7, 1, 's'], [2, 7, 2, 1, 's'], [10, 7, 1, 1, 's']]));

  const boot = level >= 3 ? '#8d4f2b' : 'd';
  parts.push(layer([[16 - leg, 21, leg, 3, 'g'], [18, 21, leg, 3, 'g'],
    [15 - leg, 24, leg + 1, 2, boot], [18, 24, leg + 1, 2, boot],
    ...(level >= 3 ? [[16 - leg, 23, leg, 1, 'y'], [18, 23, leg, 1, 'y']] : [])]));
  const plate = level >= 6;
  parts.push(layer([[17 - half, 16, 2 * half, 6, 't'], [17 + half - 1, 16, 1, 6, 'u'],
    ...(plate ? [[17 - half, 16, 2 * half, 4, 's'], [17 - half, 16, half, 2, 'w'], [17 + half - 1, 16, 1, 4, 'g']] : []),
    [17 - half, 20, 2 * half, 1, 'b'], [16, 20, 2, 1, 'y']]));
  if (gr > 1) parts.push(layer(Array.from({ length: 4 }, (_, i) => [17 - half + Math.round((i * (2 * half - 2)) / 3), 16 + i, 2, 1, '#e3b768']), null));
  const hand = level >= 2 ? '#a5673a' : 'f';
  const arms = (x0, c) => [[x0, 16, arm, 3, c], [x0, 19, arm, 2, hand], ...(level >= 2 ? [[x0, 19, arm, 1, '#7a4a32']] : [])];
  parts.push(layer(arms(L, 't')), layer(arms(R, 'u')));
  if (level >= 5) parts.push(layer([[L - 1, 15, arm + 1, 2, 's'], [L - 1, 15, arm + 1, 1, 'w'], [R, 15, arm + 1, 2, 's'], [R, 15, arm, 1, 'w']]));
  if (gr) parts.push(layer([[17 + half - 1, 21, 2, 2, 'w'], [17 + half - 1, 21, 2, 1, 'e']]));
  if (level >= 4) parts.push(layer([[L - 2, 18, 5, 5, 'b'], [L - 1, 17, 3, 7, 'b'], [L - 1, 19, 3, 3, 'e'], [L, 20, 1, 1, 'y']]));

  // Head, with the scarf under it.
  parts.push(`<g transform="translate(9 5)">${rows(GRIDS[resting ? 'heroAsleep' : 'hero'].slice(0, 11))}</g>`);
  if (level >= 8) parts.push(layer([[13, 5, 8, 2, 'y'], [13, 3, 1, 2, 'y'], [16, 2, 2, 3, 'y'], [20, 3, 1, 2, 'y'], [16, 5, 2, 1, 'e']]));

  let weapon = '';
  if (!resting) {
    const gx = R + arm + 1;
    const len = [7, 9, 11, 13][pw];
    const w = pw > 1 ? 2 : 1;
    const [edge, core] = level >= 7 ? ['#d8f6ff', '#8fdcf5'] : ['w', 's'];
    const trail = pw ? Array.from({ length: 9 }, (_, i) => {
      const a = ((i * 10 - 80) * Math.PI) / 180;
      return Array.from({ length: pw + 1 }, (_, n) => `<rect x="${Math.round(gx + Math.cos(a) * (len - n))}" y="${Math.round(18 + Math.sin(a) * (len - n))}" width="1" height="1" fill="${INK[edge] || edge}"/>`).join('');
    }).join('') : '';
    weapon = `<g class="trail">${trail}</g><g class="weapon" style="transform-origin:${gx + w / 2}px 20px">${layer([
      [gx, 18 - len, w, len, edge], ...(w > 1 ? [[gx + 1, 18 - len, 1, len, core]] : []), [gx - 1, 18, w + 2, 1, 'y'], [gx, 19, w, 3, 'b']])}</g>`;
  }
  return `<svg class="hero" aria-hidden="true" x="${x}" y="${y}" width="${34 * unit}" height="${28 * unit}" viewBox="0 0 34 28" overflow="visible" shape-rendering="crispEdges">
    ${parts.join('')}${weapon}${resting ? zed(25, 8) + zed(28, 2) : ''}</svg>`;
}

export const boss = (size) => `<svg class="art" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" shape-rendering="crispEdges">${layer([
  [7, 3, 10, 7, '#a9d3e6'], [8, 1, 2, 2, '#d8f2fb'], [14, 1, 2, 2, '#d8f2fb'], [7, 3, 10, 2, '#d8f2fb'], [9, 6, 2, 2, 'e'], [13, 6, 2, 2, 'e'], [10, 9, 4, 1, 'k'],
  [5, 11, 14, 7, '#7fb3cc'], [5, 11, 14, 2, '#d8f2fb'], [11, 14, 2, 3, 'e'], [1, 11, 3, 9, '#a9d3e6'], [20, 11, 3, 9, '#a9d3e6'], [0, 18, 4, 3, '#7fb3cc'], [20, 18, 4, 3, '#7fb3cc'],
  [6, 19, 4, 4, '#a9d3e6'], [14, 19, 4, 4, '#a9d3e6']])}</svg>`;
export const chest = (size, open) => `<svg class="art" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 18 18" shape-rendering="crispEdges">${layer(open
  ? [[2, 2, 14, 4, 'b'], [2, 2, 14, 1, 'y'], [3, 7, 12, 3, 'y'], [5, 6, 2, 1, 'w'], [10, 6, 3, 1, 'e'], [2, 10, 14, 6, 'b'], [2, 10, 14, 1, 'y'], [8, 11, 2, 3, 'y']]
  : [[2, 5, 14, 5, 'b'], [2, 5, 14, 1, 'y'], [2, 11, 14, 5, 'd'], [4, 5, 1, 11, 'y'], [13, 5, 1, 11, 'y'], [7, 9, 4, 4, 's'], [8, 11, 2, 1, 'k']])}</svg>`;

// One landscape per level. Peaks are [column, height]; columns are 8 pixels wide.
const pine = (c) => (x, y) => `<path fill="${c}" d="M${x + 4} ${y}h2v3h2v3h2v4h-3v2h-4v-2h-3v-4h2v-3h2z"/>`;
const box = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const crystal = (x, h, c, l) => box(x, 62 - h, 4, h, c) + box(x + 1, 60 - h, 2, 2, c) + box(x, 62 - h, 1, h, l);
const many = (list, f) => list.map((a) => f(...a)).join('');
const AREAS = [
  { sky: '#1b2a3a', far: '#3b5a73', near: '#274557', ground: '#e9f0f3', peaks: [[5, 34], [11, 24], [19, 42]], snow: 25,
    props: many([[14, 48], [26, 50], [182, 47], [172, 51]], pine('#173f3a')) },
  { sky: '#142b2c', far: '#2b5650', near: '#1d413d', ground: '#dfece7', peaks: [[3, 26], [13, 30], [22, 28]], snow: 99,
    props: many([[2, 44], [14, 49], [24, 42], [40, 50], [60, 46], [78, 50], [92, 45], [164, 50], [174, 43], [186, 48]], pine('#0f3230')) },
  { sky: '#1a2547', far: '#4b6295', near: '#32466f', ground: '#cfe6f2', peaks: [[2, 30], [8, 20], [22, 38]], snow: 22,
    props: many([[8, 64, 34], [70, 66, 26], [104, 64, 14], [168, 65, 24]], (x, y, w) => box(x, y, w, 1, '#8fbdd6')) + many([[184, 48]], pine('#1d3b55')) },
  { sky: '#221c38', far: '#3f3563', near: '#2d2549', ground: '#b9b3d6', peaks: [[0, 44], [12, 16], [24, 46]], snow: 99,
    props: many([[16, 16, '#59c3d6', '#c6f3fa'], [24, 9, '#a678d8', '#e2ccf7'], [62, 12, '#a678d8', '#e2ccf7'], [70, 7, '#59c3d6', '#c6f3fa'], [170, 18, '#59c3d6', '#c6f3fa'], [178, 10, '#a678d8', '#e2ccf7'], [190, 14, '#59c3d6', '#c6f3fa']], crystal) },
  { sky: '#33222a', far: '#86503f', near: '#5a342f', ground: '#ecd9c8', peaks: [[1, 40], [3, 38], [22, 48], [24, 48]], snow: 99,
    props: box(58, 58, 60, 1, '#c99a6a') + many([[62], [74], [86], [98], [110]], (x) => box(x, 55, 1, 7, '#c99a6a')) },
  { sky: '#1f252d', far: '#46525e', near: '#333c46', ground: '#dce2e6', peaks: [[6, 20], [19, 24]], snow: 99,
    props: box(20, 40, 56, 22, '#6d7a86') + many([[14], [66]], (x) => box(x, 30, 16, 32, '#83909b') + box(x, 27, 4, 3, '#83909b') + box(x + 6, 27, 4, 3, '#83909b') + box(x + 12, 27, 4, 3, '#83909b') + box(x + 6, 38, 4, 6, '#ffc75a')) + box(42, 48, 12, 14, '#1f252d') + many([[30], [38], [46], [54]], (x) => box(x, 37, 4, 3, '#6d7a86')) },
  { sky: '#141434', far: '#3b3a75', near: '#272654', ground: '#d9d8f0', peaks: [[7, 38], [16, 30], [23, 36]], snow: 28,
    props: many([[88, 8], [152, 22], [60, 28]], (x, y) => [0, 1, 2, 3, 4, 5].map((i) => box(x + i * 2, y - i, 2, 1, i ? '#b9b6f5' : '#ffffff')).join('')) + many([[20, 40], [36, 34], [100, 30], [180, 10], [190, 26]], (x, y) => box(x, y, 1, 1, '#ffffff')) },
  { sky: '#2a1420', far: '#6f2c37', near: '#471d29', ground: '#ead6d2', peaks: [[4, 26], [19, 50]], snow: 99,
    props: box(148, 12, 16, 3, '#ffc75a') + box(154, 15, 4, 12, '#e0592a') + box(158, 27, 3, 12, '#e0592a')
      + '<path fill="#160a12" d="M70 20h4v2h6v-4h3v-3h12v3h-4v3h-4v3h8v2h6v2h-14v2h-10v-2h-8v-2h-3v-2h4z"/>' + box(71, 21, 1, 1, '#ffc75a') },
];
export const areaSky = (level) => AREAS[level - 1].sky;
// Pass a hero drawing to stand it beside the campfire; resting shows the inn instead.
export function scene(level, { resting = false, who = '', camp = true } = {}) {
  const a = AREAS[level - 1];
  const cols = (h) => Array.from({ length: 25 }, (_, i) => Math.max(...h(i)));
  const ridge = (hs, base, c) => hs.map((h, i) => box(i * 8, base - h, 8, h, c)).join('');
  const far = cols((i) => [9 + (i % 3), ...a.peaks.map(([p, h]) => h - Math.abs(i - p) * 6)]);
  const near = cols((i) => [5 + (i % 4), 16 - i * 2, 16 - (24 - i) * 2]);
  const fire = '<path fill="#ffc75a" d="M151 54h2v2h2v4h-6v-4h2z"/><path fill="#e0592a" d="M149 58h6v3h-6z"/><path fill="#533022" d="M147 61h10v2h-10z"/>';
  return `<svg class="scene" aria-hidden="true" viewBox="0 0 200 70" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges">${box(0, 0, 200, 70, a.sky)}
    ${many([[92, 6], [104, 15], [118, 4], [126, 20], [141, 12]], (x, y) => box(x, y, 1, 1, '#f7fbfc'))}${ridge(far, 62, a.far)}${far.map((h, i) => (h > a.snow ? box(i * 8, 62 - h, 8, 2, '#dfeaf0') : '')).join('')}
    ${ridge(near, 64, a.near)}${a.props}${box(0, 62, 200, 8, a.ground)}${resting ? art('inn', 26, 138, 39) + zed(160, 33) + zed(166, 28) : camp ? fire + who : ''}</svg>`;
}
