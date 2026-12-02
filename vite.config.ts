import { defineConfig, type Plugin } from 'vite'

// Absolute URLs in index.html (canonical, Open Graph, structured data) are written for the production
// domain. Vercel preview deployments name their own URL and are kept out of search. SITE_URL overrides both.
const PRODUCTION = 'https://noxquantum.com'
const isPreview = process.env.VERCEL_ENV === 'preview' || process.env.VERCEL_ENV === 'development'
const SITE = (
  process.env.SITE_URL ||
  (isPreview && process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : PRODUCTION)
).replace(/\/$/, '')
const VERIFY = process.env.GOOGLE_SITE_VERIFICATION || ''
const ROBOTS = isPreview
  ? 'noindex,nofollow'
  : 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1'

/** Host, robots and verification tags; robots.txt and sitemap.xml; inlined CSS and a preloaded display font. */
const site = (): Plugin => ({
  name: 'noxquantum-site',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(html, ctx) {
      html = html.replaceAll(PRODUCTION, SITE)
      const head = [`<meta name="robots" content="${ROBOTS}" />`]
      if (VERIFY) head.push(`<meta name="google-site-verification" content="${VERIFY}" />`)

      const bundle = ctx.bundle ?? {}
      // The display font is needed for the first screen, so fetch it alongside the HTML.
      const font = Object.keys(bundle).find((f) => /newsreader-latin-opsz-normal.*\.woff2$/.test(f))
      if (font) {
        head.push(`<link rel="preload" href="/${font}" as="font" type="font/woff2" crossorigin />`)
      }
      // The stylesheet is small: inline it to save a render-blocking request.
      for (const [file, chunk] of Object.entries(bundle)) {
        if (chunk.type !== 'asset' || !file.endsWith('.css')) continue
        const link = new RegExp(`<link rel="stylesheet"[^>]*href="/${file}"[^>]*>`)
        if (!link.test(html)) continue
        html = html.replace(link, `<style>${String(chunk.source)}</style>`)
        delete bundle[file]
      }
      return html.replace('<meta name="theme-color"', `${head.join('\n    ')}\n    $&`)
    },
  },
  generateBundle() {
    const robots = isPreview
      ? 'User-agent: *\nDisallow: /\n'
      : `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots })
    if (isPreview) return
    const today = new Date().toISOString().slice(0, 10)
    this.emitFile({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${SITE}/</loc>\n    <lastmod>${today}</lastmod>\n  </url>\n</urlset>\n`,
    })
  },
})

export default defineConfig({
  plugins: [site()],
  server: { host: true, port: 5173 },
  preview: { port: 5173 },
})
