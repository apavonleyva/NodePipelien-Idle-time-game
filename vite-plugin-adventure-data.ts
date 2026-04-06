/**
 * Vite plugin that exposes API routes for reading/writing adventure data files
 * to the local `adventureData/` folder during development.
 *
 * Routes:
 *   POST /api/adventure/save   — save a monolithic adventure JSON (legacy)
 *   GET  /api/adventure/list   — list saved adventure JSON files (legacy)
 *   GET  /api/adventure/load   — load a single JSON file (legacy)
 *   POST /api/export           — atomic write of a full adventure folder
 *   POST /api/import           — read all JSON files from an adventure folder
 *   GET  /api/export/slugs     — list available adventure folder slugs
 */

import type { Plugin } from 'vite'
import fs from 'fs'
import path from 'path'

const ADVENTURE_DIR = path.resolve(__dirname, 'adventureData')

/** Reject any slug that could escape the adventure dir */
function isValidSlug(slug: string): boolean {
  return /^[a-z0-9_-]{1,80}$/.test(slug) && !slug.includes('..')
}

function collectBody(req: import('http').IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = ''
    req.on('data', (chunk: Buffer) => { body += chunk.toString() })
    req.on('end', () => resolve(body))
    req.on('error', reject)
  })
}

function ensureDir() {
  if (!fs.existsSync(ADVENTURE_DIR)) {
    fs.mkdirSync(ADVENTURE_DIR, { recursive: true })
  }
}

export function adventureDataPlugin(): Plugin {
  return {
    name: 'adventure-data',
    configureServer(server) {
      // Save adventure data
      server.middlewares.use('/api/adventure/save', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end('Method not allowed')
          return
        }

        collectBody(req).then(body => {
          try {
            const data = JSON.parse(body)
            const filename = data.filename as string
            if (!filename || filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
              res.statusCode = 400
              res.end(JSON.stringify({ error: 'Invalid filename' }))
              return
            }

            ensureDir()
            const filePath = path.join(ADVENTURE_DIR, filename)
            fs.writeFileSync(filePath, JSON.stringify(data.content, null, 2), 'utf-8')

            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: true, path: filePath }))
          } catch (err) {
            res.statusCode = 500
            res.end(JSON.stringify({ error: String(err) }))
          }
        })
      })

      // List adventure files
      server.middlewares.use('/api/adventure/list', (_req, res) => {
        ensureDir()
        const files = fs.readdirSync(ADVENTURE_DIR)
          .filter(f => f.endsWith('.json'))
          .map(f => {
            const stat = fs.statSync(path.join(ADVENTURE_DIR, f))
            return { name: f, size: stat.size, modified: stat.mtimeMs }
          })
          .sort((a, b) => b.modified - a.modified)

        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(files))
      })

      // Load adventure file
      server.middlewares.use('/api/adventure/load', (req, res) => {
        const url = new URL(req.url ?? '', 'http://localhost')
        const filename = url.searchParams.get('file')
        if (!filename || filename.includes('..')) {
          res.statusCode = 400
          res.end(JSON.stringify({ error: 'Invalid filename' }))
          return
        }

        const filePath = path.join(ADVENTURE_DIR, filename)
        if (!fs.existsSync(filePath)) {
          res.statusCode = 404
          res.end(JSON.stringify({ error: 'File not found' }))
          return
        }

        const content = fs.readFileSync(filePath, 'utf-8')
        res.setHeader('Content-Type', 'application/json')
        res.end(content)
      })

      // ── Phase 8: Export — atomic folder write ───────────────────────────
      server.middlewares.use('/api/export', (req, res) => {
        if (req.method === 'GET') {
          // GET /api/export/slugs handled below; fall through for other GETs
          res.statusCode = 405
          res.end(JSON.stringify({ error: 'Method not allowed' }))
          return
        }

        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end(JSON.stringify({ error: 'Method not allowed' }))
          return
        }

        collectBody(req).then(body => {
          try {
            const payload = JSON.parse(body) as { slug: string; files: Record<string, string> }

            if (!payload.slug || !isValidSlug(payload.slug)) {
              res.statusCode = 400
              res.end(JSON.stringify({ error: 'Invalid or missing slug' }))
              return
            }

            if (!payload.files || typeof payload.files !== 'object') {
              res.statusCode = 400
              res.end(JSON.stringify({ error: 'Missing files payload' }))
              return
            }

            ensureDir()

            const finalDir = path.join(ADVENTURE_DIR, payload.slug)
            const tmpDir   = path.join(ADVENTURE_DIR, `${payload.slug}_tmp_${Date.now()}`)

            // Write to temp dir first
            fs.mkdirSync(tmpDir, { recursive: true })
            fs.mkdirSync(path.join(tmpDir, 'images'), { recursive: true })

            const filenames = Object.keys(payload.files)
            for (const filename of filenames) {
              if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
                fs.rmSync(tmpDir, { recursive: true, force: true })
                res.statusCode = 400
                res.end(JSON.stringify({ error: `Unsafe filename: ${filename}` }))
                return
              }
              fs.writeFileSync(path.join(tmpDir, filename), payload.files[filename], 'utf-8')
            }

            // Back up existing dir if present
            if (fs.existsSync(finalDir)) {
              const backupDir = path.join(ADVENTURE_DIR, '.backups')
              fs.mkdirSync(backupDir, { recursive: true })
              const backupPath = path.join(backupDir, `${payload.slug}-${Date.now()}`)
              fs.renameSync(finalDir, backupPath)
            }

            // Atomic rename: tmp → final
            fs.renameSync(tmpDir, finalDir)

            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({
              ok: true,
              path: finalDir,
              fileCount: filenames.length,
            }))
          } catch (err) {
            res.statusCode = 500
            res.end(JSON.stringify({ error: String(err) }))
          }
        }).catch(err => {
          res.statusCode = 500
          res.end(JSON.stringify({ error: String(err) }))
        })
      })

      // ── Phase 8: Import — read adventure folder ─────────────────────────
      server.middlewares.use('/api/import', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end(JSON.stringify({ error: 'Method not allowed' }))
          return
        }

        collectBody(req).then(body => {
          try {
            const payload = JSON.parse(body) as { slug: string }

            if (!payload.slug || !isValidSlug(payload.slug)) {
              res.statusCode = 400
              res.end(JSON.stringify({ error: 'Invalid or missing slug' }))
              return
            }

            const adventureDir = path.join(ADVENTURE_DIR, payload.slug)
            if (!fs.existsSync(adventureDir)) {
              res.statusCode = 404
              res.end(JSON.stringify({ error: `Adventure folder not found: ${payload.slug}` }))
              return
            }

            const files: Record<string, unknown> = {}
            const entries = fs.readdirSync(adventureDir)

            for (const entry of entries) {
              if (!entry.endsWith('.json')) continue
              const filePath = path.join(adventureDir, entry)
              const stat = fs.statSync(filePath)
              if (!stat.isFile()) continue
              try {
                const content = fs.readFileSync(filePath, 'utf-8')
                files[entry] = JSON.parse(content)
              } catch {
                files[entry] = null  // report unparseable file, let client handle
              }
            }

            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: true, slug: payload.slug, files }))
          } catch (err) {
            res.statusCode = 500
            res.end(JSON.stringify({ error: String(err) }))
          }
        }).catch(err => {
          res.statusCode = 500
          res.end(JSON.stringify({ error: String(err) }))
        })
      })

      // ── Phase 8: List adventure slugs ────────────────────────────────────
      server.middlewares.use('/api/export/slugs', (_req, res) => {
        ensureDir()
        const slugs: string[] = []
        try {
          const entries = fs.readdirSync(ADVENTURE_DIR)
          for (const entry of entries) {
            if (entry.startsWith('.') || entry.endsWith('.json')) continue
            const stat = fs.statSync(path.join(ADVENTURE_DIR, entry))
            if (stat.isDirectory()) slugs.push(entry)
          }
        } catch { /* return empty */ }

        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ slugs }))
      })
    },
  }
}
