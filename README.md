# Outpix

[![License: MIT](https://img.shields.io/badge/License-MIT-white.svg)](LICENSE)

The onchain AI studio for token launches on Robinhood Chain. Live at [outpix.xyz](https://www.outpix.xyz).

## What's inside

- `public/` — the site: Explore, Launch Copy (`create`), Gallery, Docs and the app pages
- `src/wallet.jsx` — Privy login and wallet (Robinhood Chain, chain ID 4663)
- `api/` — Vercel functions
  - `copy.js` — Launch Copy (Claude), saves history
  - `mascot.js` — mascot images (fal.ai FLUX.2)
  - `history.js` — a user's saved launches
  - `gallery.js` — public gallery and launch counter
- `public/launch.js` — fill in the $OUTPIX contract and Pons link after launch to switch on every Buy button

## Environment variables (set in Vercel, never in this repo)

`VITE_PRIVY_APP_ID`, `ANTHROPIC_API_KEY`, `FAL_KEY`, `KV_REST_API_URL`, `KV_REST_API_TOKEN` (Upstash Redis).
Optional: `OUTPIX_DAILY_CAP`, `OUTPIX_IP_LIMIT`, `OUTPIX_MASCOT_LIMIT`, `OUTPIX_MASCOT_IP_LIMIT`, `OUTPIX_MASCOT_DAILY_CAP`, `OUTPIX_ADMIN_TOKEN`.

## Develop

```
npm install
npm run build
```

## Contributing

Pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE). The Outpix name and logo are not covered by the license.
