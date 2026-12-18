// GitHub numbers: stats, languages, contributions, summary, README activity, star history, trophies, repos.
import { Card, SIZE, fmt, drawIcon, LANG_COLOR, textWidth, brandColor } from './lib.mjs';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const niceDate = d => { const [y, m, day] = d.split('-').map(Number); return `${MONTHS[m - 1]} ${day}, ${y}`; };
const shortDate = d => { const [, m, day] = d.split('-').map(Number); return `${MONTHS[m - 1]} ${day}`; };

// Commits, PRs, issues, stars and repos as towers of blocks (log scale).
export function stats(theme, { gh, sample }) {
  const items = [['Commits', gh.commits], ['PRs', gh.prs], ['Issues', gh.issues], ['Stars', gh.stars], ['Repos', gh.repoCount]];
  const c = new Card(theme, SIZE.half, 440, { title: 'GitHub stats', desc: items.map(([k, v]) => `${k}: ${fmt(v)}`).join(', '), sample });
  const T = c.T, BASE = 372, BH = 24, BP = 28, W = 116;
  c.add(c.text(28, 48, 'GitHub stats', { size: 24, weight: 700 }), c.text(SIZE.half - 28, 48, 'log scale', { size: 15, fill: T.sub, anchor: 'end' }));
  items.forEach(([label, n], i) => {
    const blocks = Math.max(1, Math.min(10, Math.ceil(Math.log2(n + 1)))), x = 28 + i * W + 8;
    for (let b = 0; b < blocks; b++) {
      const lv = 1 + Math.min(3, Math.floor((b / 10) * 4));
      c.add(`<rect x="${x}" y="${BASE - (b + 1) * BP}" width="${W - 24}" height="${BH}" rx="5" fill="${T.lv[lv]}" class="${c.anim('drop', 0.2 + i * 0.25 + b * 0.09)}"/>`);
    }
    c.add(`<g class="${c.anim('rise', 0.4 + i * 0.25 + blocks * 0.09)}">${c.text(x + (W - 24) / 2, BASE - blocks * BP - 12, fmt(n), { size: 22, weight: 700, anchor: 'middle' })}</g>`);
    c.add(c.text(x + (W - 24) / 2, BASE + 32, label, { size: 17, fill: T.sub, anchor: 'middle' }));
  });
  return c;
}

// 100 squares, each 1% of the code in public repos.
export function languages(theme, { gh, sample }) {
  const total = Object.values(gh.languages).reduce((a, b) => a + b, 0);
  const sorted = Object.entries(gh.languages).sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 6).map(r => [...r]), rest = total - top.reduce((n, [, v]) => n + v, 0);
  const rows = [...top, ...(rest > 0 ? [['Other', rest]] : [])];
  // Largest-remainder rounding so the squares add up to exactly 100.
  const raw = rows.map(([, v]) => (v / total) * 100), pct = raw.map(Math.floor);
  raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]).slice(0, 100 - pct.reduce((a, b) => a + b, 0)).forEach(([, i]) => pct[i]++);
  // Languages that round to 0% join "Other".
  for (let i = rows.length - 1; i >= 0; i--) if (!pct[i] && rows[i][0] !== 'Other') {
    const o = rows.findIndex(r => r[0] === 'Other');
    if (o < 0) { rows.push(['Other', 0]); pct.push(0); }
    rows.at(o < 0 ? -1 : o)[1] += rows[i][1]; rows.splice(i, 1); pct.splice(i, 1);
  }
  const c = new Card(theme, SIZE.half, 440, { title: 'Languages', desc: rows.map(([k], i) => `${k} ${pct[i]}%`).join(', '), sample });
  const T = c.T, colors = [T.lv[4], T.lv[3], T.lv[2], T.lv[1], T.sub, T.border, T.text];
  c.add(c.text(28, 48, 'Languages', { size: 24, weight: 700 }), c.text(SIZE.half - 28, 48, 'public repos', { size: 15, fill: T.sub, anchor: 'end' }));
  let k = 0;
  pct.forEach((p, i) => {
    for (let j = 0; j < p; j++, k++) {
      const x = 28 + (k % 10) * 31, y = 80 + Math.floor(k / 10) * 31;
      c.add(c.sq(x, y, 26, T.lv[0]), c.sq(x, y, 26, colors[i], { cls: c.anim('pop', 0.15 + k * 0.024) }));
    }
  });
  rows.forEach(([name], i) => {
    const y = 104 + i * 42;
    c.add(c.sq(368, y - 15, 18, colors[i]), c.fit(396, y, name, 150, { size: 18 }), c.text(SIZE.half - 28, y, `${pct[i]}%`, { size: 18, weight: 700, anchor: 'end' }));
  });
  return c;
}

export function currentStreak(calendar) {
  let i = calendar.length - 1;
  if (!calendar[i].count) i--; // today may still be empty
  let n = 0, to = calendar[i]?.date;
  while (i >= 0 && calendar[i].count) { n++; i--; }
  return { days: n, from: n ? calendar[i + 1].date : null, to: n ? to : null };
}

// The year graph; the longest streak of the year lights up day by day.
export function streak(theme, { gh, sample, longest }) {
  const cal = gh.calendar, year = cal.reduce((n, d) => n + d.count, 0), best = longest(cal), now = currentStreak(cal);
  const c = new Card(theme, SIZE.full, 330, {
    title: 'Contributions in the last year',
    desc: `${fmt(year)} contributions in the last year. Current streak ${now.days} days. Longest streak this year ${best.days} days${best.days ? `, ${niceDate(best.from)} to ${niceDate(best.to)}` : ''}.`, sample,
  });
  const T = c.T, P = 16.5, S = 13.5, X0 = 64, Y0 = 102;
  c.add(c.text(28, 48, 'Contributions', { size: 24, weight: 700 }), c.text(28 + textWidth('Contributions ', 24), 48, 'last 12 months', { size: 17, fill: T.sub }));
  ['Mon', 'Wed', 'Fri'].forEach((d, i) => c.add(c.text(28, Y0 + (1 + i * 2) * P + 11, d, { size: 13, fill: T.sub })));
  const start = new Date(cal[0].date + 'T00:00:00Z').getUTCDay();
  const weeks = [];
  cal.forEach((d, i) => { const k = i + start, w = Math.floor(k / 7); (weeks[w] ??= []).push({ ...d, dow: k % 7 }); });
  let lastMonth = -1;
  weeks.forEach((days, w) => {
    const m = Number(days[0].date.slice(5, 7)) - 1;
    if (m !== lastMonth && days[0].date.slice(8) <= '07' && w < weeks.length - 2) { c.add(c.text(X0 + w * P, Y0 - 12, MONTHS[m], { size: 13, fill: T.sub })); }
    if (days[0].date.slice(8) <= '07') lastMonth = m;
    const byLevel = [[], [], [], [], []];
    days.forEach(d => byLevel[d.level].push([X0 + w * P, Y0 + d.dow * P]));
    byLevel.forEach((cells, l) => c.add(c.squares(cells, S, T.lv[l], { r: 2.5, cls: l ? c.anim('show', 0.1 + w * 0.02) : '' })));
  });
  // Longest streak, one day at a time.
  if (best.days) {
    const ids = new Map(cal.map((d, i) => [d.date, i]));
    for (let i = ids.get(best.from), k = 0; i <= ids.get(best.to); i++, k++) {
      const pos = i + start, x = X0 + Math.floor(pos / 7) * P, y = Y0 + (pos % 7) * P;
      c.add(`<rect x="${x - 2}" y="${y - 2}" width="${S + 4}" height="${S + 4}" rx="3.5" fill="${T.lv[4]}" stroke="${T.text}" stroke-width="1.5" class="${c.anim('pop', 1.6 + k * 0.22)}"/>`);
    }
  }
  const gx = X0 + 53 * P;
  c.add(c.text(gx - 4, 252, 'More', { size: 13, fill: T.sub, anchor: 'end' }));
  T.lv.slice().reverse().forEach((col, i) => c.add(c.sq(gx - 52 - i * 17, 240, 13.5, col, { r: 2.5 })));
  c.add(c.text(gx - 52 - 5 * 17 - 6, 252, 'Less', { size: 13, fill: T.sub, anchor: 'end' }));
  const R = 990, rows = [
    [fmt(year), 'contributions', 'in the last year'],
    [`${now.days} days`, 'current streak', now.days ? `${shortDate(now.from)} to ${shortDate(now.to)}` : 'start one today'],
    [`${best.days} days`, 'longest this year', best.days ? `${shortDate(best.from)} to ${shortDate(best.to)}` : ''],
  ];
  c.add(`<rect x="${R - 26}" y="70" width="2" height="226" fill="${T.border}"/>`);
  rows.forEach(([big, label, sub], i) => {
    const y = 108 + i * 78;
    c.add(`<g class="${c.anim('rise', 0.3 + i * 0.3)}">${c.text(R, y, big, { size: 30, weight: 700, fill: i === 2 ? T.ink : T.text })}${c.text(R, y + 26, label, { size: 16, fill: T.sub })}${c.text(SIZE.full - 28, y, sub, { size: 14, fill: T.sub, anchor: 'end' })}</g>`);
  });
  return c;
}

// Contributions per year, and a few all-time facts.
export function summary(theme, { gh, sample }) {
  const total = gh.years.reduce((n, y) => n + y.total, 0), max = Math.max(...gh.years.map(y => y.total), 1);
  const unit = Math.max(1, Math.ceil(max / 26 / 5) * 5);
  const c = new Card(theme, SIZE.half, 400, {
    title: 'All-time summary', sample,
    desc: `${fmt(total)} contributions since ${gh.createdAt.slice(0, 4)}: ${gh.years.map(y => `${y.year} ${fmt(y.total)}`).join(', ')}. Longest streak ${gh.longestEver.days} days. ${gh.followers} followers.`,
  });
  const T = c.T;
  c.add(c.text(28, 48, 'All-time summary', { size: 24, weight: 700 }), c.text(SIZE.half - 28, 48, `1 square = ${unit}`, { size: 15, fill: T.sub, anchor: 'end' }));
  const years = gh.years.slice(-4);
  years.forEach((y, i) => {
    const yy = 96 + i * 44, n = Math.max(y.total ? 1 : 0, Math.round(y.total / unit));
    c.add(c.text(28, yy + 15, String(y.year), { size: 18, fill: T.sub }));
    for (let k = 0; k < n; k++) c.add(c.sq(92 + k * 15, yy, 12.5, T.lv[1 + Math.min(3, Math.floor((k / 26) * 4))], { r: 2.5, cls: c.anim('pop', 0.2 + i * 0.2 + k * 0.04) }));
    c.add(c.text(92 + n * 15 + 8, yy + 14, fmt(y.total), { size: 18, weight: 700 }));
  });
  const facts = [[fmt(total), 'contributions'], [`${gh.longestEver.days} days`, 'longest streak'], [fmt(gh.followers), 'followers'], [niceDate(gh.createdAt).replace(/ \d+,/, ''), 'on GitHub since']];
  c.add(`<rect x="28" y="${100 + years.length * 44}" width="${SIZE.half - 56}" height="2" fill="${T.border}"/>`);
  facts.forEach(([big, label], i) => {
    const x = 28 + (i % 2) * 300, y = 300 + Math.floor(i / 2) * 58;
    c.add(c.text(x, y, big, { size: 22, weight: 700 }), c.text(x, y + 22, label, { size: 15, fill: T.sub }));
  });
  return c;
}

const monthsBetween = (from, to) => {
  const out = []; let [y, m] = from.split('-').map(Number);
  const [ty, tm] = to.split('-').map(Number);
  while (y < ty || (y === ty && m <= tm)) { out.push(`${y}-${String(m).padStart(2, '0')}`); if (++m > 12) { m = 1; y++; } }
  return out;
};

// Commits to this README repo, per month.
export function readmeActivity(theme, { gh, sample, config }) {
  const months = monthsBetween(gh.createdAt.slice(0, 7), gh.today.slice(0, 7)), counts = months.map(m => gh.readme[m] ?? 0);
  const total = counts.reduce((a, b) => a + b, 0), max = Math.max(...counts, 1), unit = Math.max(1, Math.ceil(max / 14));
  const busiest = months[counts.indexOf(max)];
  const c = new Card(theme, SIZE.half, 400, {
    title: 'README activity', sample,
    desc: `${fmt(total)} commits to ${config.repo} since ${months[0]}. Busiest month ${busiest} with ${max} commits.`,
  });
  const T = c.T, W = SIZE.half - 56, P = W / months.length, S = Math.min(14, P - 2.5), BASE = 330;
  c.add(c.text(28, 48, 'README activity', { size: 24, weight: 700 }), c.text(28, 76, `${fmt(total)} commits to this repo`, { size: 16, fill: T.sub }));
  c.add(c.text(SIZE.half - 28, 48, `1 square = ${unit}`, { size: 15, fill: T.sub, anchor: 'end' }));
  counts.forEach((n, i) => {
    const h = n ? Math.max(1, Math.round(n / unit)) : 0, x = 28 + i * P, cells = [[], [], [], []];
    for (let k = 0; k < h; k++) cells[Math.min(3, Math.floor((k / 14) * 4))].push([x, BASE - (k + 1) * (S + 2.5)]);
    c.add(`<g class="${c.anim('growy', 0.1 + i * 0.03, { origin: 'bottom' })}">${cells.map((cl, l) => c.squares(cl, S, T.lv[l + 1], { r: 2 })).join('')}</g>`);
    c.add(c.sq(x, BASE + 4, S, T.lv[0], { r: 2 }));
    if (months[i].endsWith('-01')) c.add(c.text(x, BASE + 40, months[i].slice(0, 4), { size: 14, fill: T.sub }));
  });
  return c;
}

// Stars on this repo over time.
// Star history as a line chart (like star-history.com): stars on this repo over time, the line drawing itself in.
export function starHistory(theme, { gh, sample, config }) {
  const dates = gh.starDates, total = dates.length, day = d => Date.parse(d + 'T00:00:00Z') / 864e5;
  const H = 460, c = new Card(theme, SIZE.full, H, {
    title: 'Star history', sample,
    desc: `${config.repo} has ${total} stars${dates[0] ? `, the first on ${niceDate(dates[0])}, the latest on ${niceDate(dates.at(-1))}` : ''}.`,
  });
  const T = c.T, L = 96, R = SIZE.full - 40, TOP = 96, BOT = 384;
  c.add(c.text(SIZE.full / 2, 50, 'Star history', { size: 26, weight: 700, anchor: 'middle' }));
  if (!total) { c.add(c.text(SIZE.full / 2, 240, 'No stars yet', { size: 18, fill: T.sub, anchor: 'middle' })); return c; }
  // Time runs from a month before the first star to today.
  const d0 = day(dates[0]) - 30, d1 = day(gh.today), x = d => L + ((d - d0) / (d1 - d0)) * (R - L);
  const step = total > 200 ? 50 : total > 80 ? 20 : 10, top = Math.ceil((total + 1) / step) * step, y = v => BOT - (v / top) * (BOT - TOP);
  // Grid lines and the stars axis.
  for (let v = step; v <= top; v += step) c.add(`<line x1="${L}" x2="${R}" y1="${y(v)}" y2="${y(v)}" stroke="${T.border}" stroke-dasharray="3 6"/>`, c.text(L - 14, y(v) + 5, String(v), { size: 15, fill: T.sub, anchor: 'end' }));
  c.add(`<text x="30" y="${(TOP + BOT) / 2}" font-size="15" fill="${T.sub}" text-anchor="middle" transform="rotate(-90 30 ${(TOP + BOT) / 2})" font-family="JetBrains Mono, monospace">GitHub stars</text>`);
  // Time axis: a label every quarter, the year in place of January.
  const first = new Date((d0 + 1) * 864e5);
  for (let m = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 1)); m.getTime() / 864e5 <= d1; m.setUTCMonth(m.getUTCMonth() + 1)) {
    const mo = m.getUTCMonth(); if (mo % 3) continue;
    const xx = x(m.getTime() / 864e5), label = mo === 0 ? String(m.getUTCFullYear()) : m.toLocaleString('en', { month: 'short', timeZone: 'UTC' });
    c.add(`<line x1="${xx}" x2="${xx}" y1="${BOT}" y2="${BOT + 6}" stroke="${T.sub}"/>`, c.text(xx, BOT + 28, label, { size: 15, weight: mo === 0 ? 700 : 400, fill: mo === 0 ? T.text : T.sub, anchor: 'middle' }));
  }
  c.add(`<line x1="${L}" x2="${R}" y1="${BOT}" y2="${BOT}" stroke="${T.sub}" stroke-width="2"/><line x1="${L}" x2="${L}" y1="${TOP - 10}" y2="${BOT}" stroke="${T.sub}" stroke-width="2"/>`);
  // The line: one point per star, plus the start and today.
  const pts = [[x(d0), y(0)], ...dates.map((d, i) => [x(day(d)), y(i + 1)]), [x(d1), y(total)]];
  const line = 'M' + pts.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join('L');
  const len = Math.round(pts.slice(1).reduce((n, [a, b], i) => n + Math.hypot(a - pts[i][0], b - pts[i][1]), 0)) + 10;
  c.defs.push(`<linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.ink}" stop-opacity=".35"/><stop offset="1" stop-color="${T.ink}" stop-opacity="0"/></linearGradient>`);
  c.extraCss.push(`@keyframes draw{0%{stroke-dashoffset:${len}}30%,100%{stroke-dashoffset:0}}`, `.ln{stroke-dasharray:${len};animation:draw 14s cubic-bezier(.4,0,.2,1) infinite}`);
  c.add(`<path class="${c.anim('show', 1.4)}" d="${line}L${x(d1).toFixed(1)} ${BOT}L${x(d0).toFixed(1)} ${BOT}Z" fill="url(#sh)"/>`);
  c.add(`<path class="ln" d="${line}" fill="none" stroke="${T.ink}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`);
  // A square marker at today, with the total.
  const ex = x(d1), ey = y(total);
  c.add(`<g class="${c.anim('pop', 4.2)}">${c.sq(ex - 7, ey - 7, 14, T.ink, { r: 3 })}</g>`,
    `<g class="${c.anim('rise', 4.4)}">${c.text(ex - 14, ey - 18, `${fmt(total)} stars`, { size: 20, weight: 700, anchor: 'end', fill: T.ink })}</g>`);
  // Legend, top left inside the chart.
  const lw = textWidth(config.repo, 15) + 48;
  c.add(`<rect x="${L + 16}" y="${TOP - 4}" width="${lw}" height="34" rx="8" fill="${T.bg}" stroke="${T.border}"/>`, c.sq(L + 30, TOP + 7, 12, T.ink, { r: 2 }), c.text(L + 52, TOP + 18, config.repo, { size: 15 }));
  c.add(c.text(SIZE.full / 2, H - 22, 'Date', { size: 15, fill: T.sub, anchor: 'middle' }));
  return c;
}

// Trophies with levels at fixed thresholds.
const TROPHY = ['.XXXXXXXXX.', 'XXXXXXXXXXX', 'X.XXXXXXX.X', 'X.XXXXXXX.X', '.XXXXXXXXX.', '..XXXXXXX..', '...XXXXX...', '....XXX....', '.....X.....', '...XXXXX...', '..XXXXXXX..'];
export function trophies(theme, { gh, sample, longest }) {
  const LEVELS = [1, 10, 50, 100, 500, 1000], STREAK = [1, 3, 7, 14, 30, 100];
  const items = [
    ['Commits', gh.commits, LEVELS], ['Contributions', gh.years.reduce((n, y) => n + y.total, 0), LEVELS], ['Stars', gh.stars, LEVELS],
    ['Repos', gh.repoCount, LEVELS], ['Followers', gh.followers, LEVELS], ['Streak', gh.longestEver.days, STREAK],
    ['Pull requests', gh.prs, LEVELS], ['Issues', gh.issues, LEVELS],
  ];
  const level = (v, t) => t.filter(x => v >= x).length;
  const c = new Card(theme, SIZE.full, 300, {
    title: 'Trophies', sample,
    desc: items.map(([k, v, t]) => `${k} ${fmt(v)}, level ${level(v, t)} of 6`).join('. ') + '. Levels start at 1, 10, 50, 100, 500 and 1,000 (streak: 1, 3, 7, 14, 30 and 100 days).',
  });
  const T = c.T;
  c.add(c.text(28, 48, 'Trophies', { size: 24, weight: 700 }), c.text(SIZE.full - 28, 48, 'levels at 1, 10, 50, 100, 500, 1,000', { size: 15, fill: T.sub, anchor: 'end' }));
  items.forEach(([label, v, t], i) => {
    const x = 20 + i * 155, lv = level(v, t), col = lv ? T.lv[Math.min(4, 1 + Math.floor(lv * 0.6))] : T.border;
    c.add(`<rect x="${x}" y="70" width="145" height="210" rx="12" fill="${T.lv[0]}"/>`);
    const cells = [];
    TROPHY.forEach((row, y) => [...row].forEach((ch, xx) => ch === 'X' && cells.push([x + 34 + xx * 7, 86 + y * 7])));
    c.add(c.squares(cells, 6, col, { r: 1, cls: c.anim('pop', 0.2 + i * 0.15) }));
    c.add(c.text(x + 72.5, 192, label, { size: 16, weight: 700, anchor: 'middle' }), c.text(x + 72.5, 216, fmt(v), { size: 16, fill: T.sub, anchor: 'middle' }));
    for (let k = 0; k < 6; k++) c.add(c.sq(x + 21 + k * 18, 238, 13, k < lv ? T.lv[Math.min(4, 1 + Math.floor(k * 0.7))] : T.border, { r: 2.5, cls: k < lv ? c.anim('pop', 0.5 + i * 0.15 + k * 0.1) : '' }));
    c.add(c.text(x + 72.5, 270, `level ${lv}`, { size: 13, fill: T.sub, anchor: 'middle' }));
  });
  return c;
}

// One repository: a third-width card, so six make a 3 x 2 grid.
export function repo(theme, item, i, { gh }) {
  const r = gh.repos[item.name] ?? {}, W = SIZE.third;
  const c = new Card(theme, W, 220, { title: `${item.name}: ${item.text} ${r.language ?? ''}, ${r.stars ?? 0} stars` });
  const T = c.T;
  c.add(drawIcon(c, 'github', 24, 24, 24, T.text), c.fit(60, 43, item.name, W - 120, { size: 19, weight: 700 }));
  c.wrap(item.text, W - 48, 16).slice(0, 3).forEach((l, k) => c.add(c.text(24, 84 + k * 24, l, { size: 16, fill: T.sub })));
  let x = 24;
  if (r.language) {
    c.add(`<circle cx="${x + 6}" cy="186" r="6" fill="${LANG_COLOR[r.language] ?? T.sub}"/>`, c.text(x + 19, 191, r.language, { size: 15 }));
    x += 19 + textWidth(r.language, 15) + 22;
  }
  c.add(drawIcon(c, 'star', x, 177, 16, brandColor('star', T)), c.text(x + 22, 191, fmt(r.stars ?? 0), { size: 15 }));
  x += 22 + textWidth(fmt(r.stars ?? 0), 15) + 22;
  c.add(c.text(x, 191, `${fmt(r.forks ?? 0)} forks`, { size: 15, fill: T.sub }));
  [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([dx, dy], k) => c.add(c.sq(W - 52 + dx * 13, 24 + dy * 13, 10, T.lv[1 + ((k + i) % 4)], { r: 2 })));
  return c;
}
