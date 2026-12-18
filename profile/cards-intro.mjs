// Header, section headings, About, Connect, certifications, why/roadmap and footer.
import { Card, SIZE, pixelText, rng, hash, drawIcon, textWidth, brandColor } from './lib.mjs';

// Header: photo as a 40 x 40 grid of squares, name in a pixel font on a contribution graph.
export function header(theme, { config, avatar }) {
  const h = config.header, c = new Card(theme, SIZE.full, 420, {
    title: `${h.lines.join(' ')}: ${h.role}`, desc: `${h.detail}. Photo and name drawn in squares.`,
  });
  const T = c.T;

  // Photo. avatar[y][x] is -1 for removed background, otherwise 0 (dark pixel) to 1 (bright pixel).
  const N = avatar.length, P = 344 / N, S = P * 0.86, X0 = 44, Y0 = 38, bands = new Map(), L = T.face.length - 1;
  const color = h.color !== false && avatar.colors;
  avatar.forEach((row, y) => row.forEach((v, x) => {
    const band = Math.floor((x + y) / 6), q = Math.round(v * L), shade = v < 0 ? -1 : (theme === 'dark' ? q : L - q);
    const key = `${band}|${color && v >= 0 ? avatar.colors[y][x] : shade}`;
    if (!bands.has(key)) bands.set(key, []);
    bands.get(key).push([X0 + x * P, Y0 + y * P]);
  }));
  for (const [key, cells] of bands) {
    const [bandText, fill] = key.split('|'), band = Number(bandText), shade = Number(fill);
    c.add(c.squares(cells, S, fill.startsWith('#') ? fill : shade < 0 ? T.lv[0] : T.face[shade], { cls: c.anim('show', 0.1 + band * 0.09) }));
  }

  // Name grid.
  const GP = 17, GS = 13.6, COLS = 46, ROWS = 17, GX = 440, GY = 36, rand = rng('header' + h.lines.join());
  const lit = new Set();
  h.lines.forEach((line, i) => pixelText(line).cells.forEach(([x, y]) => lit.add(`${x + 2},${y + 1 + i * 8}`)));
  const base = [], noise = Array.from({ length: COLS }, () => [[], [], []]), name = Array.from({ length: COLS }, () => [[], []]);
  for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
    const at = [GX + x * GP, GY + y * GP];
    base.push(at);
    if (lit.has(`${x},${y}`)) name[x][rand() < 0.3 ? 1 : 0].push(at);
    else if (rand() < 0.42) noise[x][Math.floor(rand() * 3)].push(at);
  }
  c.add(c.squares(base, GS, T.lv[0]));
  noise.forEach((levels, x) => levels.forEach((cells, l) => c.add(c.squares(cells, GS, T.lv[l + 1], { cls: c.anim('hide', 0.9 + x * 0.055, { timing: 'linear' }) }))));
  name.forEach((levels, x) => levels.forEach((cells, l) => c.add(c.squares(cells, GS, T.lv[3 + l], { cls: c.anim('pop', 0.9 + x * 0.055) }))));

  // A soft light that sweeps across the name.
  const clip = [...lit].map(k => k.split(',').map(Number)).map(([x, y]) => [GX + x * GP, GY + y * GP]);
  c.defs.push(`<clipPath id="nm">${c.squares(clip, GS)}</clipPath>`,
    `<linearGradient id="gl" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`);
  c.add(`<g clip-path="url(#nm)"><rect x="0" y="${GY}" width="180" height="${ROWS * GP}" fill="url(#gl)" class="${c.anim('sweep', 0, { origin: 'left', timing: 'ease-in-out' })}"/></g>`);

  c.add(c.text(GX, 370, h.role, { size: 26, weight: 700 }), c.text(GX, 403, h.detail, { size: 20, fill: T.sub }));
  return c;
}

// Section heading: pixel-font title and a trail of contribution squares.
export function heading(theme, title) {
  const c = new Card(theme, SIZE.full, 72, { title, frame: false });
  const T = c.T, P = 7, S = 6, { cells, cols } = pixelText(title), rand = rng(title);
  c.add(c.squares(cells.map(([x, y]) => [4 + x * P, 12 + y * P]), S, T.text, { r: 1 }));
  const start = 4 + cols * P + 24, n = Math.floor((SIZE.full - 4 - start) / P);
  for (let x = 0; x < n; x++) {
    const fade = 1 - x / n, levels = [[], [], [], []];
    for (let y = 0; y < 7; y++) {
      const v = rand() * fade * 1.6;
      levels[v > 1 ? 3 : v > 0.7 ? 2 : v > 0.35 ? 1 : 0].push([start + x * P, 12 + y * P]);
    }
    levels.forEach((cellsAt, l) => c.add(c.squares(cellsAt, S, T.lv[l + (l ? 1 : 0)], { r: 1, cls: l ? c.anim('show', Math.floor(x / 4) * 0.1) : '' })));
  }
  return c;
}

// About: a git log, newest first.
export function about(theme, { config }) {
  const a = config.about, rows = a.commits, h = 196 + rows.length * 50;
  const c = new Card(theme, SIZE.full, h, {
    title: 'About me', desc: [...a.intro, ...rows.map(r => `${r.date}: ${r.message}`)].join(' '),
  });
  const T = c.T;
  c.add(c.text(40, 54, '~/kenan $ git log --graph --oneline', { size: 19, fill: T.sub }));
  c.add(`<rect x="${40 + textWidth('~/kenan $ git log --graph --oneline ', 19)}" y="38" width="11" height="21" fill="${T.ink}" class="${c.anim('blink', 0, { duration: 1.1, timing: 'step-end' })}"/>`);
  a.intro.forEach((line, i) => c.add(c.text(40, 100 + i * 32, line, { size: 22 })));
  c.add(`<rect x="40" y="160" width="${SIZE.full - 80}" height="2" fill="${T.border}"/>`);
  const Y = 206, GX = 58;
  c.add(`<rect x="${GX - 1.5}" y="${Y - 6}" width="3" height="${(rows.length - 1) * 50}" fill="${T.lv[2]}" class="${c.anim('growy', 0.3, { origin: 'top' })}"/>`);
  rows.forEach((r, i) => {
    const y = Y + i * 50, d = 0.4 + i * 0.28, cls = c.anim('rise', d);
    c.add(c.sq(GX - 9, y - 15, 18, i === 0 ? T.lv[4] : T.lv[3], { cls: c.anim('pop', d) }));
    let x = 92;
    const parts = [c.text(x, y, hash(r.message + r.date), { size: 20, fill: T.ink })];
    x += textWidth('0000000 ', 20);
    if (i === 0) { parts.push(c.text(x, y, '(HEAD -> main)', { size: 20, weight: 700, fill: T.ink })); x += textWidth('(HEAD -> main) ', 20); }
    parts.push(c.fit(x, y, r.message, SIZE.full - 220 - x, { size: 20 }), c.text(SIZE.full - 40, y, r.date, { size: 18, fill: T.sub, anchor: 'end' }));
    c.add(`<g class="${cls}">${parts.join('')}</g>`);
  });
  return c;
}

// One Connect button.
export function connect(theme, item, i) {
  const c = new Card(theme, 251, 150, { title: `${item.name}: ${item.handle}` });
  const T = c.T;
  c.add(`<g class="${c.anim('bob', 1 + i * 0.25, { duration: 7, timing: 'ease-in-out' })}">${drawIcon(c, item.icon, 24, 24, 38, brandColor(item.icon, T))}</g>`);
  c.add(c.text(24, 104, item.name, { size: 22, weight: 700 }), c.fit(24, 131, item.handle, 203, { size: 17, fill: T.sub }));
  [[0, 0], [1, 0], [1, 1]].forEach(([x, y], k) => c.add(c.sq(205 + x * 14, 24 + y * 14, 11, T.lv[2 + k], { r: 2, cls: c.anim('pop', 0.3 + i * 0.12 + k * 0.1) })));
  return c;
}

// One certification.
// One certification: a fifth-width card, badge on top. The badge appears once and then stays.
export function cert(theme, item, i, badge) {
  const W = SIZE.fifth, c = new Card(theme, W, 290, { title: `${item.name}, ${item.issuer}, ${item.date}` });
  const T = c.T;
  c.add(`<rect x="16" y="16" width="${W - 32}" height="150" rx="12" fill="${T.lv[0]}"/>`);
  c.add(`<image x="${W / 2 - 64}" y="27" width="128" height="128" href="${badge}" class="${c.anim('once', 0.15 + (i % 5) * 0.1, { duration: 0.6, count: 1 })}"/>`);
  const lines = c.wrap(item.name, W - 32, 17);
  lines.slice(0, 3).forEach((l, k) => c.add(k === 2 && lines.length > 3 ? c.fit(16, 196 + k * 22, l + ' …', W - 32, { size: 17, weight: 700 }) : c.text(16, 196 + k * 22, l, { size: 17, weight: 700 })));
  c.add(c.fit(16, 268, `${item.issuer} · ${item.date}`, W - 32, { size: 14, fill: T.sub }));
  return c;
}

// Why multi-cloud, and what is next.
export function why(theme, { config }) {
  const c = new Card(theme, SIZE.half, 480, { title: 'Why multi-cloud and AI', desc: config.why.map(w => `${w.title}: ${w.text}`).join(' ') });
  const T = c.T;
  c.add(c.text(28, 52, 'Why multi-cloud and AI', { size: 24, weight: 700 }), c.text(28, 80, 'What the certifications are for', { size: 17, fill: T.sub }));
  config.why.forEach((w, i) => {
    const y = 132 + i * 70;
    c.add(c.sq(28, y - 16, 18, T.lv[4 - (i % 3)], { cls: c.anim('pop', 0.3 + i * 0.2) }));
    c.add(`<g class="${c.anim('rise', 0.35 + i * 0.2)}">${c.text(62, y, w.title, { size: 21, weight: 700 })}${c.fit(62, y + 28, w.text, 545, { size: 18, fill: T.sub })}</g>`);
  });
  return c;
}

export function roadmap(theme, { config }) {
  const c = new Card(theme, SIZE.half, 480, { title: 'Next certifications', desc: config.roadmap.map(w => `${w.title}: ${w.text}`).join(' ') });
  const T = c.T;
  c.add(c.text(28, 52, 'Next certifications', { size: 24, weight: 700 }), c.text(28, 80, 'Toward multi-cloud architect and DevOps/AI', { size: 17, fill: T.sub }));
  config.roadmap.forEach((w, i) => {
    const y = 132 + i * 70;
    c.add(`<rect x="29" y="${y - 15}" width="16" height="16" rx="3" fill="none" stroke="${T.lv[3]}" stroke-width="2.5" class="${c.anim('pop', 0.3 + i * 0.2)}"/>`);
    c.add(`<g class="${c.anim('rise', 0.35 + i * 0.2)}">${c.fit(62, y, w.title, 545, { size: 20, weight: 700 })}${c.fit(62, y + 28, w.text, 545, { size: 18, fill: T.sub })}</g>`);
  });
  return c;
}

export function footer(theme, { config }) {
  const c = new Card(theme, SIZE.full, 170, { title: 'git push origin main. Everything up-to-date. Thanks for visiting.' });
  const T = c.T, N = 38;
  c.add(c.text(40, 54, `~/${config.username} $ git push origin main`, { size: 21 }));
  for (let k = 0; k < N; k++) c.add(c.sq(40 + k * 31, 76, 25, T.lv[0]), c.sq(40 + k * 31, 76, 25, T.lv[1 + Math.min(3, Math.floor(k / 10))], { cls: c.anim('pop', 0.4 + k * 0.06) }));
  c.add(`<g class="${c.anim('rise', 0.6 + N * 0.06)}">${c.text(40, 140, 'Everything up-to-date', { size: 21, weight: 700, fill: T.ink })}${c.text(SIZE.full - 40, 140, "Thanks for visiting. Let's build something.", { size: 18, fill: T.sub, anchor: 'end' })}</g>`);
  return c;
}

// The clickable bar of a fold-out section (a <details> drop-down in the README). GitHub opens it on click;
// the arrow keeps pointing down because an image cannot know whether its drop-down is open.
export function fold(theme, title, note) {
  const c = new Card(theme, SIZE.full, 104, { title: `${title}: ${note}. Click to open or close.` });
  const T = c.T, { cells, cols } = pixelText(title);
  const label = `${note} · click to open`, lw = textWidth(label, 17), end = SIZE.full - 96 - lw - 24;
  // Long titles get smaller squares so they never run into the note.
  const P = Math.min(6, (end - 60 - 32) / cols), S = P * 0.87, top = 52 - 3.5 * P;
  c.add(c.squares(cells.map(([x, y]) => [32 + x * P, top + y * P]), S, T.text, { r: P / 6 }));
  const start = 32 + cols * P + 28;
  const rand = rng(title);
  for (let x = start, k = 0; x < end - 10; x += 12, k++) {
    const l = 1 + Math.floor(rand() * 3 * (1 - (x - start) / (end - start)) + 0.3);
    c.add(c.sq(x, 47, 8, T.lv[Math.min(4, l)], { r: 2, cls: c.anim('show', 0.2 + k * 0.03) }));
  }
  c.add(c.text(SIZE.full - 96, 58, label, { size: 17, fill: T.sub, anchor: 'end' }));
  const arrow = [[0, 0], [4, 0], [1, 1], [3, 1], [2, 2]].map(([x, y]) => [SIZE.full - 74 + x * 9, 40 + y * 9]);
  c.add(`<g class="${c.anim('bob', 0.5, { duration: 3, timing: 'ease-in-out' })}">${c.squares(arrow, 8, T.text, { r: 2 })}</g>`);
  return c;
}
