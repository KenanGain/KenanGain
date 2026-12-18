// Local preview of the GitHub profile README. No dependencies.
// Buttons at the top switch the cards between light and dark.
// Run: node preview/server.mjs   then open http://localhost:4321
// GitHub's own Markdown API (through the `gh` CLI) does the rendering, so the HTML matches github.com.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const README = path.join(ROOT, 'README.md');
const PORT = Number(process.env.PORT) || 4321;
const REPO = 'KenanGain/KenanGain';
const TYPES = { '.gif': 'image/gif', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
// The headers raw.githubusercontent.com sends with images, so cards are tested under the same rules.
const GITHUB_IMAGE_HEADERS = { 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox", 'x-content-type-options': 'nosniff' };

let cache = { source: null, html: '' };

function githubRender(text) {
  return new Promise((resolve, reject) => {
    const child = execFile('gh', ['api', 'markdown', '--method', 'POST', '--input', '-'],
      { maxBuffer: 32 * 1024 * 1024 },
      (err, out, stderr) => (err ? reject(new Error(stderr || err.message)) : resolve(out)));
    child.stdin.on('error', () => {});
    child.stdin.end(JSON.stringify({ text, mode: 'gfm', context: REPO }));
  });
}

// Use the files on disk for this repo's images, and raw URLs for images in other repos (github.com does the same).
function fixImages(html) {
  return html.replace(/(<(?:img\b[^>]*?\ssrc|source\b[^>]*?\ssrcset)=")([^"]+)(")/g, (_, a, src, z) => {
    const own = `https://github.com/${REPO}/blob/main/`;
    if (src.startsWith(own)) src = '/' + src.slice(own.length);
    else if (/^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\//.test(src)) src = src.replace('/blob/', '/raw/');
    else if (!/^(https?:|data:|\/)/.test(src)) src = '/' + src.replace(/^\.\//, '');
    return a + src + z;
  });
}

// The API drops inline width/height from <img style="...">, but the github.com profile page keeps them.
function restoreSizes(html, source) {
  const sizes = new Map();
  for (const [tag] of source.matchAll(/<img\b[^>]*>/g)) {
    const src = tag.match(/\ssrc=["']([^"']+)["']/)?.[1];
    const style = tag.match(/\sstyle=["']([^"']+)["']/)?.[1] ?? '';
    const size = [...style.matchAll(/(?:^|;)\s*((?:width|height):\s*\d+px)/g)].map(m => m[1]).join('; ');
    if (src && size) sizes.set(src, size);
  }
  return html.replace(/<img\b[^>]*>/g, tag => {
    // Images GitHub proxies keep their original address in data-canonical-src.
    const src = (tag.match(/\sdata-canonical-src="([^"]+)"/) ?? tag.match(/\ssrc="([^"]+)"/))?.[1].replace(/&amp;/g, '&');
    const size = sizes.get(src) ?? sizes.get(decodeURIComponent(src ?? ''));
    return size ? tag.replace('style="', `style="${size}; `) : tag;
  });
}

// The API signs uploaded images with links that expire in minutes. Put the README's permanent addresses back.
function unsignUploads(html, source) {
  return html.replace(/https:\/\/private-user-images\.githubusercontent\.com\/[^"]*?([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})[^"]*/g,
    (signed, id) => source.match(new RegExp(`https://github\\.com/[^"'\\s]*${id}`))?.[0] ?? signed);
}

async function render() {
  const source = fs.readFileSync(README, 'utf8');
  if (source !== cache.source) {
    const html = unsignUploads(await githubRender(source), source);
    cache = { source, html: fixImages(restoreSizes(html, source)) };
  }
  return cache.html;
}

const page = body => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>KenanGain profile preview</title>
<link rel="stylesheet" class="gh-css" data-media="(prefers-color-scheme: light)" media="(prefers-color-scheme: light)" href="https://cdn.jsdelivr.net/npm/github-markdown-css@5/github-markdown-light.min.css">
<link rel="stylesheet" class="gh-css" data-media="(prefers-color-scheme: dark)" media="(prefers-color-scheme: dark)" href="https://cdn.jsdelivr.net/npm/github-markdown-css@5/github-markdown-dark.min.css">
<style>
:root{color-scheme:light dark;--bg:#fff;--fg:#1f2328;--mut:#59636e;--line:#d1d9e0}
@media (prefers-color-scheme:dark){:root{--bg:#0d1117;--fg:#f0f6fc;--mut:#9198a1;--line:#3d444d}}
body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.5 -apple-system,"Segoe UI",Helvetica,Arial,sans-serif}
.wrap{max-width:1280px;margin:0 auto;padding:24px 32px;box-sizing:border-box;display:grid;grid-template-columns:296px minmax(0,1fr);gap:24px}
nav{position:sticky;top:24px;align-self:start;max-height:calc(100vh - 48px);overflow:auto}
nav b{display:block;margin-bottom:8px}nav a{display:block;padding:3px 0;color:var(--mut);text-decoration:none}nav a:hover{color:var(--fg)}
nav a.sub{padding-left:14px}
.markdown-body{font-size:14px} /* profile pages use 14px, not the usual 16px */
main{border:1px solid var(--line);border-radius:6px;padding:24px}
.file{font:12px ui-monospace,Consolas,monospace;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px}
.modes select{font:inherit;margin:0 14px 0 6px;padding:3px 6px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--fg)}
.modes button{font:inherit;margin-left:4px;padding:3px 10px;border:1px solid var(--line);border-radius:6px;background:transparent;color:var(--fg);cursor:pointer}.modes button[aria-pressed=true]{background:#E1141A;border-color:#E1141A;color:#fff}
html[data-mode=dark]{--bg:#0d1117;--fg:#f0f6fc;--mut:#9198a1;--line:#3d444d;color-scheme:dark}
html[data-mode=light]{--bg:#fff;--fg:#1f2328;--mut:#59636e;--line:#d1d9e0;color-scheme:light}
@media (max-width:767px){.wrap{grid-template-columns:minmax(0,1fr);padding:16px}nav{display:none}}
</style></head><body><div class="wrap"><nav aria-label="Sections"><b>Sections</b></nav>
<main><div class="file"><span>KenanGain / README.md</span><span class="modes">${schemeSelect()}Cards: <button data-mode="auto">Match system</button><button data-mode="dark">Dark</button><button data-mode="light">Light</button></span></div><article class="markdown-body">${body}</article></main></div>
<script>
const nav=document.querySelector('nav');
document.querySelectorAll('article h1,article h2,article h3').forEach((h,i)=>{
  const t=h.textContent.trim()||h.querySelector('img')?.alt||'';if(!t||h.closest('details'))return;
  h.id=h.id||'s'+i;const a=document.createElement('a');a.href='#'+h.id;a.textContent=t;if(h.tagName==='H3')a.className='sub';nav.append(a)});
// Light/dark switch: GitHub picks the card by prefers-color-scheme, so the switch rewrites each <source>'s media.
function setMode(m){localStorage.mode=m;document.documentElement.dataset.mode=m;
  document.querySelectorAll('link.gh-css').forEach(l=>{const dark=l.dataset.media.includes('dark');l.media=m==='auto'?l.dataset.media:(m==='dark')===dark?'all':'not all'});
  document.querySelectorAll('picture source').forEach(s=>{s.dataset.media??=s.media;s.media=m==='auto'?s.dataset.media:m==='dark'?'all':'not all'});
  document.querySelectorAll('.modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===m))}
document.querySelectorAll('.modes button').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
setMode(localStorage.mode||'auto');
// Colour scheme switch (preview only): shows the cards from profile/preview-cards/<scheme>/, made by "npm run palettes".
function setScheme(p){localStorage.scheme=p;
  document.querySelectorAll('article img, article source').forEach(el=>{const k=el.tagName==='IMG'?'src':'srcset';
    el.dataset.orig??=el.getAttribute(k);if(!el.dataset.orig.includes('/profile/cards/'))return;
    el.setAttribute(k,p?el.dataset.orig.replace('/profile/cards/','/profile/preview-cards/'+p+'/'):el.dataset.orig)})}
const sel=document.querySelector('.modes select');
if(sel){if([...sel.options].some(o=>o.value===localStorage.scheme))sel.value=localStorage.scheme;sel.onchange=()=>setScheme(sel.value);setScheme(sel.value)}
new EventSource('/__reload').onmessage=()=>location.reload();
</script></body></html>`;

// The scheme menu lists the folders "npm run palettes" made; the first choice is what README.md really uses.
function schemeSelect() {
  const dir = path.join(ROOT, 'profile', 'preview-cards');
  if (!fs.existsSync(dir)) return '';
  const names = fs.readdirSync(dir).filter(n => fs.statSync(path.join(dir, n)).isDirectory());
  return 'Colours:<select><option value="">README (config.palette)</option>' + names.map(n => `<option value="${n}">${n}</option>`).join('') + '</select>';
}
const escape = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const clients = new Set();
let timer;
fs.watch(ROOT, { recursive: true }, (_, name) => {
  if (!name || !/^(README\.md|profile[\\/](cards|media)[\\/])/.test(name)) return;
  clearTimeout(timer);
  timer = setTimeout(() => clients.forEach(c => c.write('data: reload\n\n')), 200);
});

http.createServer(async (req, res) => {
  let url;
  try { url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400).end(); return; }
  if (url === '/__reload') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
    res.write(': connected\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  if (url === '/') {
    try {
      const html = page(await render());
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(html);
    } catch (e) {
      res.writeHead(500, { 'content-type': 'text/html; charset=utf-8' })
        .end(page(`<h2>Could not render README.md</h2><p>Check that <code>gh auth status</code> works and that you are online.</p><pre>${escape(e.message)}</pre>`));
    }
    return;
  }
  // Only images inside the repo are served.
  const file = path.join(ROOT, url);
  const type = TYPES[path.extname(file).toLowerCase()];
  if (!type || !file.startsWith(ROOT + path.sep) || !fs.existsSync(file)) { res.writeHead(404).end('Not found'); return; }
  res.writeHead(200, { 'content-type': type, 'content-length': fs.statSync(file).size, 'cache-control': 'no-cache', ...GITHUB_IMAGE_HEADERS });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log(`Profile preview: http://localhost:${PORT}`));
