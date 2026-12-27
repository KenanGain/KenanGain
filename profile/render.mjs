// Draws every card (light and dark) into profile/cards/ and writes README.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { DISPLAY, rng, esc, longest, usePalette, THEMES, STYLE } from './lib.mjs';
import * as intro from './cards-intro.mjs';
import * as st from './cards-stats.mjs';
import * as more from './cards-more.mjs';
import * as gs from './cards-gitstats.mjs';
import * as work from './cards-work.mjs';
import { rasterFlags } from './flags.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
// --out <folder> draws the cards somewhere else and leaves README.md alone (npm run palettes uses it for the preview).
const outArg = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : null;
const CARDS = outArg ? path.resolve(HERE, outArg) : path.join(HERE, 'cards');
const read = f => JSON.parse(fs.readFileSync(path.join(HERE, f)));
const config = read('config.json');
const contact = read('contact.json');
const social = fs.existsSync(path.join(HERE, 'data/social.json')) ? read('data/social.json') : {};
const hasGithub = fs.existsSync(path.join(HERE, 'data/github.json'));
const gh = hasGithub ? read('data/github.json') : sampleGithub();
const sample = !hasGithub;
// Colour scheme: config.palette, or `node render.mjs --palette red` to try another one.
STYLE.border = !process.argv.includes('--no-border') && config.border !== false;
const argPalette = process.argv.includes('--palette') ? process.argv[process.argv.indexOf('--palette') + 1] : null;
usePalette(argPalette ?? config.palette ?? 'mono');
const resolveUrl = u => u?.startsWith('contact:') ? contact.find(c => c.id === u.slice(8))?.url : u;

// Made-up numbers for a first run without a token. Every card that uses them says "Sample data".
function sampleGithub() {
  const r = rng('sample'), today = new Date().toISOString().slice(0, 10), calendar = [];
  for (let i = 370; i >= 0; i--) {
    const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10), v = r();
    calendar.push({ date: d, count: v > 0.55 ? Math.ceil(v * 8) : 0, level: v > 0.55 ? Math.min(4, Math.ceil((v - 0.55) * 9)) : 0 });
  }
  while (new Date(calendar[0].date + 'T00:00:00Z').getUTCDay() !== 0) calendar.shift();
  const readme = {}, y = Number(today.slice(0, 4));
  for (let yy = y - 2; yy <= y; yy++) for (let m = 1; m <= 12; m++) readme[`${yy}-${String(m).padStart(2, '0')}`] = Math.floor(r() * 20);
  return {
    today, createdAt: `${y - 2}-01-15`, followers: 40, commits: 500, prs: 6, issues: 3, stars: 50, repoCount: 30,
    languages: { TypeScript: 50, Python: 30, JavaScript: 15, HTML: 5 }, years: [y - 2, y - 1, y].map(year => ({ year, total: Math.floor(100 + r() * 300) })),
    calendar, longestEver: longest(calendar), repos: {}, starDates: [`${y - 1}-03-01`, `${y - 1}-06-01`, `${y}-02-01`], readme,
  };
}

// Photo to an N x N grid: -1 for removed background, otherwise 0 (dark) to 1 (bright).
async function avatarGrid() {
  const { photo, crop, grid: N = 40, removeBackground = true } = config.header;
  const { data } = await sharp(path.join(HERE, photo)).extract({ left: crop.left, top: crop.top, width: crop.size, height: crop.size })
    .resize(N, N, { kernel: 'lanczos3' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => { const i = (y * N + x) * 3; return [data[i], data[i + 1], data[i + 2]]; };
  const lum = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b, sat = c => Math.max(...c) - Math.min(...c);
  // Background: pale, grey cells joined to the edge.
  const bg = Array.from({ length: N }, () => Array(N).fill(false)), stack = [];
  for (let i = 0; i < N; i++) stack.push([i, 0], [i, N - 1], [0, i], [N - 1, i]);
  while (removeBackground && stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= N || y >= N || bg[y][x]) continue;
    const c = px(x, y);
    if (sat(c) > 34 || lum(c) < 150) continue;
    bg[y][x] = true;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  const ls = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!bg[y][x]) ls.push(lum(px(x, y)));
  ls.sort((a, b) => a - b);
  const lo = ls[Math.floor(ls.length * 0.04)], hi = ls[Math.floor(ls.length * 0.96)];
  const grid = Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x) =>
    bg[y][x] ? -1 : Math.max(0, Math.min(1, (lum(px(x, y)) - lo) / (hi - lo)))));
  // The photo's own colours, rounded to 16 steps a channel so squares of one colour share a path.
  const q = v => Math.min(255, Math.round(v / 17) * 17).toString(16).padStart(2, '0');
  grid.colors = Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x) => bg[y][x] ? null : '#' + px(x, y).map(q).join('').toUpperCase()));
  return grid;
}

// trim: cut the empty margin some badge files have, so every badge fills its box.
const dataUri = async (file, w, h, fmt = 'png', trim = false) => {
  let src = file;
  if (trim) src = await sharp(file).trim({ threshold: 12 }).toBuffer().catch(() => file);
  const img = sharp(src, { limitInputPixels: false }).resize(w, h, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } });
  const buf = fmt === 'png' ? await img.png({ compressionLevel: 9, palette: true }).toBuffer() : await img.jpeg({ quality: 70, mozjpeg: true }).toBuffer();
  return `data:image/${fmt === 'png' ? 'png' : 'jpeg'};base64,${buf.toString('base64')}`;
};

// ---- Draw the cards ----
const artistPics = await Promise.all((social.spotify?.artists ?? []).slice(0, 5).map(a => a.image && fs.existsSync(path.join(HERE, a.image)) ? dataUri(path.join(HERE, a.image), 200, 200, 'jpeg') : null));
const ctx = { config, contact, social, gh, sample, longest, avatar: await avatarGrid(), artistPics, flags: await rasterFlags() };
const jobs = []; // [name, (theme) => Card]
const add = (name, fn) => { jobs.push([name, fn]); return name; };

add('header', t => intro.header(t, ctx));
add('about', t => intro.about(t, ctx));
add('open-to-work', t => work.openToWork(t, ctx));
add('education', t => work.education(t, ctx));
add('opinion', t => more.opinion(t, ctx));
config.connect.forEach((item, i) => add(`connect-${item.icon}`, t => intro.connect(t, item, i)));
for (const group of ['cloud', 'ai']) for (const [i, item] of config.certs[group].entries()) {
  const badge = await dataUri(path.join(REPO, 'badges', item.badge), 256, 256, 'png', true);
  add(`cert-${item.id}`, t => intro.cert(t, item, i, badge));
}
add('why', t => intro.why(t, ctx));
add('roadmap', t => intro.roadmap(t, ctx));
add('stats', t => st.stats(t, ctx));
add('languages', t => st.languages(t, ctx));
add('streak-ring', t => gs.streakRing(t, ctx));
add('rank', t => gs.rank(t, ctx));
add('langs-repo', t => gs.langsByRepo(t, ctx));
add('langs-commit', t => gs.langsByCommit(t, ctx));
add('activity', t => gs.activity(t, ctx));
add('repo-activity', t => gs.repoActivity(t, ctx));
add('streak', t => st.streak(t, ctx));
add('summary', t => st.summary(t, ctx));
add('readme-activity', t => st.readmeActivity(t, ctx));
add('star-history', t => st.starHistory(t, ctx));
add('trophies', t => st.trophies(t, ctx));
config.repos.forEach((item, i) => add(`repo-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, t => st.repo(t, item, i, ctx)));
add('showcase', t => more.showcase(t, ctx));
config.projects.forEach((p, i) => add(`project-${p.id}`, t => more.project(t, p, i)));
for (const [i, v] of config.videos.entries()) {
  const thumb = await dataUri(path.join(HERE, 'assets/thumbs', `${v.id}.jpg`), 480, 270, 'jpeg');
  add(`video-${v.id.toLowerCase()}`, t => more.video(t, v, i, thumb));
}
for (const [i, m] of (config.movies ?? []).entries()) {
  const thumb = await dataUri(path.join(HERE, 'assets/thumbs', `${m.trailer}.jpg`), 640, 360, 'jpeg');
  const fdir = path.join(HERE, 'assets/movies', m.id);
  const frames = fs.existsSync(fdir) ? await Promise.all(fs.readdirSync(fdir).sort().map(f => dataUri(path.join(fdir, f), 480, 270, 'jpeg'))) : [];
  add(`movie-${m.id}`, t => more.movie(t, m, i, thumb, frames));
}
const S = social, so = config.socials;
const SOCIAL = [
  ['instagram', { name: 'Instagram', icon: 'instagram', note: '@knightgamer87', stats: [[so.instagram.posts, 'posts'], [so.instagram.followers, 'followers']] }],
  ['discord', { name: 'Discord', icon: 'discord', note: 'Knight Gamer community', stats: S.discord && [[S.discord.members, 'members'], [S.discord.online, 'online']] }],
  ['youtube', { name: 'YouTube', icon: 'youtube', note: '@KnightGamer87', stats: S.youtube && [[S.youtube.subscribers, 'subscribers'], [S.youtube.views, 'views'], [S.youtube.videos, 'videos']] }],
  ['leetcode', { name: 'LeetCode', icon: 'leetcode', note: `${S.leetcode?.all ?? 'Problems'} solved`, stats: S.leetcode && [[S.leetcode.easy, 'easy'], [S.leetcode.medium, 'medium'], [S.leetcode.hard, 'hard']] }],
  ['steam', { name: 'Steam', icon: 'steam', note: 'Kenan Gain', stats: S.steam && [[S.steam.level, 'level'], [S.steam.since, 'member since']] }],
  ['devto', { name: 'DEV', icon: 'devdotto', note: S.devto?.latest ? `Latest: ${S.devto.latest}` : '@kenangain', stats: S.devto && [[S.devto.posts, 'posts'], [S.devto.reactions, 'reactions']] }],
  ['stackoverflow', { name: 'Stack Overflow', icon: 'stackoverflow', note: 'Kenan Gain', stats: S.stackoverflow && [[S.stackoverflow.reputation, 'reputation'], [S.stackoverflow.badges, 'badges']] }],
  ['github', { name: 'GitHub', icon: 'github', note: '@KenanGain', stats: [[gh.followers, 'followers'], [gh.repoCount, 'repos'], [gh.stars, 'stars']] }],
  ['stardev', { name: 'Stardev', icon: 'star', note: 'Developer rankings by language', stats: null }],
];
SOCIAL.forEach(([id, s], i) => add(`social-${id}`, t => more.social(t, s, i)));
config.stack.forEach((rows, i) => add(`stack-${i + 1}`, t => more.stack(t, rows, i ? 'Tech stack: AI, infrastructure and media' : 'Tech stack: web, data and cloud')));
add('joke', t => more.joke(t, ctx));
add('game', t => more.game(t));
add('spotify-playlist', t => more.playlist(t, ctx));
add('spotify-artists', t => more.artists(t, ctx));
config.support.forEach((item, i) => add(`support-${item.id}`, t => more.qr(t, item, i, 315)));
contact.forEach((item, i) => add(`contact-${item.id}`, t => more.qr(t, item, i, 422, item.label)));
add('footer', t => intro.footer(t, ctx));

const HEADINGS = {
  connect: 'Connect with me', work: 'Open to work', education: 'Education and languages', opinion: 'Unpopular opinion', 'cloud-certs': 'Cloud certifications', 'ai-certs': 'AI certifications', why: 'Why multi-cloud and AI',
  stats: 'GitHub stats', repos: 'Top repositories', contributions: 'Contributions', 'repo-activity': 'README activity', stars: 'Stars and trophies', videos: 'Videos', movies: 'Movies and documentaries',
  projects: 'Projects', featured: 'Featured projects', social: 'Social stats', stack: 'Tech stack', youtube: 'My YouTube channel',
  memes: 'GIFs, memes & jokes', spotify: 'Spotify', support: 'Support me', contact: "Let's connect",
};
for (const [id, title] of Object.entries(HEADINGS)) add(`h-${id}`, t => intro.heading(t, title.replace('and', '&')));
const FOLD_NOTES = {
  connect: `${config.connect.length} links`, work: `${config.work.live.city} · open to ${config.work.willing.length} countries`, opinion: 'about AI', 'cloud-certs': `${config.certs.cloud.length} certifications`, 'ai-certs': `${config.certs.ai.length} certifications`,
  why: 'reasons and roadmap', stats: 'stats and languages', repos: `${config.repos.length} repositories`, contributions: 'last 12 months', 'repo-activity': 'issues, PRs, commits',
  stars: 'star history and trophies', videos: 'project showcase', movies: `${config.movies.length} picks`, projects: `${config.projects.length} projects`, featured: `${config.featured.length} projects`,
  social: `${SOCIAL.length} profiles`, stack: `${config.stack.flat(2).reduce((n, g) => n + g.tools.length, 0)} tools`, youtube: `${config.videos.length} videos`,
  memes: `${config.memes.length} GIFs, a joke and a game`, spotify: 'playlist and top artists', support: `${config.support.length} ways to support`, contact: `${contact.length} ways to reach me`,
};
for (const id of config.folded ?? []) add(`fold-${id}`, t => intro.fold(t, HEADINGS[id].replace('and', '&'), FOLD_NOTES[id]));

fs.rmSync(CARDS, { recursive: true, force: true });
fs.mkdirSync(CARDS, { recursive: true });
const alt = {};
for (const [name, fn] of jobs) for (const theme of ['light', 'dark']) {
  const card = fn(theme);
  fs.writeFileSync(path.join(CARDS, `${name}-${theme}.svg`), await card.svg());
  alt[name] = card.desc ? `${card.title}. ${card.desc}` : card.title;
}

// ---- README ----
const rel = p => `profile/${p}`;
const pic = (name, width, href) => {
  const img = `<picture><source media="(prefers-color-scheme: dark)" srcset="${rel(`cards/${name}-dark.svg`)}"><img src="${rel(`cards/${name}-light.svg`)}" width="${width}" alt="${esc(alt[name])}"></picture>`;
  return href ? `<a href="${esc(href)}">${img}</a>` : img;
};
const media = (file, width, altText, href) => {
  const img = `<img src="${rel(`media/${file}`)}" width="${width}" alt="${esc(altText)}">`;
  return href ? `<a href="${esc(href)}">${img}</a>` : img;
};
const row = (...items) => `<p align="center">\n${items.flat().filter(Boolean).join('\n')}\n</p>`;
const h = id => `<h3 align="center">${pic(`h-${id}`, DISPLAY.full)}</h3>`;
const D = DISPLAY;
const repoUrl = n => `https://github.com/${config.username}/${n}`;
const socialUrl = { instagram: so.instagram.url, discord: so.discord.url, youtube: so.youtube.url, leetcode: so.leetcode.url, steam: so.steam.url, devto: so.devto.url, stackoverflow: so.stackoverflow.url, github: `https://github.com/${config.username}`, stardev: so.stardev.url };

// Sections in page order. A section listed in config.folded becomes a drop-down (<details>) with a card as its clickable bar.
const SECTIONS = [
  ['connect', [row(config.connect.map(c => pic(`connect-${c.icon}`, D.fifth, c.url))),
    row(`<img src="https://komarev.com/ghpvc/?username=${config.username}&label=Profile%20views&color=${THEMES.dark.badge}&style=for-the-badge" alt="Profile views">`),
    row(pic('about', D.full))]],
  ['work', [row(pic('open-to-work', D.full))]],
  ['education', [row(pic('education', D.full))]],
  ['opinion', [row(pic('opinion', D.full))]],
  ['cloud-certs', [row(config.certs.cloud.map(c => pic(`cert-${c.id}`, D.fifth, c.url)), media('cert-next.webp', D.fifth, config.nextCert.alt))]],
  ['ai-certs', [row(config.certs.ai.map(c => pic(`cert-${c.id}`, D.fifth, c.url)), media('cert-next.webp', D.fifth, config.nextCert.alt))]],
  ['why', [row(pic('why', D.half), pic('roadmap', D.half))]],
  ['stats', [row(pic('stats', D.half), pic('languages', D.half)), row(pic('streak-ring', D.half), pic('rank', D.half)),
    row(pic('langs-repo', D.half), pic('langs-commit', D.half)), row(pic('activity', D.full))]],
  ['repos', [row(config.repos.map(r => pic(`repo-${r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, D.third, repoUrl(r.name))))]],
  ['contributions', [row(pic('streak', D.full, `https://github.com/${config.username}`)),
    row(pic('summary', D.half), pic('readme-activity', D.half, `https://github.com/${config.repo}/commits/main`))]],
  ['repo-activity', [row(pic('repo-activity', D.full, `https://github.com/${config.repo}/pulse`))]],
  ['stars', [row(pic('star-history', D.full, `https://github.com/${config.repo}/stargazers`)), row(pic('trophies', D.full))]],
  ['videos', [row(media('showcase.webp', D.full, config.showcase.title, config.showcase.url)), row(pic('showcase', D.full, config.showcase.url))]],
  ['projects', config.projects.map(p => row(media(`project-${p.id}.webp`, D.half, `${p.name} screenshot`, p.url), pic(`project-${p.id}`, D.half, p.url)))],
  ['featured', [row(config.featured.map(f => media(`featured-${f.id}.webp`, D.half, `${f.name}: ${f.text}`, resolveUrl(f.url))))]],
  ['social', [row(SOCIAL.map(([id]) => pic(`social-${id}`, D.third, socialUrl[id]))),
    row(`<a href="${so.dailydev.url}"><img src="${esc(so.dailydev.image)}" width="${D.quarter}" alt="Kenan Gain's daily.dev card"></a>`,
      `<a href="${so.roadmap.url}"><img src="${esc(so.roadmap.image)}" width="${D.quarter}" alt="Kenan Gain's roadmap.sh progress"></a>`)]],
  ['stack', [row(pic('stack-1', D.full)), row(pic('stack-2', D.full))]],
  ['youtube', [row(config.videos.map(v => pic(`video-${v.id.toLowerCase()}`, D.third, `https://www.youtube.com/watch?v=${v.id}`)))]],
  ['movies', [row(config.movies.map(m => pic(`movie-${m.id}`, D.half, `https://www.youtube.com/watch?v=${m.trailer}`)))]],
  ['memes', [row(config.memes.map(m => media(`meme-${m.id}.webp`, D.third, m.alt))), row(pic('joke', D.full)), row(pic('game', D.full))]],
  ['spotify', [row(pic('spotify-playlist', D.half, config.spotify.url)), row(pic('spotify-artists', D.full, config.spotify.url))]],
  ['support', [row(config.support.map(s => pic(`support-${s.id}`, D.quarter, s.url)))]],
  ['contact', [row(contact.map(c => pic(`contact-${c.id}`, D.third, c.url)))]],
];
const folded = new Set(config.folded ?? []);
const section = ([id, body]) => folded.has(id)
  ? `<details>\n<summary>${pic(`fold-${id}`, '96%')}</summary>\n\n${body.join('\n\n')}\n\n</details>`
  : [h(id), ...body].join('\n\n');
const readme = [
  `<!-- Made by profile/render.mjs. Edit profile/config.json and run "npm run render" in profile/, not this file. -->`,
  row(pic('header', D.full, config.connect[0].url)),
  ...SECTIONS.map(section),
  row(pic('footer', D.full)),
].join('\n\n') + '\n';
if (!outArg) fs.writeFileSync(path.join(REPO, 'README.md'), readme);

const bytes = fs.readdirSync(CARDS).reduce((n, f) => n + fs.statSync(path.join(CARDS, f)).size, 0);
console.log(`${jobs.length} cards, ${jobs.length * 2} SVG files, ${(bytes / 1e6).toFixed(2)} MB${sample ? ' (sample data)' : ''}. ${outArg ? `Written to ${outArg}.` : 'README.md written.'}`);
