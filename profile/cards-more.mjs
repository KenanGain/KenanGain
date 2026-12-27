// Projects, videos, social stats, tech stack, Spotify, and the QR code cards.
import QRCode from 'qrcode';
import { Card, SIZE, fmt, drawIcon, textWidth, rng, brandColor, animatedIcon, colorIcon } from './lib.mjs';

export function showcase(theme, { config }) {
  const s = config.showcase, c = new Card(theme, SIZE.full, 110, { title: `${s.title}. Watch on LinkedIn.` });
  const T = c.T;
  c.add(c.sq(32, 31, 48, '#0A66C2', { r: 10 }), drawIcon(c, 'play', 42, 41, 28, '#FFFFFF'));
  c.add(c.text(104, 52, s.title, { size: 26, weight: 700 }), c.text(104, 82, 'Watch on LinkedIn', { size: 18, fill: T.ink }));
  for (let k = 0; k < 12; k++) c.add(c.sq(SIZE.full - 40 - (12 - k) * 22, 46, 16, T.lv[1 + (k % 4)], { r: 3, cls: c.anim('pop', 0.2 + k * 0.08) }));
  return c;
}

// The text half of a SaaS project row. Height matches its 640 x 400 media tile.
export function project(theme, p, i) {
  const c = new Card(theme, SIZE.half, 398, { title: `${p.name}: ${p.text}`, desc: `Built with ${p.tags.join(', ')}.` });
  const T = c.T;
  c.add(c.text(32, 66, p.name, { size: 30, weight: 700 }));
  c.wrap(p.text, SIZE.half - 64, 20).slice(0, 5).forEach((l, k) => c.add(c.text(32, 116 + k * 31, l, { size: 20, fill: T.sub })));
  let x = 32;
  for (const tag of p.tags) {
    const w = textWidth(tag, 16) + 24;
    c.add(`<rect x="${x}" y="300" width="${w}" height="32" rx="8" fill="${T.lv[0]}" stroke="${T.border}"/>`, c.text(x + 12, 321, tag, { size: 16 }));
    x += w + 10;
  }
  if (p.url) c.add(c.text(32, 368, p.url.includes('github.com') ? 'View the repo' : 'Open', { size: 17, weight: 700, fill: T.ink }));
  const rand = rng(p.id);
  for (let y = 0; y < 3; y++) for (let x2 = 0; x2 < 3; x2++) {
    const l = Math.floor(rand() * 5);
    if (l) c.add(c.sq(SIZE.half - 88 + x2 * 19, 36 + y * 19, 15, T.lv[l], { r: 3, cls: c.anim('pop', 0.2 + i * 0.1 + (x2 + y) * 0.12) }));
  }
  return c;
}

export function video(theme, v, i, thumb) {
  const c = new Card(theme, SIZE.third, 316, { title: `YouTube video: ${v.title}` });
  const T = c.T;
  c.defs.push(`<clipPath id="th"><rect x="16" y="16" width="390" height="219" rx="10"/></clipPath>`);
  c.add(`<image x="16" y="16" width="390" height="219" href="${thumb}" preserveAspectRatio="xMidYMid slice" clip-path="url(#th)"/>`);
  c.add(`<g class="${c.anim('pop', 0.3 + i * 0.12)}">${c.sq(30, 189, 34, '#FF0000', { r: 7 })}${drawIcon(c, 'play', 37, 196, 20, '#FFFFFF')}</g>`);
  c.add(c.fit(18, 268, v.title, 386, { size: 19, weight: 700 }), c.text(18, 294, 'YouTube · Knight Gamer', { size: 15, fill: T.sub }));
  return c;
}

// One social stats card. stats: [[value, label], ...]; missing numbers become a "See profile" line.
export function social(theme, { name, icon, note, stats }, i) {
  const has = stats && stats.every(([v]) => v != null);
  const c = new Card(theme, SIZE.third, 200, { title: `${name}${has ? ': ' + stats.map(([v, l]) => `${fmt(v)} ${l}`).join(', ') : ''}. ${note}` });
  const T = c.T;
  c.add(`<g class="${c.anim('bob', 1 + i * 0.3, { duration: 7, timing: 'ease-in-out' })}">${drawIcon(c, icon, 24, 24, 34, brandColor(icon, T))}</g>`, c.text(72, 48, name, { size: 22, weight: 700 }), c.fit(24, 86, note, 374, { size: 16, fill: T.sub }));
  if (has) {
    const w = (SIZE.third - 48) / stats.length;
    stats.forEach(([v, l], k) => c.add(`<g class="${c.anim('rise', 0.2 + i * 0.1 + k * 0.12)}">${c.text(24 + k * w, 146, fmt(v), { size: 28, weight: 700 })}${c.text(24 + k * w, 174, l, { size: 15, fill: T.sub })}</g>`));
  } else c.add(c.text(24, 156, 'See profile', { size: 20, weight: 700, fill: T.ink }));
  for (let k = 0; k < 3; k++) c.add(c.sq(SIZE.third - 66 + k * 14, 26, 11, T.lv[2 + k > 4 ? 4 : 2 + k], { r: 2, cls: c.anim('pop', 0.3 + i * 0.1 + k * 0.1) }));
  return c;
}

// Tech stack: rows of 8 tiles, each group labelled.
export function stack(theme, rows, title) {
  const tools = rows.flat().flatMap(g => g.tools);
  const c = new Card(theme, SIZE.full, 30 + rows.length * 166, { title, desc: rows.flat().map(g => `${g.label}: ${g.tools.join(', ')}`).join('. ') });
  const T = c.T, TW = 140, P = 152, X0 = 32;
  let n = 0;
  rows.forEach((groups, r) => {
    const y = 30 + r * 166;
    let col = 0;
    for (const g of groups) {
      c.add(c.text(X0 + col * P, y + 22, g.label.toUpperCase(), { size: 14, weight: 700, fill: T.sub, spacing: 1 }));
      for (const t of g.tools) {
        const x = X0 + col * P, cls = c.anim('once', 0.15 + n * 0.05, { duration: 0.5, count: 1 });
        c.add(`<g class="${cls}"><rect x="${x}" y="${y + 36}" width="${TW}" height="112" rx="12" fill="${T.lv[0]}"/>${animatedIcon(t, x + TW / 2 - 30, y + 42, 60, T) ?? `<g class="${c.anim('bob', 1.2 + n * 0.11, { duration: 8, timing: 'ease-in-out' })}">${colorIcon(t, x + TW / 2 - 22, y + 52, 44, T) ?? drawIcon(c, t, x + TW / 2 - 22, y + 52, 44, brandColor(t, T))}</g>`}${c.fit(x + TW / 2, y + 132, t, TW - 12, { size: 16, anchor: 'middle' })}</g>`);
        col++; n++;
      }
    }
  });
  return c;
}

export function playlist(theme, { config }) {
  const s = config.spotify, c = new Card(theme, SIZE.half, 270, { title: `My Spotify playlist: ${s.text.join(' ')}` });
  const T = c.T;
  c.add(drawIcon(c, 'spotify', 28, 28, 40, brandColor('spotify', T)), c.text(84, 58, 'My Spotify playlist', { size: 24, weight: 700 }));
  s.text.forEach((l, k) => c.add(c.text(28, 116 + k * 30, l, { size: 20, fill: T.sub })));
  c.add(c.text(28, 236, 'Open the playlist', { size: 18, weight: 700, fill: T.ink }));
  const rand = rng('eq');
  for (let k = 0; k < 10; k++) {
    const h = 3 + Math.floor(rand() * 6), cells = [];
    for (let j = 0; j < h; j++) cells.push([SIZE.half - 40 - (10 - k) * 22, 240 - (j + 1) * 20]);
    c.add(`<g class="${c.anim('eq', -rand() * 1.2, { duration: 0.9 + rand() * 0.6, origin: 'bottom', timing: 'ease-in-out' })}">${c.squares(cells, 16, T.lv[2 + (k % 3)], { r: 3 })}</g>`);
  }
  return c;
}

// Top artists of the playlist: each artist's picture, name and hours played, popping in one by one.
export function artists(theme, { social: s, artistPics = [] }) {
  const list = (s.spotify?.artists ?? []).slice(0, 5);
  const c = new Card(theme, SIZE.full, 330, { title: `Top artists of my playlist: ${list.map(a => `${a.name} ${a.hours} h`).join(', ') || 'not available'}` });
  const T = c.T, S = 170, G = (SIZE.full - 56 - 5 * S) / 4;
  c.add(c.text(28, 48, 'Top artists of my playlist', { size: 24, weight: 700 }), c.text(SIZE.full - 28, 48, 'hours played', { size: 15, fill: T.sub, anchor: 'end' }));
  list.forEach((a, i) => {
    const x = 28 + i * (S + G), y = 76 + (i % 2 ? 0 : 12), id = `ap${i}`;
    c.defs.push(`<clipPath id="${id}"><rect x="${x}" y="${y}" width="${S}" height="${S}" rx="14"/></clipPath>`);
    const pic = artistPics[i] ? `<image href="${artistPics[i]}" x="${x}" y="${y}" width="${S}" height="${S}" clip-path="url(#${id})" preserveAspectRatio="xMidYMid slice"/>` : `<rect x="${x}" y="${y}" width="${S}" height="${S}" rx="14" fill="${T.lv[1]}"/>`;
    c.add(`<g class="${c.anim('pop', 0.2 + i * 0.15, { duration: 0.6, count: 1 })}">${pic}<rect x="${x}" y="${y}" width="${S}" height="${S}" rx="14" fill="none" stroke="${T.border}" stroke-width="2"/>` +
      c.fit(x + S / 2, y + S + 30, a.name, S + G - 8, { size: 16, weight: 700, anchor: 'middle' }) + c.text(x + S / 2, y + S + 54, `${a.hours} h`, { size: 15, fill: T.sub, anchor: 'middle' }) + '</g>');
  });
  if (!list.length) c.add(c.text(28, 120, 'Not available right now', { size: 18, fill: T.sub }));
  return c;
}

// A QR code card. The whole card is wrapped in a link in the README, so it is clickable as well as scannable.
// The code builds once and then stays still, so it can always be scanned.
export function qr(theme, item, i, width, label) {
  const code = QRCode.create(item.url, { errorCorrectionLevel: 'M' });
  const n = code.modules.size, panel = width - 60, h = 76 + panel + (label ? 76 : 48);
  const c = new Card(theme, width, h, { title: `${item.name}: scan the QR code or click to open ${item.url.replace(/^mailto:/, 'an email to ').replace(/^https:\/\//, '')}` });
  const T = c.T, q = T.qr, m = panel / (n + 8), X = 30 + 4 * m, Y = 64 + 4 * m;
  c.add(drawIcon(c, item.icon, 30, 22, 28, brandColor(item.icon, T)), c.fit(68, 44, item.name, width - 98, { size: 20, weight: 700 }));
  c.add(`<rect x="30" y="64" width="${panel}" height="${panel}" rx="14" fill="${q.light}" stroke="${T.border}" stroke-width="2"/>`);
  const eye = (r, cc) => (r < 7 && cc < 7) || (r < 7 && cc >= n - 7) || (r >= n - 7 && cc < 7);
  const bands = 6, cells = Array.from({ length: bands }, () => [[], []]);
  for (let r = 0; r < n; r++) for (let cc = 0; cc < n; cc++) if (code.modules.get(r, cc)) {
    cells[Math.floor((r / n) * bands)][eye(r, cc) ? 1 : 0].push([X + cc * m, Y + r * m]);
  }
  cells.forEach(([plain, eyes], b) => {
    const cls = c.anim('once', 0.1 + b * 0.12 + i * 0.1, { duration: 0.5, count: 1 });
    c.add(`<g class="${cls}">${c.squares(plain, m + 0.25, q.dark, { r: 0 })}${c.squares(eyes, m + 0.25, q.eye, { r: 0 })}</g>`);
  });
  const y = 64 + panel;
  if (label) c.add(c.fit(width / 2, y + 36, label, width - 40, { size: 17, weight: 700, anchor: 'middle' }));
  c.add(c.text(width / 2, y + (label ? 62 : 34), 'Scan or click', { size: 15, fill: T.sub, anchor: 'middle' }));
  return c;
}

// Joke of the day: picked by the date, so the daily workflow shows a new one each day.
export function joke(theme, { config, gh }) {
  const day = Math.floor(Date.parse(gh.today + 'T00:00:00Z') / 864e5), [q, a] = config.jokes[day % config.jokes.length];
  const c = new Card(theme, SIZE.full, 210, { title: `Joke of the day. Q: ${q} A: ${a}` });
  const T = c.T;
  c.add(c.text(32, 50, '~/kenan $ joke --today', { size: 18, fill: T.sub }));
  c.add(c.text(32, 104, 'Q.', { size: 26, weight: 700, fill: T.sub }), c.fit(82, 104, q, SIZE.full - 140, { size: 26, weight: 700 }));
  // The answer types itself out: a box over it slides away in steps, one character at a time.
  const aw = textWidth(a, 26) + 30, steps = [...a].length;
  c.extraCss.push(`@keyframes type{0%,18%{transform:translateX(0)}40%,92%{transform:translateX(${aw}px)}97%,100%{transform:translateX(0)}}`,
    `.typ{animation:type 14s steps(${steps}) infinite}`);
  c.defs.push(`<clipPath id="ans"><rect x="74" y="128" width="${SIZE.full - 100}" height="50"/></clipPath>`);
  c.add(c.text(32, 160, 'A.', { size: 26, weight: 700, fill: T.sub }), c.fit(82, 160, a, SIZE.full - 140, { size: 26, fill: T.ink }));
  c.add(`<g clip-path="url(#ans)"><rect class="typ" x="80" y="128" width="${aw}" height="46" fill="${T.bg}"/></g>`);
  c.add(`<rect class="${c.anim('blink', 0, { duration: 1, timing: 'steps(1)' })}" x="${SIZE.full - 60}" y="34" width="12" height="20" fill="${T.text}"/>`);
  return c;
}

// Unpopular opinion: a terminal prompt, then the opinion in big type with a blinking cursor.
export function opinion(theme, { config }) {
  const { label, text } = config.opinion, W = SIZE.full - 120;
  const lines = new Card(theme, SIZE.full, 100).wrap(text, W, 34);
  const c = new Card(theme, SIZE.full, 150 + lines.length * 48, { title: `${label} ${text}` });
  const T = c.T;
  c.add(c.text(32, 50, '~/kenan $ cat unpopular-opinion.txt', { size: 18, fill: T.sub }));
  c.add(c.sq(32, 76, 18, T.lv[4], { cls: c.anim('pop', 0.2) }), c.text(64, 92, label, { size: 22, weight: 700, fill: T.sub }));
  lines.forEach((l, i) => c.add(`<g class="${c.anim('rise', 0.4 + i * 0.25)}">${c.text(64, 146 + i * 48, l, { size: 34, weight: 700 })}</g>`));
  c.add(`<rect class="${c.anim('blink', 0, { duration: 1, timing: 'steps(1)' })}" x="${SIZE.full - 60}" y="34" width="12" height="20" fill="${T.text}"/>`);
  return c;
}

// A tiny runner game drawn in squares: the dino jumps each cactus forever, and the score ticks up.
const DINO = [
  '..........XXXXXXXX', '..........XX.XXXXX', '..........XXXXXXXX', '..........XXXXXXXX', '..........XXXXX...', '..........XXXXXXX.',
  'X........XXXXX....', 'X......XXXXXXXXX..', 'XX...XXXXXXXXX.X..', 'XXXXXXXXXXXXXX....', '.XXXXXXXXXXXXX....', '..XXXXXXXXXXX.....',
  '...XXXXXXXXX......', '....XXXXXXX.......',
];
const LEGS = [['....XX..XX........', '....X....X........', '....XX...XX.......'], ['....XX..XX........', '....XX....X.......', '.........XX.......']];
const CACTUS = ['..X..', '.XXX.', '.XXX.X', 'XXXXX', 'XXXXX', '.XXX.', '.XXX.', '.XXX.', '.XXX.'];
export function game(theme) {
  const c = new Card(theme, SIZE.full, 300, { title: 'Wanna play a game? A dino made of squares jumps over cacti while the score counts up.' });
  const T = c.T, P = 6, GY = 236, DX = 150, LOOP = 2.6;
  const cells = (rows, ox, oy) => rows.flatMap((r, y) => [...r].map((ch, x) => ch === 'X' ? [ox + x * P, oy + y * P] : null).filter(Boolean));
  c.add(c.text(32, 50, 'Wanna play a game?', { size: 22, weight: 700 }), c.text(32, 78, 'Press space on github.com... just kidding, it plays itself.', { size: 15, fill: T.sub }));
  // Ground: two strips of dots that scroll left.
  const ground = []; for (let x = 0; x < SIZE.full * 2; x += 22) ground.push([x + (x % 3) * 3, GY + 14 + (x % 2) * 6]);
  c.extraCss.push(`@keyframes run{to{transform:translateX(-${SIZE.full}px)}}`, `.gr{animation:run ${LOOP * 3}s linear infinite}`);
  c.defs.push(`<clipPath id="play"><rect x="16" y="90" width="${SIZE.full - 32}" height="200"/></clipPath>`);
  const play = [];
  play.push(`<rect x="16" y="${GY + 6}" width="${SIZE.full - 32}" height="2" fill="${T.sub}"/>`, `<g class="gr">${c.squares(ground, 3, T.sub, { r: 0 })}</g>`);
  // Clouds drifting slowly.
  const cloud = ['..XXX...', '.XXXXXX.', 'XXXXXXXX'];
  c.extraCss.push(`@keyframes drift{from{transform:translateX(${SIZE.full}px)}to{transform:translateX(-200px)}}`);
  [[0, 120, 18], [-9, 150, 24]].forEach(([d, y, s], i) => { c.extraCss.push(`.cl${i}{animation:drift ${s}s linear ${d}s infinite}`); play.push(`<g class="cl${i}">${c.squares(cells(cloud, 0, y), 5, T.lv[2], { r: 1 })}</g>`); });
  // Cactus: crosses the screen once per loop; the dino jumps as it passes.
  const cactusH = CACTUS.length * P, travel = SIZE.full + 60, hit = (SIZE.full - DX - 40) / travel;
  c.extraCss.push(`@keyframes cactus{from{transform:translateX(${SIZE.full}px)}to{transform:translateX(-60px)}}`, `.ca{animation:cactus ${LOOP}s linear infinite}`,
    `@keyframes jump{0%,${(hit * 100 - 12).toFixed(1)}%{transform:none}${(hit * 100).toFixed(1)}%{transform:translateY(-96px)}${(hit * 100 + 12).toFixed(1)}%,100%{transform:none}}`,
    `.ju{animation:jump ${LOOP}s cubic-bezier(.3,0,.7,1) infinite}`,
    `@keyframes legA{0%,49%{opacity:1}50%,100%{opacity:0}}`, `.lA{animation:legA .24s steps(1) infinite}`, `.lB{animation:legA .24s steps(1) .12s infinite}`);
  play.push(`<g class="ca">${c.squares(cells(CACTUS, 0, GY + 6 - cactusH), P, T.lv[3], { r: 1 })}</g>`);
  const dinoY = GY + 6 - (DINO.length + 3) * P;
  play.push(`<g class="ju">${c.squares(cells(DINO, DX, dinoY), P, T.text, { r: 1 })}` +
    LEGS.map((legs, i) => `<g class="${i ? 'lB' : 'lA'}">${c.squares(cells(legs, DX, dinoY + DINO.length * P), P, T.text, { r: 1 })}</g>`).join('') + '</g>');
  c.add(`<g clip-path="url(#play)">${play.join('')}</g>`);
  // Score: each digit is a reel of 0-9 that steps up; the ones turn every 0.1 s, the tens every second, and so on.
  const reel = '0123456789'.split(''), SX = SIZE.full - 200;
  c.add(c.text(SX - 56, 50, 'HI', { size: 20, fill: T.sub }));
  c.defs.push(`<clipPath id="sc"><rect x="${SX}" y="31" width="${5 * 14}" height="26"/></clipPath>`);
  c.extraCss.push(`@keyframes reel{to{transform:translateY(-260px)}}`);
  const digits = [];
  for (let k = 0; k < 5; k++) {
    const period = 0.1 * 10 ** (4 - k) * 10;
    c.extraCss.push(`.d${k}{animation:reel ${period}s steps(10) infinite}`);
    digits.push(`<g class="d${k}">${reel.map((d, i) => c.text(SX + k * 14, 50 + i * 26, d, { size: 22, weight: 700 })).join('')}</g>`);
  }
  c.add(`<g clip-path="url(#sc)">${digits.join('')}</g>`);
  return c;
}

// A movie or documentary: its GIF (a flipbook of frames) or else the YouTube trailer thumbnail, with a play button
// and the trailer length, then type, year, title, tagline, why it is worth watching, and the lesson.
export function movie(theme, m, i, thumb, frames = []) {
  const W = SIZE.half, MW = W - 32, MH = Math.round(MW * 9 / 16), H = 640;
  const c = new Card(theme, W, H, { title: `${m.name} (${m.year}), ${m.type.toLowerCase()}. "${m.tagline}" ${m.text} Lesson: ${m.lesson}` });
  const T = c.T, CL = `mv${i}`;
  c.defs.push(`<clipPath id="${CL}"><rect x="16" y="16" width="${MW}" height="${MH}" rx="10"/></clipPath>`,
    `<linearGradient id="${CL}g" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></linearGradient>`);
  // The picture: the GIF where there is one (a flipbook of frames, 8 a second), otherwise the trailer thumbnail.
  let pic = `<image x="16" y="16" width="${MW}" height="${MH}" href="${thumb}" preserveAspectRatio="xMidYMid slice"/>`;
  if (frames.length) {
    const n = frames.length, step = 1 / 8, dur = n * step;
    c.extraCss.push(`@keyframes ${CL}f{0%{opacity:1}${(100 / n).toFixed(3)}%,100%{opacity:0}}`,
      `.${CL}f{opacity:0;animation:${CL}f ${dur.toFixed(3)}s step-end infinite}`);
    // The first frame stays underneath, so there is never a blank moment.
    pic = `<image x="16" y="16" width="${MW}" height="${MH}" href="${frames[0]}" preserveAspectRatio="xMidYMid slice"/>` +
      frames.map((f, k) => `<image class="${CL}f" style="animation-delay:${(-((dur - k * step) % dur)).toFixed(3)}s" x="16" y="16" width="${MW}" height="${MH}" href="${f}" preserveAspectRatio="xMidYMid slice"/>`).join('');
  }
  c.add(`<g clip-path="url(#${CL})">${pic}<rect x="16" y="16" width="${MW}" height="${MH}" fill="url(#${CL}g)"/></g>`,
    `<rect x="16.5" y="16.5" width="${MW - 1}" height="${MH - 1}" rx="10" fill="none" stroke="${T.border}"/>`);
  // Play button and "Trailer · 2:31".
  const by = 16 + MH - 58;
  c.add(`<g class="${c.anim('pop', 0.3 + (i % 2) * 0.15)}"><rect x="32" y="${by}" width="60" height="42" rx="11" fill="#FF0000"/><path d="M55 ${by + 11}v20l17-10z" fill="#FFFFFF"/></g>`);
  const label = `${m.watch ?? 'Watch trailer'} · ${m.length}`, lw = textWidth(label, 15) + 24;
  c.add(`<rect x="${W - 32 - lw}" y="${by + 6}" width="${lw}" height="30" rx="8" fill="#000000" fill-opacity=".72"/>`,
    c.text(W - 32 - lw / 2, by + 26, label, { size: 15, anchor: 'middle', fill: '#FFFFFF' }));
  // Type, year, title, tagline.
  let y = 16 + MH + 32, x = 16;
  for (const [k, chip] of [m.type.toUpperCase(), String(m.year)].entries()) {
    const cw = textWidth(chip, 13) + 20;
    c.add(`<rect x="${x}" y="${y - 17}" width="${cw}" height="24" rx="6" fill="${k ? 'none' : T.lv[1]}" stroke="${k ? T.border : 'none'}"/>`, c.text(x + cw / 2, y, chip, { size: 13, anchor: 'middle', weight: k ? 400 : 700, fill: k ? T.sub : T.text }));
    x += cw + 8;
  }
  c.add(c.fit(16, y + 40, m.name, MW, { size: 26, weight: 700 }), c.fit(16, y + 68, `"${m.tagline}"`, MW, { size: 16, fill: T.ink }));
  c.wrap(m.text, MW, 15).slice(0, 5).forEach((line, k) => c.add(c.text(16, y + 100 + k * 22, line, { size: 15, fill: T.sub })));
  // Lesson.
  c.add(`<line x1="16" x2="${W - 16}" y1="${H - 58}" y2="${H - 58}" stroke="${T.border}"/>`,
    c.sq(16, H - 40, 16, T.ink, { r: 4, cls: c.anim('pop', 0.8) }), c.fit(42, H - 26, `Lesson: ${m.lesson}`, MW - 30, { size: `Lesson: ${m.lesson}`.length * 9 > MW - 30 ? 14 : 15, weight: 700 }));
  return c;
}
