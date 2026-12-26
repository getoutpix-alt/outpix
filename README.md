# Outpix

[![Outpix on HEY Research Lab](https://heyresearch.xyz/api/badge/outpix)](https://heyresearch.xyz/project/outpix?utm_source=badge&utm_medium=readme)

[![License: MIT](https://img.shields.io/badge/License-MIT-white.svg)](LICENSE)

The AI studio for token launches on Robinhood Chain. Live at [outpix.xyz](https://www.outpix.xyz).

## What's inside

- `public/` — the site: Explore, Launch Copy (`create`), Gallery, Docs and the app pages
- `src/wallet.jsx` — Privy login and wallet (Robinhood Chain, chain ID 4663)
- `api/` — Vercel functions
  - `copy.js` — Launch Copy: names, copy and the vector logo, saves history
  - `logo.js`, `mascot.js`, `stickers.js` — image logos, mascots and sticker packs
  - `memes.js` — meme sets
  - `video.js` — scripts for the Video Studio
  - `voice.js` — AI voice for the Video Studio, one clip per scene
  - `burns.js` — every $OUTPIX burn, read from the chain
  - `page.js` — holder extras on token pages
  - `launch.js` — launches a saved result on Pons through the [Pons Launch API](https://docs.ponsfamily.com/launch-api/overview.md)
  - `history.js` — a user's saved launches
  - `gallery.js` — public gallery, creator profiles, weekly challenge and launch counter
  - `og.js`, `s.js`, `t.js` — share cards, share pages and public token pages
- `public/video-engine.js` — draws scene-based videos, makes the music and exports MP4 in the browser (uses [mp4-muxer](https://github.com/Vanilagy/mp4-muxer), MIT)
- `public/launch.js` — the $OUTPIX contract address and Pons link used by every Buy button

## Environment variables (set in Vercel, never in this repo)

All keys live in the Vercel project settings and are never committed. You need a Privy app ID, keys for the text and image AI services the functions in `api/` call, and an Upstash Redis store. Daily limits and the admin token are optional and have safe defaults. `PONS_API_KEY` is optional: with it, creators can launch without their own Pons key, and the creator fees start at the wallet that owns that key. Set `PONS_WALLET` to its public address too, the option stays closed without it. Move each launch's fees to its creator from `/admin`, signed in your own wallet.

## Develop

```
npm install
npm run build
```

## Changelog and token

Releases are listed in [CHANGELOG.md](CHANGELOG.md) and at [outpix.xyz/changelog](https://www.outpix.xyz/changelog). The only $OUTPIX contract, on Robinhood Chain (chain ID 4663): `0xa595bb280e72c0823075f158621be5db0b1b7ba3`

## Contributing

Pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE). The Outpix name and logo are not covered by the license.
