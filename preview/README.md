# Native project pages

Folio, Hyphae Light, Luma, Molekule Go and Ping are real text and separate pictures instead of slide pictures. Each uses the original 1440-wide coordinates in `content/<slug>.json`, the shared blocks in `app/native/` and its own media here in `preview/<slug>/`, which the export copies to `assets/<slug>/native/`. Hyphae Light keeps its whole page in `content/hyphae.json` with its own stylesheet.

`npm run build:github` builds them. `PORTFOLIO_NATIVE=false npm run build:github` builds the old slide pages, whose pictures stay in `public/assets/`.

New or changed media here needs its checksum in `scripts/public-assets.json`.
