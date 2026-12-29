// Pixel art drawn from text grids. One letter is one pixel.
const INK = { k: '#1b2a3a', w: '#f7fbfc', s: '#a9bfca', e: '#e0592a', y: '#ffc75a', p: '#23614f', b: '#7a4a32', d: '#533022', g: '#4d6b7c', h: '#7b4526', f: '#f2c39b', r: '#d9986c', t: '#2f7f69', u: '#1f5b4b' };
const HERO = ['.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...', '...khhhhhhhhk...', '...khhfhffhhk...', '...khffffffhk...', '...khfkffkfhk...', '...khfkffkfhk...', '....kffffffk....', '.....kfrrfk.....', '....keeeeeek....', '...ktteetttuk...', '..kttktteukuuk..', '..kttkttttkuuk..', '..kffkbbybkffk..', '...kkkttttkkk...', '....kggggggk....', '....kggkkggk....', '....kggkkggk....', '...kdddkkdddk...', '...kkkkkkkkkk...'];
const GRIDS = {
  hero: HERO,
  heroAsleep: HERO.map((r, i) => (i === 6 ? '...khffffffhk...' : i === 7 ? '...khkkffkkhk...' : r)),
  blade: ['..k..', '.kwk.', '.kwk.', '.kwk.', '.kwk.', '.kwk.', '.kwk.', '.kwk.', 'kyyyk', '.kbk.', '.kbk.', '..k..'],
  sword: ['..........kk', '.........kwk', '........kwsk', '.......kwsk.', '......kwsk..', '.kk..kwsk...', '.kykkwsk....', '..kywsk.....', '..kkyk......', '.kbkkyk.....', 'kbk..kk.....', 'kk..........'],
  bolt: ['...kkkkkk...', '..kggggggk..', '..kgkkkkgk..', '..kgk..kgk..', '..kgkkkkgk..', '.kggggggggk.', 'kgggyyggggsk', 'kggyyggggssk', 'kggyyyygggsk', 'kggggyygggsk', '.kggyyggggk.', '..kkkkkkkk..'],
  peak: ['.....kk.....', '....kwwk....', '....kwwk....', '...kwwwsk...', '..kwwwssk...', '..kgwsgsk.k.', '.kgggggskkwk', '.kggggggkwwk', 'kgggggggkgsk', 'kggggggggggk', 'kggggggggggk', 'kkkkkkkkkkkk'],
  boot: ['..kkkkk.....', '..kbbbk.....', '..kbbbk.....', '..kbbbk.....', '..kybbk.....', '..kbbbk.....', '..kybbbkk...', '..kbbbbbbkk.', '..kbbbbbbbbk', '..kddddddddk', '..kdkkkddddk', '..kkk..kkkk.'],
  candle: ['.....e......', '....eye.....', '....eye.....', '.....k......', '....kkkk....', '....kwsk....', '....kwsk....', '....kwsk....', '....kwsk....', '.kkkkwskkkk.', '.kyyyyyyyyk.', '..kkkkkkkk..'],
  flag: ['...kk.......', '...keekk....', '...keeeekk..', '...keeeeeek.', '...keeeekk..', '...keekk....', '...kk.......', '...kk.......', '...kk..kk...', '.ppkkppkwkp.', 'pppkkpppkppp', '.pppppppppp.'],
  inn: ['................', '..........kk....', '....kkkkkkkkkk..', '...kwwwwwwwwwwk.', '..kwwwwwwwwwwwwk', '.kbbbbbbbbbbbbbk', 'kkkkkkkkkkkkkkkk', '.kbbbbbbbbbbbbk.', '.kbyykbbbkyybbk.', '.kbyykbbbkyybbk.', '.kbbbbbdkbbbbbk.', '.kbbbbkddkbbbbk.', '.kbbbbkdykbbbbk.', '.kbbbbkddkbbbbk.', 'wwwwwwwwwwwwwwww'],
};
export function art(name, size, x = 0, y = 0) {
  const g = GRIDS[name];
  const w = Math.max(...g.map((r) => r.length));
  let out = '';
  g.forEach((row, j) => {
    for (let i = 0; i < row.length;) {
      let n = i + 1;
      while (row[n] === row[i]) n++;
      if (row[i] !== '.') out += `<rect x="${i}" y="${j}" width="${n - i}" height="1" fill="${INK[row[i]]}"/>`;
      i = n;
    }
  });
  return `<svg class="art" aria-hidden="true" x="${x}" y="${y}" width="${size}" height="${(size * g.length) / w}" viewBox="0 0 ${w} ${g.length}" shape-rendering="crispEdges">${out}</svg>`;
}
const zed = (a, b) => `<path fill="#f7fbfc" d="M${a} ${b}h4v1h-4zM${a + 2} ${b + 1}h1v1h-1zM${a + 1} ${b + 2}h1v1h-1zM${a} ${b + 3}h4v1h-4z"/>`;
// The hero is drawn in layers so later milestones can change build, weapon and gear separately.
export function hero(size, { resting = false, x = 0, y = 0 } = {}) {
  return `<svg class="hero" aria-hidden="true" x="${x}" y="${y}" width="${size}" height="${(size * 22) / 20}" viewBox="0 0 20 22" shape-rendering="crispEdges">
    ${resting ? '' : `<g>${art('blade', 5, 12, 5)}</g>`}${art(resting ? 'heroAsleep' : 'hero', 16, 0, 1)}${resting ? zed(14, 5) + zed(16, 0) : ''}</svg>`;
}
// The winter valley behind the header: stepped ridges, pines, snow, and either a camp or the inn.
export function scene(resting) {
  const ridge = (hs, base, c, u) => hs.map((h, i) => `<rect x="${i * u}" y="${base - h}" width="${u}" height="${h}" fill="${c}"/>`).join('');
  const caps = (hs, base, u, min) => hs.map((h, i) => (h > min ? `<rect x="${i * u}" y="${base - h}" width="${u}" height="2" fill="#dfeaf0"/>` : '')).join('');
  const far = [10, 14, 18, 24, 30, 34, 30, 26, 20, 16, 20, 24, 20, 14, 12, 16, 22, 28, 36, 42, 38, 32, 26, 20, 16];
  const near = [16, 14, 10, 8, 6, 6, 8, 10, 12, 10, 8, 6, 4, 4, 6, 8, 8, 6, 6, 8, 12, 14, 16, 14, 12];
  const pine = (x, y) => `<path fill="#173f3a" d="M${x + 4} ${y}h2v3h2v3h2v4h-3v2h-4v-2h-3v-4h2v-3h2z"/>`;
  const stars = [[92, 6], [104, 15], [118, 4], [126, 20], [141, 12]].map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1" fill="#f7fbfc"/>`).join('');
  const camp = '<path fill="#ffc75a" d="M151 54h2v2h2v4h-6v-4h2z"/><path fill="#e0592a" d="M149 58h6v3h-6z"/><path fill="#533022" d="M147 61h10v2h-10z"/>';
  return `<svg class="scene" aria-hidden="true" viewBox="0 0 200 70" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges">${stars}
    ${ridge(far, 62, '#3b5a73', 8)}${caps(far, 62, 8, 25)}${ridge(near, 64, '#274557', 8)}${pine(14, 48)}${pine(26, 50)}${pine(182, 47)}${pine(172, 51)}
    <rect y="62" width="200" height="8" fill="#e9f0f3"/>${resting ? art('inn', 26, 138, 39) + zed(160, 33) + zed(166, 28) : camp + hero(20, { x: 122, y: 42 })}</svg>`;
}
