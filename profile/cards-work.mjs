// "Open to work": a world map made of small squares (assets/worldmap.json, built from Natural Earth's public-domain
// 10m countries in India's point of view, so India includes all of Jammu and Kashmir and Ladakh) with country borders, where I live,
// where I'm from, the countries I'm open to with their main cities, a plane flying India -> Canada, and pixel flags.
// Also the education and languages card.
import fs from 'node:fs';
import { Card, SIZE, textWidth, readable } from './lib.mjs';
import { FW, FH } from './flags.mjs';

const MAP = JSON.parse(fs.readFileSync(new URL('assets/worldmap.json', import.meta.url), 'utf8'));

// A flag in squares; p is the size of one square.
export function flag(c, flags, code, x, y, p) {
  const groups = new Map();
  flags[code].forEach((row, yy) => row.forEach((col, xx) => {
    if (!groups.has(col)) groups.set(col, []);
    groups.get(col).push([x + xx * p, y + yy * p]);
  }));
  return [...groups].map(([col, cells]) => c.squares(cells, p * 0.86, col, { r: p * 0.15 })).join('') +
    `<rect x="${x - 1.5}" y="${y - 1.5}" width="${FW * p + 2}" height="${FH * p + 2}" rx="2.5" fill="none" stroke="${c.T.border}"/>`;
}

// Plane seen from above, nose pointing right, centred on 0,0.
const PLANE = 'M10 0c0-.8-.7-1.5-1.5-1.5H3L-2-9h-2l2.5 7.5H-6l-1.5-2H-9l1 3.5-1 3.5h1.5L-6 1.5h4.5L-4 9h2l5-7.5h5.5C9.3 1.5 10 .8 10 0z';

export function openToWork(theme, { config, flags }) {
  const w = config.work;
  const H = 780, c = new Card(theme, SIZE.full, H, {
    title: `Open to work. Living in ${w.live.city}, ${w.live.country}. From ${w.from.city}, ${w.from.country}. Willing to work in ${w.willing.map(x => `${x.name} (${x.cities.map(k => k.name).join(', ')})`).join(', ')}.`,
  });
  const T = c.T, COLS = MAP.rows[0].length, P = 4, S = 3.3, MX = (SIZE.full - COLS * P) / 2, MY = 116;
  const HOME = readable('#FF4B4B', T), FROM = readable('#FF9933', T), WILL = T.ink;
  // Heading and an "available" light.
  c.add(c.text(40, 56, 'Open to work', { size: 30, weight: 700 }), c.text(40, 88, `Based in ${w.live.city}, ${w.live.country} · from ${w.from.city}, ${w.from.country} · ${w.note}`, { size: 16, fill: T.sub }));
  const aw = textWidth('available now', 15) + 52;
  c.add(`<rect x="${SIZE.full - 40 - aw}" y="34" width="${aw}" height="34" rx="17" fill="none" stroke="${T.border}"/>`,
    `<rect class="${c.anim('blink', 0, { duration: 1.6, timing: 'steps(1)' })}" x="${SIZE.full - 40 - aw + 16}" y="45" width="12" height="12" rx="3" fill="#3FB950"/>`,
    c.text(SIZE.full - 40 - aw + 36, 56, 'available now', { size: 15 }));
  // Land in small squares, sweeping in by bands; marked countries in their colour.
  const plain = new Map(), marked = {};
  MAP.rows.forEach((row, r) => [...row].forEach((ch, col) => {
    if (ch === '.') return;
    const at = [MX + col * P, MY + r * P];
    if (ch === 'x') { const band = Math.floor(col / 24); if (!plain.has(band)) plain.set(band, []); plain.get(band).push(at); }
    else (marked[ch] ??= []).push(at);
  }));
  for (const [band, cells] of plain) c.add(c.squares(cells, S, T.lv[1], { r: 0.6, cls: c.anim('show', 0.1 + band * 0.06) }));
  c.extraCss.push('@keyframes glow{0%,100%{opacity:.6}50%{opacity:1}}');
  Object.entries(marked).forEach(([ch, cells], i) => {
    const col = ch === 'C' ? HOME : ch === 'I' ? FROM : WILL;
    if (ch === 'C' || ch === 'I') c.add(c.squares(cells, S, col, { r: 0.6, cls: c.anim('show', 0.9) }));
    else { c.extraCss.push(`.gl${ch}{animation:glow 3s ease-in-out ${(i * 0.4).toFixed(2)}s infinite}`); c.add(`<g class="gl${ch}">${c.squares(cells, S, col, { r: 0.6 })}</g>`); }
  });
  // Country borders: thin lines in the card colour cut between the squares.
  c.add(`<path d="${MAP.borders}" transform="translate(${MX} ${MY}) scale(${P})" fill="none" stroke="${T.bg}" stroke-width="1.3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`);

  const at = ([lon, lat]) => [MX + ((lon - MAP.lon0) / MAP.step) * P, MY + ((MAP.lat0 - lat) / MAP.step) * P];
  const [tx, ty] = at(w.live.at), [mx, my] = at(w.from.at);
  // The flight: Mumbai -> Toronto over the top. The plane follows the arc (SMIL), the trail draws behind it (CSS), same timing.
  const cx = (mx + tx) / 2, cy = Math.min(my, ty) - 170, arc = `M${mx.toFixed(1)} ${my.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
  let len = 0, prev = [mx, my];
  for (let k = 1; k <= 60; k++) { const t = k / 60, q = [(1 - t) ** 2 * mx + 2 * (1 - t) * t * cx + t * t * tx, (1 - t) ** 2 * my + 2 * (1 - t) * t * cy + t * t * ty]; len += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; }
  len = Math.ceil(len) + 4;
  const DUR = 8, ARRIVE = 0.72;
  c.extraCss.push(`@keyframes trail{0%{stroke-dashoffset:${len};animation-timing-function:cubic-bezier(.45,0,.55,1)}${ARRIVE * 100}%,100%{stroke-dashoffset:0}}`,
    `.trail{stroke-dasharray:${len};animation:trail ${DUR}s infinite}`,
    '@keyframes ping{0%{transform:scale(.6);opacity:1}100%{transform:scale(2.6);opacity:0}}');
  c.defs.push(`<mask id="trailm"><path class="trail" d="${arc}" fill="none" stroke="#fff" stroke-width="5"/></mask>`);
  c.add(`<path d="${arc}" fill="none" stroke="${T.text}" stroke-width="1.6" stroke-dasharray="5 6" opacity=".75" mask="url(#trailm)"/>`);
  c.add(`<g><path d="${PLANE}" fill="${T.text}" stroke="${T.bg}" stroke-width="1" transform="scale(1.25)"/>` +
    `<animateMotion dur="${DUR}s" repeatCount="indefinite" rotate="auto" path="${arc}" calcMode="spline" keyPoints="0;1;1" keyTimes="0;${ARRIVE};1" keySplines=".45 0 .55 1;0 0 1 1"/>` +
    `<animate attributeName="opacity" dur="${DUR}s" repeatCount="indefinite" values="0;1;1;0;0" keyTimes="0;0.04;${ARRIVE};${ARRIVE + 0.06};1"/></g>`);
  // Cities: a dot and a small name.
  const city = (k, col) => {
    const [x, y] = at(k.at), right = k.side !== 'l', dy = k.dy ?? 0;
    return `<g class="${c.anim('rise', 1.4)}"><rect x="${x - 2.5}" y="${y - 2.5}" width="5" height="5" rx="1" fill="${T.text}" stroke="${col}" stroke-width="1.2"/>` +
      `<line x1="${x}" y1="${y}" x2="${x + (right ? 8 : -8)}" y2="${y + dy}" stroke="${T.sub}" stroke-width=".8"/>` +
      c.text(x + (right ? 11 : -11), y + dy + 4, k.name, { size: 11, anchor: right ? 'start' : 'end', fill: T.text }) + '</g>';
  };
  for (const v of w.willing) for (const k of v.cities) c.add(city(k, WILL));
  for (const k of w.live.cities ?? []) c.add(city(k, HOME));
  for (const k of w.from.cities ?? []) c.add(city(k, FROM));
  // Pins and the two big labels with flags.
  const pin = (x, y, col, delay) => `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" rx="2.5" fill="${col}" stroke="${T.bg}" stroke-width="2"/>` +
    `<rect x="${x - 8}" y="${y - 8}" width="16" height="16" rx="4" fill="none" stroke="${col}" stroke-width="2" style="transform-box:fill-box;transform-origin:center;animation:ping 2s ease-out ${delay}s infinite"/>`;
  const label = (x, y, code, top, bottom, col) => {
    const lw = Math.max(textWidth(top, 15), textWidth(bottom, 13)) + 88;
    return `<g class="${c.anim('rise', 1.2)}"><rect x="${x}" y="${y}" width="${lw}" height="50" rx="10" fill="${T.bg}" stroke="${col}" stroke-width="1.5"/>${flag(c, flags, code, x + 11, y + 9.5, 1.75)}` +
      c.text(x + 78, y + 22, top, { size: 15, weight: 700 }) + c.text(x + 78, y + 40, bottom, { size: 13, fill: T.sub }) + '</g>';
  };
  c.add(pin(tx, ty, HOME, 0), pin(mx, my, FROM, 1));
  c.add(label(tx - 250, ty + 54, 'CA', `${w.live.city}, ${w.live.country}`, 'living here', HOME));
  c.add(label(mx - 120, my + 70, 'IN', `${w.from.city}, ${w.from.country}`, 'where I am from', FROM));
  // Bottom strip: legend, then a flag tile for each country.
  const Y = MY + MAP.rows.length * P + 22;
  c.add(`<line x1="40" x2="${SIZE.full - 40}" y1="${Y - 6}" y2="${Y - 6}" stroke="${T.border}"/>`);
  [[HOME, 'Living in'], [FROM, 'From'], [WILL, 'Willing to work in']].forEach(([col, text], i) => {
    const x = 40 + i * 190;
    c.add(c.sq(x, Y + 12, 14, col, { r: 3 }), c.text(x + 24, Y + 25, text, { size: 15, fill: T.sub }));
  });
  c.add(c.text(SIZE.full - 40, Y + 25, 'Mumbai to Toronto', { size: 15, fill: T.sub, anchor: 'end' }));
  const tiles = [['CA', w.live.country, HOME], ['IN', w.from.country, FROM], ...w.willing.map(v => [v.code, v.name, WILL])];
  const G = 12, TW = (SIZE.full - 80 - (tiles.length - 1) * G) / tiles.length;
  tiles.forEach(([code, name, col], i) => {
    const x = 40 + i * (TW + G), y = Y + 46;
    c.add(`<g class="${c.anim('pop', 1.6 + i * 0.1, { duration: 0.5, count: 1 })}"><rect x="${x}" y="${y}" width="${TW}" height="92" rx="10" fill="${T.lv[0]}" stroke="${i < 2 ? col : T.border}"/>` +
      flag(c, flags, code, x + (TW - FW * 2.5) / 2, y + 12, 2.5) + c.fit(x + TW / 2, y + 80, name, TW - 12, { size: 14, anchor: 'middle' }) + '</g>');
  });
  return c;
}

// Education on the left (a timeline), languages on the right (filled squares for how well I speak each).
export function education(theme, { config, flags }) {
  const { schools, languages } = config.education;
  const H = 120 + Math.max(schools.length * 96, languages.length * 64) + 20;
  const c = new Card(theme, SIZE.full, H, {
    title: `Education: ${schools.map(s => `${s.program}, ${s.school}, ${s.place} (${s.year})`).join('; ')}. Languages: ${languages.map(l => `${l.name} (${l.level})`).join(', ')}.`,
  });
  const T = c.T, SPLIT = 760;
  c.add(c.text(40, 56, 'Education', { size: 26, weight: 700 }), c.text(SPLIT + 40, 56, 'Languages', { size: 26, weight: 700 }));
  c.add(`<line x1="${SPLIT}" x2="${SPLIT}" y1="36" y2="${H - 30}" stroke="${T.border}" stroke-width="2"/>`);
  // Timeline.
  const top = 100;
  c.add(`<line x1="58" x2="58" y1="${top}" y2="${top + (schools.length - 1) * 96}" stroke="${T.border}" stroke-width="3"/>`);
  schools.forEach((s, i) => {
    const y = top + i * 96;
    c.add(`<g class="${c.anim('rise', 0.2 + i * 0.2)}">${c.sq(48, y - 10, 20, i === 0 ? T.ink : T.lv[2], { r: 5 })}` +
      c.text(90, y + 6, s.program, { size: 20, weight: 700 }) + c.text(SPLIT - 40, y + 6, s.year, { size: 18, weight: 700, anchor: 'end', fill: T.ink }) +
      flag(c, flags, s.flag, 90, y + 22, 1.2) + c.text(140, y + 38, `${s.school} · ${s.place}`, { size: 15, fill: T.sub }) + '</g>');
  });
  // Languages: five squares each.
  const LEVEL = { native: 5, fluent: 5, professional: 4, conversational: 3, basic: 2, learning: 1 };
  languages.forEach((l, i) => {
    const y = top + i * 64, n = LEVEL[l.level] ?? 1;
    c.add(c.text(SPLIT + 40, y + 6, l.name, { size: 20, weight: 700 }), c.text(SPLIT + 40, y + 30, l.level, { size: 14, fill: T.sub }));
    for (let k = 0; k < 5; k++) c.add(c.sq(SIZE.full - 40 - (5 - k) * 30, y - 12, 22, k < n ? T.lv[Math.min(4, 1 + k)] : T.lv[0], { r: 4, cls: k < n ? c.anim('pop', 0.3 + i * 0.15 + k * 0.08) : '' }));
  });
  return c;
}
