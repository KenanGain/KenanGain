// Turns the repo's GIFs and screenshots into small, evenly sized animated WebP files in profile/media/,
// and saves the YouTube thumbnails to profile/assets/thumbs/.
// Run it by hand when you add or change media: it needs ffmpeg, so the daily workflow does not run it.
//   node media.mjs            builds what is missing
//   node media.mjs --force    rebuilds everything
//   node media.mjs --force --only featured,cert   rebuilds only the tiles whose names start with these
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import subsetFont from 'subset-font';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
const OUT = path.join(HERE, 'media');
const config = JSON.parse(fs.readFileSync(path.join(HERE, 'config.json')));
const force = process.argv.includes('--force');
const onlyArg = process.argv[process.argv.indexOf('--only') + 1];
const only = process.argv.includes('--only') ? onlyArg.split(',') : null;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'profile-media-'));
fs.mkdirSync(OUT, { recursive: true });

// Caption colours are the dark card colours (black and grays), so a tile reads the same in light and dark mode.
// Caption colours come from the README's colour scheme (config.palette), dark version.
import { THEMES, usePalette } from './lib.mjs';
usePalette(JSON.parse(fs.readFileSync(path.join(HERE, 'config.json'), 'utf8')).palette ?? 'mono');
const hx = c => '0x' + c.slice(1).toUpperCase(), D = THEMES.dark;
const CARD = hx(D.bg), TEXT = hx(D.text), SUB = hx(D.sub), BORDER = hx(D.border), ACCENT = D.lv.slice(1).map(hx);

async function fontFile(weight) {
  const woff2 = fs.readFileSync(path.join(HERE, `node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-${weight}-normal.woff2`));
  const chars = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
  const file = path.join(TMP, `jbm-${weight}.ttf`);
  fs.writeFileSync(file, await subsetFont(woff2, chars, { targetFormat: 'truetype' }));
  return file;
}

const ffmpeg = args => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { cwd: TMP, stdio: ['ignore', 'inherit', 'inherit'] });
const probe = file => {
  const [w, h, dur] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'csv=p=0:s=,', file]).toString().trim().split(/[\n,]/);
  return { w: +w, h: +h, dur: parseFloat(dur) || 0 };
};

async function mask(w, h, r) {
  const file = path.join(TMP, `mask-${w}x${h}.png`);
  if (!fs.existsSync(file)) await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#000"/><rect width="${w}" height="${h}" rx="${r}" fill="#fff"/></svg>`)).png().toFile(file);
  return file;
}

// An animated WebP (ffmpeg cannot read those) or a list of stills becomes a numbered PNG sequence.
async function frames(inputs, seconds) {
  const dir = fs.mkdtempSync(path.join(TMP, 'f-')); let n = 0;
  for (const input of inputs) {
    const meta = await sharp(input, { limitInputPixels: false }).metadata();
    const pages = meta.pages ?? 1, step = Math.max(1, Math.round(pages / 60));
    for (let p = 0; p < pages; p += step) {
      const img = sharp(input, { page: p, limitInputPixels: false }).png();
      const buf = await img.toBuffer();
      for (let k = 0; k < (pages === 1 ? seconds * 8 : 1); k++) fs.writeFileSync(path.join(dir, `${String(n++).padStart(5, '0')}.png`), buf);
    }
  }
  return { pattern: path.join(dir, '%05d.png'), rate: 8 };
}

// One tile: fit the source in w x h (blurred fill when the shape differs a lot), optional caption strip, rounded corners.
// side: { iw, title, text } puts the picture in the left iw pixels and the text on a black panel to its right.
async function tile({ id, src, w, h, caption, side, fps = 10, maxSeconds = 10, quality = 55 }) {
  const out = path.join(OUT, `${id}.webp`);
  if (only && !only.some(o => id.startsWith(o))) return;
  if (!force && fs.existsSync(out)) return;
  const sources = [];
  for (const s of [src].flat()) {
    if (!/^https:/.test(s)) { sources.push(path.resolve(REPO, s)); continue; }
    const file = path.join(TMP, `${id}${path.extname(new URL(s).pathname)}`);
    fs.writeFileSync(file, Buffer.from(await (await fetch(s)).arrayBuffer()));
    sources.push(file);
  }
  let input = ['-i', sources[0]];
  const still = sources.every(s => /\.(png|jpe?g)$/i.test(s));
  if (still || /\.webp$/i.test(sources[0])) {
    const f = await frames(sources, sources.length > 1 ? 3 : 1);
    input = ['-framerate', String(f.rate), '-i', f.pattern];
  }
  const { w: sw, h: sh, dur } = input[0] === '-framerate'
    ? await sharp(sources[0], { limitInputPixels: false }).metadata().then(m => ({ w: m.width, h: m.pageHeight ?? m.height, dur: 0 }))
    : probe(sources[0]);
  const iw = side ? side.iw : w;
  const cover = Math.abs(Math.log((sw / sh) / (iw / h))) < 0.25;
  const speed = dur > maxSeconds ? dur / maxSeconds : 1;
  const H = h + (caption ? 96 : 0);
  const fit = cover
    ? `scale=${iw}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${iw}:${h}`
    : `split[a][b];[a]scale=${iw}:${h}:force_original_aspect_ratio=increase,crop=${iw}:${h},boxblur=18:2,eq=brightness=-0.18[bg];[b]scale=${iw}:${h}:force_original_aspect_ratio=decrease:flags=lanczos[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2`;
  let chain = `[0:v]setpts=PTS/${speed.toFixed(3)},fps=${fps},${fit}`;
  if (side) {
    fs.writeFileSync(path.join(TMP, `${id}-t1.txt`), side.title);
    fs.writeFileSync(path.join(TMP, `${id}-t2.txt`), side.text);
    const x = iw + 22, squares = ACCENT.map((c, i) => `drawbox=x=${x + i * 22}:y=${h - 42}:w=16:h=16:color=${c}:t=fill`).join(',');
    chain += `,pad=${w}:${h}:0:0:color=${CARD},drawbox=x=0:y=0:w=${w}:h=${h}:color=${BORDER}:t=2,` +
      `drawtext=fontfile=jbm-700.ttf:textfile=${id}-t1.txt:x=${x}:y=34:fontsize=20:fontcolor=${TEXT},` +
      `drawtext=fontfile=jbm-400.ttf:textfile=${id}-t2.txt:x=${x}:y=66:fontsize=16:fontcolor=${SUB},${squares}`;
  }
  if (caption) {
    fs.writeFileSync(path.join(TMP, `${id}-t1.txt`), caption.title);
    fs.writeFileSync(path.join(TMP, `${id}-t2.txt`), caption.text);
    const squares = caption.squares === false ? '' : ',' + ACCENT.map((c, i) => `drawbox=x=${w - 30 - (3 - i) * 22}:y=${h + 28}:w=16:h=16:color=${c}:t=fill`).join(',');
    const x = caption.squares === false ? 16 : 24;
    chain += `,pad=${w}:${H}:0:0:color=${CARD},` +
      `drawtext=fontfile=jbm-700.ttf:textfile=${id}-t1.txt:x=${x}:y=${h + 22}:fontsize=${caption.size ?? 25}:fontcolor=${TEXT},` +
      `drawtext=fontfile=jbm-400.ttf:textfile=${id}-t2.txt:x=${x}:y=${h + 58}:fontsize=${caption.small ?? 18}:fontcolor=${SUB}${squares}`;
  }
  const m = await mask(w, H, 14);
  ffmpeg([...input, '-i', m, '-filter_complex', `${chain},format=yuva420p[v];[1:v]format=gray,scale=${w}:${H}[m];[v][m]alphamerge,format=yuva420p`,
    '-an', '-c:v', 'libwebp_anim', '-quality', String(quality), '-compression_level', '3', '-loop', '0', out]);
  console.log(`${id}.webp  ${(fs.statSync(out).size / 1e6).toFixed(2)} MB`);
}

async function thumbs() {
  const dir = path.join(HERE, 'assets/thumbs');
  fs.mkdirSync(dir, { recursive: true });
  for (const v of config.videos) {
    const file = path.join(dir, `${v.id}.jpg`);
    if (!force && fs.existsSync(file)) continue;
    let res = await fetch(`https://img.youtube.com/vi/${v.id}/maxresdefault.jpg`);
    if (!res.ok) res = await fetch(`https://img.youtube.com/vi/${v.id}/hqdefault.jpg`);
    await sharp(Buffer.from(await res.arrayBuffer())).resize(640, 360, { fit: 'cover' }).jpeg({ quality: 72, mozjpeg: true }).toFile(file);
    console.log(`thumb ${v.id}`);
  }
}

// Movies: the trailer thumbnail, and for titles with a GIF a short flipbook of frames (assets/movies/<id>/NN.jpg).
async function movies() {
  const dir = path.join(HERE, 'assets/thumbs');
  for (const m of config.movies ?? []) {
    const file = path.join(dir, `${m.trailer}.jpg`);
    if (force || !fs.existsSync(file)) {
      let res = await fetch(`https://img.youtube.com/vi/${m.trailer}/maxresdefault.jpg`);
      if (!res.ok) res = await fetch(`https://img.youtube.com/vi/${m.trailer}/hqdefault.jpg`);
      await sharp(Buffer.from(await res.arrayBuffer())).resize(640, 360, { fit: 'cover' }).jpeg({ quality: 72, mozjpeg: true }).toFile(file);
      console.log(`thumb ${m.id}`);
    }
    if (!m.gif) continue;
    const fdir = path.join(HERE, 'assets/movies', m.id);
    if (!force && fs.existsSync(fdir)) continue;
    fs.rmSync(fdir, { recursive: true, force: true }); fs.mkdirSync(fdir, { recursive: true });
    const gif = path.join(TMP, `${m.id}.gif`);
    fs.writeFileSync(gif, Buffer.from(await (await fetch(m.gif)).arrayBuffer()));
    ffmpeg(['-i', gif, '-vf', 'fps=8,scale=480:270:force_original_aspect_ratio=increase,crop=480:270', '-frames:v', '24', '-q:v', '5', path.join(fdir, '%02d.jpg')]);
    console.log(`frames ${m.id}: ${fs.readdirSync(fdir).length}`);
  }
}

try {
  await fontFile(400); await fontFile(700);
  await thumbs();
  await movies();
  if (process.argv.includes('--movies')) process.exit(0);
  for (const f of config.featured) await tile({ id: `featured-${f.id}`, src: f.src, w: 640, h: 360, caption: { title: f.name, text: f.text }, ...(f.id === 'weather' && { fps: 8, quality: 40, maxSeconds: 9 }) });
  for (const m of config.memes) await tile({ id: `meme-${m.id}`, src: m.src, w: 420, h: 316, fps: 10, maxSeconds: 8 });
  const saas = {
    maplelawai: ['saasimages/Screenshot 2024-09-25 200423.png', 'saasimages/Screenshot 2024-09-25 202326.png'],
    documentwhispers: ['saasimages/Screenshot 2024-09-08 164129.png', 'saasimages/Screenshot 2024-09-08 170328.png'],
    edgesurf: 'https://github.com/KenanGain/edgesurf-searchengine/raw/main/screenshots/search_demo.webp',
    supergpt: 'Gif/iron-man-tony-stark.gif',
  };
  for (const p of config.projects) if (saas[p.id]) await tile({ id: `project-${p.id}`, src: saas[p.id], w: 640, h: 400, maxSeconds: 12 });
  await tile({ id: 'cert-next', src: config.nextCert.src, w: 252, h: 194, caption: { title: 'Next certification', text: 'Loading...', size: 18, small: 14, squares: false }, fps: 10, maxSeconds: 8 });
  await tile({ id: 'showcase', src: 'Gif/AIintromainmain-ezgif.com-video-to-gif-converter.gif', w: 960, h: 540, fps: 12, maxSeconds: 14 });
} finally {
  try { fs.rmSync(TMP, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* Windows may still hold a file; the OS cleans its temp folder */ }
}
