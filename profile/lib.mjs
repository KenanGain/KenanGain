// Shared drawing kit for the profile cards: colours, the embedded font, squares, animation and icons.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';

const HERE = path.dirname(fileURLToPath(import.meta.url));

// Colour schemes. "mono" is black, white and grays; logos keep their brand colours in every scheme.
export const PALETTES = {
  red: {
    light: {
      name: 'light', bg: '#FBF3EC', border: '#EAD3CC', text: '#1E0B0C', sub: '#7A5E5A',
      lv: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
      ink: '#B80F14', // accent for small text: dark enough to read on the light card
      face: ['#F7C6BF', '#F3A79F', '#F08A80', '#E1141A', '#B80F14', '#9A0B10', '#5E0609'],
      qr: { light: '#FFFFFF', dark: '#1E0B0C', eye: '#9A0B10' }, badge: 'E1141A',
    },
    dark: {
      name: 'dark', bg: '#140A0B', border: '#2E1A1C', text: '#FBF3EC', sub: '#A98F8B',
      lv: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
      ink: '#FF5A5E',
      face: ['#3A0C10', '#5A0D12', '#7E1016', '#B3141A', '#E1141A', '#FF5A5E', '#FF9C9A'],
      qr: { light: '#FBF3EC', dark: '#140A0B', eye: '#9A0B10' }, badge: 'E1141A',
    },
  },
  mono: {
    light: {
      name: 'light', bg: '#FFFFFF', border: '#E4E4E4', text: '#000000', sub: '#6B6B6B',
      lv: ['#F0F0F0', '#D1D1D1', '#9E9E9E', '#555555', '#000000'],
      ink: '#000000',
      face: ['#F5F5F5', '#DEDEDE', '#C2C2C2', '#A3A3A3', '#858585', '#666666', '#474747', '#292929', '#0A0A0A'],
      qr: { light: '#FFFFFF', dark: '#000000', eye: '#000000' }, badge: '000000',
    },
    dark: {
      name: 'dark', bg: '#000000', border: '#262626', text: '#FFFFFF', sub: '#8F8F8F',
      lv: ['#141414', '#333333', '#5C5C5C', '#A3A3A3', '#FFFFFF'],
      ink: '#FFFFFF',
      face: ['#0D0D0D', '#1F1F1F', '#333333', '#4D4D4D', '#696969', '#8A8A8A', '#ADADAD', '#D4D4D4', '#FFFFFF'],
      qr: { light: '#FFFFFF', dark: '#000000', eye: '#000000' }, badge: '000000',
    },
  },
};
// More schemes. Each is a card colour, a text colour, and one accent in five steps for the squares.
// face (the photo's shades) runs from the card colour to the text colour.
const ramp = (from, to, n = 9) => Array.from({ length: n }, (_, i) => '#' + [1, 3, 5].map(k => Math.round(parseInt(from.slice(k, k + 2), 16) * (1 - i / (n - 1)) + parseInt(to.slice(k, k + 2), 16) * (i / (n - 1))).toString(16).padStart(2, '0')).join('').toUpperCase());
function scheme({ dark, light, badge }) {
  return {
    dark: { name: 'dark', ...dark, face: ramp(dark.bg, dark.text), qr: { light: '#FFFFFF', dark: '#000000', eye: dark.eye ?? '#000000' }, badge },
    light: { name: 'light', ...light, face: ramp(light.bg, light.text).reverse(), qr: { light: '#FFFFFF', dark: light.text, eye: light.eye ?? light.text }, badge },
  };
}
Object.assign(PALETTES, {
  // GitHub's own dark and light, with its blue: calm and familiar to anyone on GitHub.
  graphite: scheme({ badge: '1F6FEB',
    // Pure black cards, as asked; GitHub's blue for the accents.
    dark: { bg: '#000000', border: '#2A2F37', text: '#E6EDF3', sub: '#8B949E', lv: ['#161B22', '#0C2D6B', '#1158C7', '#2F81F7', '#79C0FF'], ink: '#58A6FF' },
    light: { bg: '#FFFFFF', border: '#D0D7DE', text: '#1F2328', sub: '#59636E', lv: ['#EFF2F5', '#B6E3FF', '#54AEFF', '#0969DA', '#0A3069'], ink: '#0969DA', eye: '#0969DA' } }),
  // GitHub's contribution greens.
  emerald: scheme({ badge: '2EA043',
    dark: { bg: '#0D1117', border: '#30363D', text: '#E6EDF3', sub: '#8B949E', lv: ['#161B22', '#0E4429', '#006D32', '#26A641', '#39D353'], ink: '#3FB950' },
    light: { bg: '#FFFFFF', border: '#D0D7DE', text: '#1F2328', sub: '#59636E', lv: ['#EBEDF0', '#9BE9A8', '#40C463', '#30A14E', '#216E39'], ink: '#1A7F37', eye: '#1A7F37' } }),
  // Deep navy with cyan: a cloud and infrastructure look.
  navy: scheme({ badge: '0E8FB0',
    dark: { bg: '#0A1628', border: '#1E2D45', text: '#E8EEF7', sub: '#8A9BB5', lv: ['#111F36', '#0B3B5C', '#0E6E8C', '#14B8D4', '#67E8F9'], ink: '#22D3EE' },
    light: { bg: '#F7FAFC', border: '#D6E0EB', text: '#0A1628', sub: '#5B6B82', lv: ['#E6EEF6', '#A5E4F0', '#4FC3DC', '#0E8FB0', '#075E78'], ink: '#0E7490', eye: '#0E7490' } }),
  // Near-black with gold: premium, like a certificate.
  gold: scheme({ badge: 'B8860B',
    dark: { bg: '#0B0B0C', border: '#2A2620', text: '#F5F1E8', sub: '#A39E93', lv: ['#17150F', '#4A3A12', '#8A6A12', '#D4A017', '#F5C542'], ink: '#F5C542' },
    light: { bg: '#FFFDF8', border: '#ECE3D0', text: '#1C1A16', sub: '#736B5C', lv: ['#F6F0E2', '#F0DCA0', '#E2B84A', '#B8860B', '#7A5A07'], ink: '#8A6508', eye: '#7A5A07' } }),
  // Violet: an AI look.
  violet: scheme({ badge: '7C3AED',
    dark: { bg: '#0E0B16', border: '#2A2340', text: '#F1EEF9', sub: '#9C94B4', lv: ['#18132A', '#3B2470', '#5B36B0', '#8B5CF6', '#C4B5FD'], ink: '#A78BFA' },
    light: { bg: '#FFFFFF', border: '#E4DEF3', text: '#1A1530', sub: '#6B6385', lv: ['#F1EDFB', '#D4C6FB', '#A98BF7', '#7C3AED', '#4C1D95'], ink: '#6D28D9', eye: '#4C1D95' } }),
});
// Card style switches. border: the thin outline around every card (config.border, or --no-border to try without).
export const STYLE = { border: true };

export const THEMES = { light: {}, dark: {} };
export function usePalette(name) {
  if (!PALETTES[name]) throw new Error(`Unknown palette "${name}". Use one of: ${Object.keys(PALETTES).join(', ')}`);
  for (const t of ['light', 'dark']) { for (const k of Object.keys(THEMES[t])) delete THEMES[t][k]; Object.assign(THEMES[t], PALETTES[name][t]); }
}
usePalette('mono');

// Card widths. On the profile the README is 838 px wide; cards sit side by side with a 4 px gap.
export const SIZE = { full: 1280, half: 637, third: 422, quarter: 315, fifth: 252 };
// README widths as percentages of the column, so a row keeps its columns at any window width (GitHub keeps width="49%").
// Each leaves room for the space GitHub puts between two inline images.
export const DISPLAY = { full: '100%', half: '49.2%', third: '32.2%', quarter: '24%', fifth: '18.9%' };

export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const fmt = n => typeof n === 'number' ? n.toLocaleString('en-US') : String(n);
export const textWidth = (s, size) => [...String(s)].length * size * 0.6;

// Deterministic randomness, so the same input always draws the same card (and Git sees no change).
export function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
}
export function hash(s) {
  let h = 0x811c9dc5;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0').slice(0, 7);
}

const fontCache = new Map();
async function fontFace(weight, chars) {
  const key = weight + chars;
  if (!fontCache.has(key)) {
    const woff2 = fs.readFileSync(path.join(HERE, `node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-${weight}-normal.woff2`));
    const sub = await subsetFont(woff2, chars, { targetFormat: 'woff2' });
    fontCache.set(key, `@font-face{font-family:J;font-weight:${weight};src:url(data:font/woff2;base64,${sub.toString('base64')}) format('woff2')}`);
  }
  return fontCache.get(key);
}

const CYCLE = 14; // seconds: build, hold, clear, build again
const KEYFRAMES = {
  pop: `@keyframes pop{0%{opacity:0;transform:scale(.2)}2.4%{opacity:1;transform:scale(1.18)}4%{transform:scale(1)}93%{opacity:1;transform:scale(1)}97%,100%{opacity:0;transform:scale(.2)}}`,
  show: `@keyframes show{0%{opacity:0}3%,93%{opacity:1}97%,100%{opacity:0}}`,
  rise: `@keyframes rise{0%{opacity:0;transform:translateY(8px)}4%{opacity:1;transform:none}93%{opacity:1;transform:none}97%,100%{opacity:0}}`,
  drop: `@keyframes drop{0%{opacity:0;transform:translateY(-60px)}4%{opacity:1;transform:translateY(3px)}5%,93%{opacity:1;transform:none}97%,100%{opacity:0}}`,
  hide: `@keyframes hide{0%{opacity:1}3%,95%{opacity:0}98%,100%{opacity:1}}`,
  flip: `@keyframes flip{0%{opacity:0;transform:scaleX(0)}3%{opacity:1;transform:scaleX(1.06)}4%,93%{opacity:1;transform:scaleX(1)}97%,100%{opacity:0;transform:scaleX(0)}}`,
  grow: `@keyframes grow{0%{transform:scaleX(0)}8%,93%{transform:scaleX(1)}97%,100%{transform:scaleX(0)}}`,
  growy: `@keyframes growy{0%{transform:scaleY(0)}6%,93%{transform:scaleY(1)}97%,100%{transform:scaleY(0)}}`,
  sweep: `@keyframes sweep{0%,30%{transform:translateX(-300px)}42%{transform:translateX(1100px)}43%,100%{transform:translateX(1100px)}}`,
  once: `@keyframes once{0%{opacity:0;transform:scale(.3)}100%{opacity:1;transform:none}}`,
  blink: `@keyframes blink{0%,49%{opacity:1}50%,100%{opacity:0}}`,
  bob: `@keyframes bob{0%,14%,100%{transform:none}5%{transform:translateY(-7px) scale(1.16)}9%{transform:translateY(1px) scale(.96)}}`,
  eq: `@keyframes eq{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(1)}}`,
};

// One card. Draw with the helpers, then call svg() for the file.
export class Card {
  constructor(theme, w, h, { title, desc, frame = true, sample = false } = {}) {
    Object.assign(this, { T: THEMES[theme], w, h, title, desc, frame, sample });
    this.parts = []; this.defs = []; this.chars = { 400: new Set(), 700: new Set() };
    this.delays = new Map(); this.anims = new Set(); this.extraCss = [];
  }
  add(...s) { this.parts.push(...s); return this; }

  // Animation class for a delay in seconds. kind is a key of KEYFRAMES.
  anim(kind, delay = 0, { origin = 'center', duration = CYCLE, count = 'infinite', timing = 'ease-out' } = {}) {
    this.anims.add(kind);
    const key = `${kind}|${delay.toFixed(2)}|${origin}|${duration}|${count}|${timing}`;
    if (!this.delays.has(key)) {
      const cls = `a${this.delays.size.toString(36)}`;
      this.delays.set(key, cls);
      this.extraCss.push(`.${cls}{animation:${kind} ${duration}s ${timing} ${delay.toFixed(2)}s ${count} backwards;transform-box:fill-box;transform-origin:${origin}}`);
    }
    return this.delays.get(key);
  }

  text(x, y, s, { size = 20, weight = 400, fill = this.T.text, anchor = 'start', cls = '', opacity, spacing } = {}) {
    for (const c of String(s)) this.chars[weight].add(c);
    const extra = [anchor !== 'start' && `text-anchor="${anchor}"`, weight !== 400 && `font-weight="${weight}"`, cls && `class="${cls}"`,
      opacity != null && `opacity="${opacity}"`, spacing && `letter-spacing="${spacing}"`].filter(Boolean).join(' ');
    return `<text x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" font-size="${size}" fill="${fill}"${extra ? ' ' + extra : ''}>${esc(s)}</text>`;
  }
  // Text cut to a width, with an ellipsis.
  fit(x, y, s, width, opts = {}) {
    const size = opts.size ?? 20, max = Math.floor(width / (size * 0.6));
    const str = [...String(s)].length > max ? [...String(s)].slice(0, max - 1).join('') + '…' : s;
    return this.text(x, y, str, opts);
  }
  // Wrap text into lines that fit a width.
  wrap(s, width, size) {
    const max = Math.floor(width / (size * 0.6)), lines = [];
    let line = '';
    for (const word of String(s).split(/\s+/)) {
      if ((line + ' ' + word).trim().length > max && line) { lines.push(line); line = word; }
      else line = (line + ' ' + word).trim();
    }
    if (line) lines.push(line);
    return lines;
  }
  sq(x, y, s, fill, { r = s * 0.2, cls = '' } = {}) {
    return `<rect x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" width="${+s.toFixed(2)}" height="${+s.toFixed(2)}" rx="${+r.toFixed(2)}" fill="${fill}"${cls ? ` class="${cls}"` : ''}/>`;
  }
  // Many squares of one colour as one path (much lighter than separate rects).
  squares(cells, s, fill, { cls = '', r = s * 0.2 } = {}) {
    if (!cells.length) return '';
    // Each square is a smaller square stroked with round joins: the same rounded square in far fewer bytes.
    const k = +r.toFixed(2), e = +(s - 2 * r).toFixed(2), n = v => +v.toFixed(1);
    const d = cells.map(([x, y]) => `M${n(x + k)} ${n(y + k)}h${e}v${e}h-${e}z`).join('');
    const stroke = k ? ` stroke="${fill}" stroke-width="${+(2 * k).toFixed(2)}" stroke-linejoin="round"` : '';
    return `<path d="${d}" fill="${fill}"${stroke}${cls ? ` class="${cls}"` : ''}/>`;
  }
  icon(name, x, y, size, fill = this.T.text) {
    return iconSvg(name, x, y, size, fill);
  }
  sampleLabel() {
    if (!this.sample) return '';
    const label = 'Sample data', w = textWidth(label, 15) + 20;
    return `<rect x="${this.w - w - 16}" y="14" width="${w}" height="26" rx="6" fill="${this.T.lv[1]}"/>` + this.text(this.w - w / 2 - 16, 32, label, { size: 15, anchor: 'middle', fill: this.T.text });
  }

  async svg() {
    const { T, w, h } = this;
    const faces = await Promise.all([400, 700].filter(k => this.chars[k].size).map(k => fontFace(k, [...this.chars[k]].join(''))));
    const css = [
      ...faces,
      `text{font-family:J,ui-monospace,Consolas,monospace}`,
      ...[...this.anims].map(k => KEYFRAMES[k]),
      ...this.extraCss,
      `@media (prefers-reduced-motion:reduce){*{animation:none!important}}`,
    ].join('');
    const frame = this.frame ? `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" fill="${T.bg}"${STYLE.border ? ` stroke="${T.border}" stroke-width="2"` : ''}/>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t">` +
      `<title id="t">${esc(this.title)}</title>${this.desc ? `<desc>${esc(this.desc)}</desc>` : ''}` +
      `<style>${css}</style>${this.defs.length ? `<defs>${this.defs.join('')}</defs>` : ''}${frame}${this.parts.join('')}${this.sampleLabel()}</svg>`;
  }
}

// 5x7 pixel font for names and headings.
const GLYPHS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'], D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'], F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'], H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'], J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'], V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'], X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'], Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'], 1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'], 3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], 5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['01110', '10000', '10000', '11110', '10001', '10001', '01110'], 7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], 9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'], '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ',': ['00000', '00000', '00000', '00000', '00110', '00100', '01000'], "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'], '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'], '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};
// Cells [col,row] lit by a string, glyphs 5 wide with 1 column between.
export function pixelText(s) {
  const cells = []; let col = 0;
  for (const ch of s.toUpperCase()) {
    const g = GLYPHS[ch] ?? GLYPHS['?'];
    g.forEach((row, r) => [...row].forEach((v, c) => v === '1' && cells.push([col + c, r])));
    col += 6;
  }
  return { cells, cols: Math.max(0, col - 1) };
}

// Logos. simple-icons where it has one, otherwise a plain drawn icon in the same 24 x 24 box.
const SI = {
  'Next.js': 'nextdotjs', Tailwind: 'tailwindcss', React: 'react', TypeScript: 'typescript', JavaScript: 'javascript', jQuery: 'jquery',
  HTML: 'html5', CSS: 'css', 'Node.js': 'nodedotjs', Django: 'django', Flask: 'flask', Express: 'express', MySQL: 'mysql', MongoDB: 'mongodb',
  PostgreSQL: 'postgresql', Neo4j: 'neo4j', Docker: 'docker', Kubernetes: 'kubernetes', Helm: 'helm', Skaffold: 'skaffold', GCP: 'googlecloud',
  AWS: 'amazonwebservices', Python: 'python', NumPy: 'numpy', Pandas: 'pandas', TensorFlow: 'tensorflow', PyTorch: 'pytorch', LangChain: 'langchain',
  Ollama: 'ollama', ChatGPT: 'openai', Claude: 'claude', Gemini: 'googlegemini', HuggingFace: 'huggingface', Llama: 'meta', Terraform: 'terraform',
  Ansible: 'ansible', Elasticsearch: 'elasticsearch', Logstash: 'logstash', Kibana: 'kibana', Twitch: 'twitch', YouTube: 'youtube', Kick: 'kick', Supabase: 'supabase', CrewAI: 'crewai', LangGraph: 'langgraph', OBS: 'obsstudio', Resolve: 'davinciresolve',
};
const LINE = {
  globe: '<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c3 3.2 3 15.8 0 19M12 2.5c-3 3.2-3 15.8 0 19"/>',
  star: '<path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/>',
  azure: '<path d="M9.5 3h5L8 21H2.5zM14.5 6.5L21.5 21H7.5l7-3z"/>',
  oracle: '<rect x="2.5" y="7" width="19" height="10" rx="5"/>',
  llamaindex: '<path d="M7 21V9l3-6 1 4h3l3 3-2 2h-3v9M7 14h8"/>',
  cohere: '<circle cx="8" cy="8" r="4.5"/><circle cx="16" cy="16" r="4.5"/><path d="M16 3.5a4.5 4.5 0 0 1 0 9M8 11.5a4.5 4.5 0 0 0 0 9"/>',
  neon: '<path d="M4 19.5v-14A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v8.7c0 1.4-1.8 2-2.7.9L10 6.5v13z"/><path d="M14 12v6.5a1.5 1.5 0 0 0 1.5 1.5h3a1.5 1.5 0 0 0 1.5-1.5V17"/>',
  pinecone: '<path d="M12 2.5v19M8.5 6.5L12 3l3.5 3.5M7 10.5l5-4 5 4M6 14.5l6-4.5 6 4.5M7.5 18.5L12 14l4.5 4.5"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  qr: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM18 18h3v3h-3z"/>',
  trophy: '<path d="M7 3h10v5a5 5 0 0 1-10 0zM7 5H3v2a4 4 0 0 0 4 4M17 5h4v2a4 4 0 0 1-4 4M12 13v4M8 21h8M9 17h6v4H9z"/>',
};
const LETTERS = { Higgsfield: 'Hf', linkedin: 'in', Photoshop: 'Ps', Premiere: 'Pr', AfterEffects: 'Ae', ibm: 'IBM' };

// Colour logos copied into the card whole (LobeHub Icons, MIT, and two drawn here; see assets/icons/lobe/SOURCE.txt).
const COLOR_ICON = {
  OpenClaw: 'openclaw-color', Hermes: 'hermesagent', Cursor: 'cursor', Grok: 'grok', Codex: 'codex-color', 'Claude Code': 'claudecode-color',
  'Kimi Code': 'kimi-color', Muse: 'muse-color', Qwen: 'qwen-color', DeepSeek: 'deepseek-color', 'VS Code': 'vscode', 'Visual Studio': 'visualstudio',
};
export function colorIcon(name, x, y, size, T) {
  const file = COLOR_ICON[name];
  if (!file) return null;
  const p = `c${file.replace(/[^a-z]/g, '')}-`;
  let svg = fs.readFileSync(path.join(HERE, 'assets/icons/lobe', `${file}.svg`), 'utf8').replace(/\r\n/g, '\n').replace(/<title>[\s\S]*?<\/title>/g, '');
  for (const id of [...svg.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])) svg = svg.split(`"${id}"`).join(`"${p}${id}"`).split(`#${id})`).join(`#${p}${id})`);
  // Each colour made readable on this card; currentColor (one-colour logos) becomes the text colour.
  svg = svg.replace(/(fill|stop-color|stroke)="(#[0-9a-fA-F]{6})"/g, (m, k, hex) => `${k}="${readable(hex, T)}"`);
  const viewBox = svg.match(/viewBox="([^"]+)"/)[1], body = svg.slice(svg.indexOf('>', svg.indexOf('<svg')) + 1, svg.lastIndexOf('</svg>'));
  const rule = /fill-rule="evenodd"/.test(svg.match(/<svg[^>]*>/)[0]) ? ' fill-rule="evenodd"' : '';
  return `<svg x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" width="${size}" height="${size}" viewBox="${viewBox}" color="${T.text}" fill="currentColor"${rule}>${body}</svg>`;
}

// Animated logos (CSS-only SVGs from techstack-generator, MIT; see assets/icons/animated/SOURCE.txt).
const ANIMATED = { AWS: 'aws', Django: 'django', Docker: 'docker', JavaScript: 'js', Kubernetes: 'kubernetes', MySQL: 'mysql', Python: 'python', React: 'react', TypeScript: 'ts', GCP: 'gcp' };
const animatedCache = new Map();
// The icon's SVG is copied into the card (not linked as a nested image: browsers do not run animations inside nested images).
// Its ids, classes and animation names get a prefix so several icons can share one card.
function inlineAnimated(file, theme) {
  const key = file + theme.name + theme.text;
  if (animatedCache.has(key)) return animatedCache.get(key);
  let svg = fs.readFileSync(path.join(HERE, 'assets/icons/animated', `${file}.svg`), 'utf8').replace(/\r\n/g, '\n')
    .replace(/<!--[\s\S]*?-->/g, '').replace(/<title>[\s\S]*?<\/title>/g, '')
    .replace(/<def>/g, '<defs>').replace(/<\/def>/g, '</defs>') // react-icon.svg says <def>
    // Editor leftovers (Inkscape) need namespaces the card does not declare.
    .replace(/<(sodipodi|inkscape):[\w-]+\b[^>]*\/>/g, '').replace(/<(sodipodi|inkscape):([\w-]+)\b[\s\S]*?<\/\1:\2>/g, '')
    .replace(/<metadata[\s\S]*?<\/metadata>/g, '').replace(/\s(sodipodi|inkscape|xml):[\w-]+="[^"]*"/g, '');
  const p = `i${file}-`;
  const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  const classes = [...new Set([...svg.matchAll(/\sclass="([^"]+)"/g)].flatMap(m => m[1].split(/\s+/)))];
  const frames = [...svg.matchAll(/@keyframes\s+([\w-]+)/g)].map(m => m[1]);
  const re = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  svg = svg.replace(/#[\w-]+\s*\{[^}]*position:\s*absolute[^}]*\}/g, '').replace(/\.splash-screen-container\s*\{[^}]*\}/g, '');
  for (const id of ids.sort((x, y) => y.length - x.length)) svg = svg
    .replace(new RegExp(`(\\sid=")${re(id)}"`, 'g'), `$1${p}${id}"`)
    .replace(new RegExp(`#${re(id)}(?![\\w-])`, 'g'), `#${p}${id}`);
  for (const cl of classes.sort((x, y) => y.length - x.length)) svg = svg
    .replace(new RegExp(`(?<![\\w-])\\.${re(cl)}(?![\\w-])`, 'g'), `.${p}${cl}`)
    .replace(/\sclass="([^"]+)"/g, (m, v) => ` class="${v.split(/\s+/).map(c => c === cl ? p + cl : c).join(' ')}"`);
  for (const k of frames) svg = svg.replace(new RegExp(`(?<![\\w-])${re(k)}(?![\\w-])`, 'g'), p + k);
  // Dark parts of a logo (AWS's text) would vanish on a dark card: give them the card's text colour.
  if (theme.name === 'dark') svg = svg.replace(/#252f3e/gi, theme.text);
  // Keep the viewBox; position and size come from the card.
  const open = svg.match(/<svg\b[^>]*>/)[0], viewBox = open.match(/viewBox="([^"]+)"/)[1];
  const body = svg.slice(svg.indexOf(open) + open.length, svg.lastIndexOf('</svg>')).replace(/\s{2,}/g, ' ');
  animatedCache.set(key, { viewBox, body });
  return animatedCache.get(key);
}
export function animatedIcon(name, x, y, size, theme) {
  const file = ANIMATED[name];
  if (!file) return null;
  const { viewBox, body } = inlineAnimated(file, theme);
  return `<svg x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" width="${size}" height="${size}" viewBox="${viewBox}" overflow="visible">${body}</svg>`;
}

// Brand colours for logos that simple-icons has no colour for (or a colour we replace).
const BRAND = {
  Azure: '#0078D4', Oracle: '#F80000', LlamaIndex: '#B26BFF', Cohere: '#FF7759', Neon: '#00E599', Pinecone: null,
  Elasticsearch: '#FEC514', Logstash: '#00BFB3', Kibana: '#F04E98', linkedin: '#0A66C2', Photoshop: '#31A8FF', Premiere: '#9999FF',
  AfterEffects: '#9999FF', globe: null, star: '#FFC83D', qr: null, trophy: null, play: null,
};
const siFor = name => { const slug = SI[name] ?? name.toLowerCase(); return icons['si' + slug[0].toUpperCase() + slug.slice(1)]; };
const lum = hex => { const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
// The logo's brand colour, nudged toward the text colour only when it would be too faint on the card (black logos on a black card).
export function brandColor(name, T) {
  const hex = name in BRAND ? BRAND[name] : siFor(name) ? '#' + siFor(name).hex : null;
  return hex ? readable(hex, T) : T.text;
}
// A logo colour made readable on the card: black or gray logos take the text colour, others are mixed toward it.
export function readable(hex, T) {
  let c = hex.toUpperCase();
  const ch = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  if (contrast(c, T.bg) < 3.2 && Math.max(...ch) - Math.min(...ch) < 40) return T.text; // black or gray logos: plain text colour
  for (let t = 0.1; contrast(c, T.bg) < 3.2 && t <= 1; t += 0.1) c = mix(hex, T.text, t);
  return c;
}

export function iconSvg(name, x, y, size, fill) {
  const k = size / 24, at = `transform="translate(${+x.toFixed(1)} ${+y.toFixed(1)}) scale(${+k.toFixed(4)})"`;
  const si = siFor(name);
  if (si) return `<path ${at} fill="${fill}" d="${si.path}"/>`;
  const line = LINE[name] ?? LINE[name.toLowerCase()];
  if (line) return `<g ${at} fill="none" stroke="${fill}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${line}</g>`;
  if (LETTERS[name]) {
    // Letter logos are drawn as paths-free text inside a rounded square; the card adds the glyphs to its font subset.
    return { letters: LETTERS[name], x, y, size, fill };
  }
  return `<g ${at} fill="none" stroke="${fill}" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="4"/></g>`;
}
// Draws an icon on a card, including letter logos.
export function drawIcon(card, name, x, y, size, fill = card.T.text) {
  const r = iconSvg(name, x, y, size, fill);
  if (typeof r === 'string') return r;
  const fs = r.letters.length > 2 ? size * 0.36 : size * 0.48;
  return `<rect x="${x + size * 0.04}" y="${y + size * 0.04}" width="${size * 0.92}" height="${size * 0.92}" rx="${size * 0.2}" fill="none" stroke="${fill}" stroke-width="${size / 14}"/>` +
    card.text(x + size / 2, y + size / 2 + fs * 0.36, r.letters, { size: fs, weight: 700, anchor: 'middle', fill });
}

// GitHub's colour for a few languages, used only as a small dot.
export const LANG_COLOR = { Python: '#3572A5', TypeScript: '#3178C6', JavaScript: '#F1E05A', HTML: '#E34C26', CSS: '#663399', Dart: '#00B4AB', 'Jupyter Notebook': '#DA5B0B', Java: '#B07219', C: '#555555', HCL: '#844FBA', Cuda: '#3A4E3A' };

// Longest run of days with at least one contribution.
export function longest(days) {
  let best = { days: 0 }, run = [];
  for (const d of days) {
    run = d.count ? [...run, d.date] : [];
    if (run.length > best.days) best = { days: run.length, from: run[0], to: run.at(-1) };
  }
  return best;
}
