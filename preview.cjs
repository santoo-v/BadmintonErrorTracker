// Local preview for phones and the offline browser test. Only serve app assets.
const http = require('node:http')
const fs = require('node:fs/promises')
const path = require('node:path')

const assets = new Set([
  'index.html', 'style.css', 'app.js', 'tracker.mjs', 'icons.mjs', 'sw.js',
  'icon.svg', 'flight.svg', 'manifest.webmanifest'
])
const mime = {html:'text/html', css:'text/css', js:'text/javascript', mjs:'text/javascript',
  svg:'image/svg+xml', webmanifest:'application/manifest+json'}

function preview(base = '/') {
  return http.createServer(async (req, res) => {
    const url = req.url.split('?')[0]
    const name = url.slice(base.length) || 'index.html'
    if (!url.startsWith(base) || !assets.has(name) || !['GET','HEAD'].includes(req.method)) {
      return res.writeHead(404).end()
    }
    try {
      const file = await fs.readFile(path.join(__dirname, name))
      const type = mime[name.split('.').at(-1)]
      res.writeHead(200, {'Content-Type': type + '; charset=utf-8', 'Cache-Control':'no-cache'}).end(file)
    } catch {
      res.writeHead(404).end()
    }
  })
}

module.exports = preview
if (require.main === module) {
  preview().listen(8000, '127.0.0.1', () => {
    console.log('ShuttleLog preview at http://127.0.0.1:8000/  ·  Press Ctrl+C to stop')
  })
}
