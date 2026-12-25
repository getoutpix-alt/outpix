# Outpix

[![License: MIT](https://img.shields.io/badge/License-MIT-white.svg)](LICENSE)

The onchain AI studio for token launches on Robinhood Chain. Live at [outpix.xyz](https://www.outpix.xyz).

## What's inside

- `public/` — the site: Explore, Launch Copy (`create`), Gallery, Docs and the app pages
- `src/wallet.jsx` — Privy login and wallet (Robinhood Chain, chain ID 4663)
- `api/` — Vercel functions
  - `copy.js` — Launch Copy: names, copy and the vector logo, saves history
  - `logo.js`, `mascot.js`, `stickers.js` — image logos, mascots and sticker packs
  - `memes.js` — meme sets
  - `history.js` — a user's saved launches
  - `gallery.js` — public gallery, creator profiles, weekly challenge and launch counter
  - `og.js`, `s.js`, `t.js` — share cards, share pages and public token pages
- `public/launch.js` — fill in the $OUTPIX contract and Pons link after launch to switch on every Buy button

## Environment variables (set in Vercel, never in this repo)

All keys live in the Vercel project settings and are never committed. You need a Privy app ID, keys for the text and image AI services the functions in `api/` call, and an Upstash Redis store. Daily limits and the admin token are optional and have safe defaults.

## Develop

```
npm install
npm run build
```

## Contributing

Pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE). The Outpix name and logo are not covered by the license.
