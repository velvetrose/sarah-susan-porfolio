import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

/**
 * Dev-only helper: the in-browser capture tool (/?capture) POSTs PNG data URLs
 * here so the static poster and OG image are rendered from the real model.
 * Only whitelisted filenames can be written, and only inside /public.
 */
function captureEndpoint(): Plugin {
  const allowed = new Set(['poster.png', 'poster-mobile.png', 'og-image.png'])
  return {
    name: 'capture-endpoint',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__capture', (req, res) => {
        if (req.method !== 'POST') return res.end()
        let body = ''
        req.on('data', (c) => (body += c))
        req.on('end', async () => {
          try {
            const { name, dataUrl } = JSON.parse(body) as { name: string; dataUrl: string }
            if (!allowed.has(name)) throw new Error('name not allowed')
            const b64 = dataUrl.replace(/^data:image\/png;base64,/, '')
            await writeFile(resolve(import.meta.dirname, 'public', name), Buffer.from(b64, 'base64'))
            res.end('ok')
          } catch (e) {
            res.statusCode = 400
            res.end(String(e))
          }
        })
      })
    },
  }
}

export default defineConfig({
  // GitHub Pages serves the site from /<repo>/; the deploy workflow sets BASE_PATH.
  base: process.env.BASE_PATH ?? "/",
  plugins: [react(), tailwindcss(), captureEndpoint()],
  // the lazily-loaded 3D chunk (three + r3f + drei) is ~1 MB raw / ~270 KB gzip by design
  build: { chunkSizeWarningLimit: 1100 },
})
