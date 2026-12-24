import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

// Modern tab-bar icons, swapped in for every page's bottom nav at build time.
const ICONS = {
  Explore: '<path d="M3.5 10.2 12 3.5l8.5 6.7V19a1.5 1.5 0 0 1-1.5 1.5h-4v-6h-6v6H5A1.5 1.5 0 0 1 3.5 19z"/>',
  Create: '<path d="M14.5 5.5 18.5 9.5 9 19H5v-4z"/><path d="M12.5 7.5l4 4"/><path d="M19 2.5v3M17.5 4h3" class="ac"/>',
  Studio: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="3.5" class="ac"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  Pay: '<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6H18a2 2 0 0 1 2 2v1"/><rect x="3.5" y="8.5" width="17" height="11.5" rx="3"/><circle cx="16.3" cy="14.3" r="1.3" class="ac"/>',
  Token: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M14.4 9.6c-.5-.8-1.4-1.2-2.4-1.2-1.4 0-2.4.8-2.4 1.8 0 2.4 4.9 1.3 4.9 3.8 0 1.1-1.1 1.9-2.5 1.9-1.1 0-2-.5-2.5-1.3"/>',
  Roadmap: '<path d="M5 20.5V4"/><path d="M5 4.5h11.5l-2 3.8 2 3.7H5" class="ac"/>'
}
const navIcons = s => s.replace(/(<nav class="bnav"[^>]*>)([\s\S]*?)(<\/nav>)/, (m, a, body, c) =>
  a + body.replace(/<a ([^>]*)>\s*<svg[\s\S]*?<\/svg>\s*([A-Za-z]+)\s*<\/a>/g, (mm, attrs, label) =>
    `<a ${attrs} aria-label="${label}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[label] || ''}</svg><span>${label}</span></a>`) + c)

// Shared modern footer, injected on every page at build time.
const FOOTER = `<footer class="ft">
  <div class="wrap">
    <div class="ft-top">
      <div class="ft-brand">
        <a href="index.html" class="ft-logo"><img src="logo-3d.webp" alt="" width="44" height="44"><span>outpix</span></a>
        <p>The onchain AI studio for token launches. Type a prompt, get a whole launch.</p>
        <span class="ft-status"><i></i>Launch Copy is live · Robinhood Chain</span>
      </div>
      <div class="ft-cols">
        <div><h5>Product</h5><a href="create">Launch Copy</a><a href="gallery">Gallery</a><a href="app#studio">Studio</a><a href="app#pay">Pricing</a><a href="launch">$OUTPIX</a></div>
        <div><h5>Community</h5><a href="https://x.com/getoutpix" target="_blank" rel="noopener">X / Twitter</a><a href="https://github.com/getoutpix-alt/outpix" target="_blank" rel="noopener">GitHub</a><a href="#" class="soon" data-buy>Buy on Pons</a></div>
        <div><h5>Resources</h5><a href="docs#roadmap">Roadmap</a><a href="docs">Docs</a><a href="docs#brand">Brand kit</a></div>
      </div>
    </div>
    <div class="ft-word" aria-hidden="true">outpix</div>
    <div class="ft-bot"><span>© 2026 Outpix</span><p>$OUTPIX is a utility token for accessing Outpix. Token prices move with the market, and features and timelines may evolve as Outpix grows.</p></div>
  </div>
</footer>`

// Share previews and search meta for every page.
const SITE = 'https://www.outpix.xyz'
const seo = (s, f) => {
  const title = (s.match(/<title>([^<]*)<\/title>/) || [])[1] || 'Outpix'
  const desc = (s.match(/<meta name="description" content="([^"]*)"/) || [])[1] || 'The onchain AI studio for token launches on Robinhood Chain.'
  const url = SITE + '/' + (f === 'index.html' ? '' : f.replace(/\.html$/, ''))
  s = s.replace(/<meta property="og:[^>]*>\n?/g, '')
  const tags = [
    `<link rel="canonical" href="${url}">`,
    `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`,
    `<link rel="manifest" href="/site.webmanifest">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="Outpix">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${desc}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${SITE}/og.png">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:site" content="@getoutpix">`,
    `<meta name="twitter:title" content="${title}">`,
    `<meta name="twitter:description" content="${desc}">`,
    `<meta name="twitter:image" content="${SITE}/og.png">`
  ].join('\n')
  return s.replace('</title>', '</title>\n' + tags)
}

// After build: use the 3D logo in the header and add the moving logo behind every page.
const brand = () => ({
  name: 'outpix-brand',
  apply: 'build',
  closeBundle() {
    const dir = path.resolve('dist')
    for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.html'))) {
      const p = path.join(dir, f)
      let s = fs.readFileSync(p, 'utf8')
      if (s.includes('href="fx.css"')) continue
      s = s.replace(/<img src="logo\.svg"/g, '<img src="logo-3d.webp"')
      s = s.split('<a href="#" class="soon">X</a>').join('<a href="https://x.com/getoutpix" target="_blank" rel="noopener">X</a>')
      s = navIcons(s)
      s = seo(s, f)
      s = s.replace(/<link rel="icon"[^>]*>/, '<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">\n<link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png">')
      s = s.split('X and Telegram live').join('X community live')
      // launch wiring: contract field and buy buttons switch on from launch.js
      s = s.split('<code>Announced at launch on Pons</code>').join('<code data-ca>Announced at launch on Pons</code>')
      s = s.split('<a href="#" class="btn btn-w btn-sm soon">Buy on Pons').join('<a href="#" class="btn btn-w btn-sm soon" data-buy>Buy on Pons')
      s = s.split('<a href="#" class="soon">Docs</a>').join('<a href="docs">Docs</a>')
      if (/<footer>[\s\S]*?<\/footer>/.test(s)) s = s.replace(/<footer>[\s\S]*?<\/footer>/, FOOTER)
      else s = s.replace('<nav class="bnav"', FOOTER + '\n\n<nav class="bnav"')
      s = s.replace('</head>', '<link rel="stylesheet" href="fx.css">\n</head>')
      if (!s.includes('src="launch.js"')) s = s.replace('<div class="toast"', '<script src="launch.js"></script>\n<div class="toast"')
      if (s.includes('assets/wallet.js') && !s.includes('src="notify.js"')) s = s.replace('</body>', '<script src="notify.js"></script>\n</body>')
      if (f === 'index.html') {
        s = s.replace('<body>', '<body class="home">')
        s = s.replace('<section class="hero">', '<section class="hero">\n<div class="bglogo" aria-hidden="true"><img src="logo-bg.webp" alt=""></div>')
      }
      fs.writeFileSync(p, s)
    }
  }
})

export default defineConfig({
  plugins: [react(), brand()],
  define: { 'process.env': {} },
  build: {
    outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 5000,
    rollupOptions: {
      input: { wallet: 'src/wallet.jsx' },
      output: { entryFileNames: 'assets/[name].js', chunkFileNames: 'assets/[name]-[hash].js', assetFileNames: 'assets/[name]-[hash][extname]' }
    }
  }
})
