// Checks the rendered cards before they are committed.
// 1. Every SVG parses as an image, has a <title>, and uses no script, hover, or outside resources.
// 2. Every QR code card decodes, at the size GitHub shows it, to the link it should open.
// 3. Every local file the README points to exists.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import jsQR from 'jsqr';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
const CARDS = path.join(HERE, 'cards');
const config = JSON.parse(fs.readFileSync(path.join(HERE, 'config.json')));
const contact = JSON.parse(fs.readFileSync(path.join(HERE, 'contact.json')));
const problems = [];

for (const f of fs.readdirSync(CARDS).filter(f => f.endsWith('.svg'))) {
  const svg = fs.readFileSync(path.join(CARDS, f), 'utf8');
  if (!/^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(svg)) problems.push(`${f}: does not start with an <svg> element`);
  if (!/<title[^>]*>[^<]+<\/title>/.test(svg)) problems.push(`${f}: no <title>`);
  if (/<script|\son[a-z]+=|:hover|javascript:/i.test(svg)) problems.push(`${f}: has script or hover, which GitHub strips`);
  if (/(href|src)="https?:/.test(svg) || /url\(["']?https?:/.test(svg)) problems.push(`${f}: loads something from the web, which GitHub blocks`);
  try { await sharp(Buffer.from(svg)).png().toBuffer(); } catch (e) { problems.push(`${f}: does not render (${e.message})`); }
}

// QR codes: rendered at 2x the README width, like a phone camera reading a screen.
const qrs = [
  ...config.support.map(s => [`support-${s.id}`, s.url, 315]),
  ...contact.map(c => [`contact-${c.id}`, c.url, 422]),
];
for (const [name, url, w] of qrs) for (const theme of ['light', 'dark']) {
  const { data, info } = await sharp(path.join(CARDS, `${name}-${theme}.svg`)).resize(Math.round(w * 2 * 0.655)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const got = jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data;
  if (got !== url) problems.push(`${name}-${theme}: QR code reads ${got ? `"${got}"` : 'nothing'}, expected "${url}"`);
}

const readme = fs.readFileSync(path.join(REPO, 'README.md'), 'utf8');
for (const [, p] of readme.matchAll(/(?:src|srcset)="(profile\/[^"]+)"/g)) if (!fs.existsSync(path.join(REPO, p))) problems.push(`README.md: ${p} is missing`);

if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
console.log(`All good: ${fs.readdirSync(CARDS).length} SVG files, ${qrs.length * 2} QR codes read back correctly, every README file exists.`);
