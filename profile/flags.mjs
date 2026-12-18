// Flags drawn as small vector pictures, then turned into squares (32 x 18) for the cards.
// Each pixel is snapped to the flag's own colours, so the squares stay crisp.
import sharp from 'sharp';

export const FW = 32, FH = 18;
const star = (cx, cy, r, n = 5, inner = 0.4, rot = -90) => {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = ((rot + (i * 180) / n) * Math.PI) / 180, rr = i % 2 ? r * inner : r;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
};
// Union Jack, 60 x 30.
const JACK = `<clipPath id="s"><path d="M0,0v30h60V0z"/></clipPath><clipPath id="t"><path d="M30,15h30v15zv15H0zH0V0zV0h30z"/></clipPath>
<g clip-path="url(#s)"><path d="M0,0v30h60V0z" fill="#012169"/><path d="M0,0L60,30M60,0L0,30" stroke="#fff" stroke-width="6"/>
<path d="M0,0L60,30M60,0L0,30" clip-path="url(#t)" stroke="#C8102E" stroke-width="4"/><path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/>
<path d="M30,0v30M0,15h60" stroke="#C8102E" stroke-width="6"/></g>`;
const LEAF = '8,0.5 9.2,2.8 10.6,2.2 10.2,6.2 12.6,3.8 13,5 15.4,4.6 14.6,7.2 15.6,7.8 12,10.8 12.4,12.2 8.6,11.6 8.6,15.5 7.4,15.5 7.4,11.6 3.6,12.2 4,10.8 0.4,7.8 1.4,7.2 0.6,4.6 3,5 3.4,3.8 5.8,6.2 5.4,2.2 6.8,2.8';
const usStars = () => {
  let s = '';
  for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) s += `<circle cx="${(r % 2 ? 494 : 247) + c * 494}" cy="${210 + r * 210}" r="95" fill="#fff"/>`;
  return s;
};

const SVG = {
  CA: [`0 0 32 16`, `<rect width="32" height="16" fill="#fff"/><rect width="8" height="16" fill="#D52B1E"/><rect x="24" width="8" height="16" fill="#D52B1E"/>
    <polygon transform="translate(9.6 1.4) scale(0.8)" points="${LEAF}" fill="#D52B1E"/>`, ['#D52B1E', '#FFFFFF']],
  IN: [`0 0 30 20`, `<rect width="30" height="20" fill="#fff"/><rect width="30" height="6.67" fill="#FF9933"/><rect y="13.33" width="30" height="6.67" fill="#138808"/>
    <circle cx="15" cy="10" r="2.7" fill="none" stroke="#000080" stroke-width="0.8"/><circle cx="15" cy="10" r="0.8" fill="#000080"/>`, ['#FF9933', '#FFFFFF', '#138808', '#000080']],
  US: [`0 0 7410 3900`, `<rect width="7410" height="3900" fill="#B22234"/>${Array.from({ length: 6 }, (_, i) => `<rect y="${300 + i * 600}" width="7410" height="300" fill="#fff"/>`).join('')}
    <rect width="2964" height="2100" fill="#3C3B6E"/>${usStars()}`, ['#B22234', '#FFFFFF', '#3C3B6E']],
  GB: [`0 0 60 30`, JACK, ['#012169', '#FFFFFF', '#C8102E']],
  DE: [`0 0 5 3`, `<rect width="5" height="1" fill="#000"/><rect y="1" width="5" height="1" fill="#DD0000"/><rect y="2" width="5" height="1" fill="#FFCE00"/>`, ['#000000', '#DD0000', '#FFCE00']],
  SG: [`0 0 30 20`, `<rect width="30" height="20" fill="#fff"/><rect width="30" height="10" fill="#EF3340"/><circle cx="7" cy="5" r="3.6" fill="#fff"/><circle cx="8.6" cy="5" r="3.3" fill="#EF3340"/>
    ${[[11, 2.4], [13.2, 4], [12.4, 6.6], [9.6, 6.6], [8.8, 4]].map(([x, y]) => `<polygon points="${star(x, y, 1.05)}" fill="#fff"/>`).join('')}`, ['#EF3340', '#FFFFFF']],
  AU: [`0 0 60 30`, `<rect width="60" height="30" fill="#012169"/><g transform="scale(0.5)">${JACK}</g><polygon points="${star(15, 22.5, 4.2, 7, 0.45)}" fill="#fff"/>
    ${[[45, 25.5, 2.4], [37.5, 13.5, 2.4], [45, 4.5, 2.4], [51.5, 11.5, 2.4], [47.5, 16, 1.3]].map(([x, y, r]) => `<polygon points="${star(x, y, r, 7, 0.45)}" fill="#fff"/>`).join('')}`, ['#012169', '#FFFFFF', '#C8102E']],
  NZ: [`0 0 60 30`, `<rect width="60" height="30" fill="#012169"/><g transform="scale(0.5)">${JACK}</g>
    ${[[45, 24.5, 3], [39, 13.5, 2.7], [45, 5, 2.4], [51.5, 11.5, 2.7]].map(([x, y, r]) => `<polygon points="${star(x, y, r + 0.9)}" fill="#fff"/><polygon points="${star(x, y, r)}" fill="#C8102E"/>`).join('')}`, ['#012169', '#FFFFFF', '#C8102E']],
};

// { CA: [[hex, ...] x 32] x 18, ... }
export async function rasterFlags() {
  const out = {};
  for (const [code, [viewBox, body, palette]] of Object.entries(SVG)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${FW * 12}" height="${FH * 12}" viewBox="${viewBox}" preserveAspectRatio="none">${body}</svg>`;
    const { data } = await sharp(Buffer.from(svg)).resize(FW, FH, { fit: 'fill', kernel: 'mitchell' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const pal = palette.map(h => [h, [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))]);
    out[code] = Array.from({ length: FH }, (_, y) => Array.from({ length: FW }, (_, x) => {
      const px = [0, 1, 2].map(k => data[(y * FW + x) * 3 + k]);
      return pal.reduce((best, [h, rgb]) => { const d = rgb.reduce((n, v, k) => n + (v - px[k]) ** 2, 0); return d < best[1] ? [h, d] : best; }, [null, Infinity])[0];
    }));
  }
  return out;
}
