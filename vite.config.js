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
  Roadmap: '<path d="M5 20.5V4"/><path d="M5 4.5h11.5l-2 3.8 2 3.7H5" class="ac"/>',
  Gallery: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="9" cy="9.2" r="1.7" class="ac"/><path d="M20.5 15.5 16 11l-9 9.5"/>',
  More: '<path d="M10.3 3.6a1.8 1.8 0 0 1 3.4 0l.3.9a1.8 1.8 0 0 0 2.5 1l.8-.4a1.8 1.8 0 0 1 2.4 2.4l-.4.8a1.8 1.8 0 0 0 1 2.5l.9.3a1.8 1.8 0 0 1 0 3.4l-.9.3a1.8 1.8 0 0 0-1 2.5l.4.8a1.8 1.8 0 0 1-2.4 2.4l-.8-.4a1.8 1.8 0 0 0-2.5 1l-.3.9a1.8 1.8 0 0 1-3.4 0l-.3-.9a1.8 1.8 0 0 0-2.5-1l-.8.4a1.8 1.8 0 0 1-2.4-2.4l.4-.8a1.8 1.8 0 0 0-1-2.5l-.9-.3a1.8 1.8 0 0 1 0-3.4l.9-.3a1.8 1.8 0 0 0 1-2.5l-.4-.8a1.8 1.8 0 0 1 2.4-2.4l.8.4a1.8 1.8 0 0 0 2.5-1z"/><circle cx="12" cy="12" r="3" class="ac"/>'
}
// One bottom nav for every page: Explore, Create, Gallery, Studio, More (sheet with everything else).
const NAV_ON = { 'index.html': 'Explore', 'create.html': 'Create', 'gallery.html': 'Gallery', 'token.html': 'Gallery', 'docs.html': 'More', 'changelog.html': 'More', 'video.html': 'More', 'burns.html': 'More', 'launch.html': 'More' }
const stdNav = (s, f) => s.replace(/<nav class="bnav"[^>]*>[\s\S]*?<\/nav>/, () => {
  const on = NAV_ON[f], app = f === 'app.html'
  const items = [['Explore', 'index.html'], ['Create', 'create'], ['Gallery', 'gallery'], ['Studio', app ? '#studio" data-p="studio' : 'app#studio'], ['More', '#more" data-more="1']]
  return '<nav class="bnav" aria-label="Main">\n' + items.map(([l, h]) => `  <a href="${h}"${on === l ? ' class="on"' : ''}><svg></svg>${l}</a>`).join('\n') + '\n</nav>'
})
// Header links for wide screens. Phones use the bottom bar.
const TOP = [['Create', 'create', 'create.html'], ['Video Studio', 'video', 'video.html'], ['Gallery', 'gallery', 'gallery.html token.html'], ['$OUTPIX', 'launch', 'launch.html burns.html'], ['Pricing', 'app#pay', '', 'pay'], ['Docs', 'docs', 'docs.html changelog.html'], ['More', '#more', '']]
const topNav = (s, f) => s.replace(/(<header class="top">[\s\S]*?class="logo"[\s\S]*?<\/a>)/, m => m + '\n    <nav class="tnav" aria-label="Site">' + TOP.map(([l, h, on, tab]) => `<a href="${f === 'app.html' && tab ? '#' + tab : h}"${on.split(' ').includes(f) ? ' class="on"' : ''}${tab ? ` data-h="${tab}"${f === 'app.html' ? ` data-p="${tab}"` : ''}` : ''}${l === 'More' ? ' data-more="1"' : ''}>${l}</a>`).join('') + '</nav>')
const navIcons = s => s.replace(/(<nav class="bnav"[^>]*>)([\s\S]*?)(<\/nav>)/, (m, a, body, c) =>
  a + body.replace(/<a ([^>]*)>\s*<svg[\s\S]*?<\/svg>\s*([A-Za-z]+)\s*<\/a>/g, (mm, attrs, label) =>
    `<a ${attrs} aria-label="${label}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[label] || ''}</svg><span>${label}</span></a>`) + c)

// Shared modern footer, injected on every page at build time.
const FOOTER = `<footer class="ft">
  <div class="wrap">
    <div class="ft-top">
      <div class="ft-brand">
        <a href="index.html" class="ft-logo"><img src="logo-3d.webp" alt="" width="44" height="44"><span>outpix</span></a>
        <p>The AI studio for token launches. One sentence in, a full launch out.</p>
        <div class="ft-row"><span class="ft-status"><i></i>$OUTPIX is live on Robinhood Chain</span>
          <a class="ft-ic" href="https://x.com/getoutpix" target="_blank" rel="noopener" aria-label="Outpix on X"><svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M17.8 3h3.1l-6.8 7.8 8 10.2h-6.3l-4.9-6.4L5.3 21H2.2l7.3-8.3L1.8 3h6.4l4.4 5.9zm-1.1 16.2h1.7L7.4 4.7H5.6z"/></svg></a>
          <a class="ft-ic" href="https://github.com/getoutpix-alt/outpix" target="_blank" rel="noopener" aria-label="Outpix on GitHub"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 2.9.8.1-.7.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/></svg></a>
        </div>
        <a class="ft-hey" href="https://heyresearch.xyz/project/outpix?utm_source=badge&amp;utm_medium=html" target="_blank" rel="noopener"><img src="https://heyresearch.xyz/api/badge/outpix?style=pill&amp;theme=dark" alt="Outpix on HEY Research Lab" width="432" height="36" loading="lazy"></a>
      </div>
      <div class="ft-cols">
        <div><h5>Create</h5><a href="create">Launch Copy</a><a href="video">Video Studio</a><a href="create?challenge=1">Weekly challenge</a><a href="app#studio">Studio</a><a href="app#pay">Pricing</a></div>
        <div><h5>Discover</h5><a href="gallery">Gallery</a><a href="gallery?tab=creators">Top creators</a><a href="recap">Weekly recap</a></div>
        <div><h5>$OUTPIX</h5><a href="launch">Token</a><a href="app#token">Holder tiers</a><a href="burns">Burns</a><a href="https://ponsfamily.com/launchpad/0xa595bb280e72c0823075f158621be5db0b1b7ba3" target="_blank" rel="noopener" data-buy>Buy on Pons</a></div>
        <div><h5>Resources</h5><a href="docs">Docs</a><a href="changelog">Changelog</a><a href="docs#roadmap">Roadmap</a><a href="docs#brand">Brand kit</a><a href="https://github.com/getoutpix-alt/outpix" target="_blank" rel="noopener">GitHub</a></div>
      </div>
    </div>
    <div class="ft-word" aria-hidden="true">outpix</div>
    <div class="ft-bot"><span>\u00a9 2026 Outpix \u00b7 Open source, MIT</span><p>$OUTPIX is a utility token for accessing Outpix. Token prices move with the market, and features and timelines may evolve as Outpix grows.</p></div>
  </div>
</footer>`

// Share previews and search meta for every page.
const SITE = 'https://www.outpix.xyz'
const seo = (s, f) => {
  const title = (s.match(/<title>([^<]*)<\/title>/) || [])[1] || 'Outpix'
  const desc = (s.match(/<meta name="description" content="([^"]*)"/) || [])[1] || 'The AI studio for token launches on Robinhood Chain.'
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
      s = topNav(navIcons(stdNav(s, f)), f)
      s = seo(s, f)
      s = s.replace(/<link rel="icon"[^>]*>/, '<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">\n<link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png">')
      s = s.split('X and Telegram live').join('X community live')
      // launch wiring: contract field and buy buttons switch on from launch.js
      if (/<footer>[\s\S]*?<\/footer>/.test(s)) s = s.replace(/<footer>[\s\S]*?<\/footer>/, FOOTER)
      else s = s.replace('<nav class="bnav"', FOOTER + '\n\n<nav class="bnav"')
      s = s.replace('</head>', '<link rel="stylesheet" href="fx.css">\n<link rel="stylesheet" href="ui.css">\n</head>')
      if (!s.includes('src="launch.js"')) s = s.replace('<div class="toast"', '<script src="launch.js"></script>\n<div class="toast"')
      if (s.includes('class="bnav"') && !s.includes('src="more.js"')) s = s.replace('</body>', '<script src="more.js"></script>\n</body>')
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
