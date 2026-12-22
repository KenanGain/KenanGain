# Updating the profile

Use Node.js 22 or newer (CI uses 24). Run all commands from `profile/`.
Install the locked dependencies with `npm ci`.

Edit `config.json` for profile content and styling, `contact.json` for contact cards,
or `cards-*.mjs` for card layouts. The root README layout lives in `render.mjs`.

Before rendering, refresh only what changed.

- **Stats** — CI runs `npm run fetch` to refresh snapshots over the network.
  Local renders use sample GitHub data if `data/github.json` is missing and
  an empty object if `data/social.json` is missing.
- **Media** — With FFmpeg installed, run `npm run media` for missing files or
  `npm run media -- --force` to rebuild everything. WebPs go in `media/` and
  YouTube thumbnails in `assets/thumbs/`.

## Regenerate and check

```sh
npm run render
npm run check
```

Rendering overwrites `../README.md` and writes light and dark SVGs to `cards/`.
Edit the sources above to keep changes across renders. The check tests SVG
rendering, titles and blocked content, verifies support and contact QR codes
in both themes, and checks local `profile/` image paths in the root README.

## Preview

Run `npm run preview` and open <http://localhost:4321> (override with `PORT`).
Preview requires network access and an authenticated GitHub CLI. The server
sends the root README to GitHub’s Markdown API via `gh` and serves this repo’s
images from disk. Use Match system, Dark and Light to review the cards.

Rerun `npm run render` after source edits. The browser reloads when the root
README or files in `cards/` or `media/` change. For a preview-only colour menu,
run `npm run palettes` to generate variants in `preview-cards/`, then refresh.
