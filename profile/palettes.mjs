// Draws the cards in every colour scheme into profile/preview-cards/<scheme>/ so the local preview can switch between them.
// Only for trying schemes: the README always uses profile/cards/ (config.palette).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { PALETTES } from './lib.mjs';

fs.rmSync(new URL('preview-cards', import.meta.url), { recursive: true, force: true });
for (const name of Object.keys(PALETTES)) {
  execFileSync(process.execPath, ['render.mjs', '--palette', name, '--out', `preview-cards/${name}`], { cwd: new URL('.', import.meta.url), stdio: 'inherit' });
}
// The README's own scheme without the card outlines, to compare.
const own = JSON.parse(fs.readFileSync(new URL('config.json', import.meta.url), 'utf8')).palette;
execFileSync(process.execPath, ['render.mjs', '--palette', own, '--no-border', '--out', `preview-cards/${own}-no-border`], { cwd: new URL('.', import.meta.url), stdio: 'inherit' });
