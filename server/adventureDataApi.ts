/**
 * Vite dev-server middleware for adventure data import/export.
 *
 * Endpoints:
 *   GET  /api/export/slugs  — list available adventure slugs
 *   POST /api/export        — write adventure JSON to disk
 *   GET  /api/import        — read adventure JSON from disk (?slug=...)
 */

import type { Plugin } from 'vite';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'fs';
import { join, resolve } from 'path';

interface PathsConfig {
  adventureDataPath: string;
}

function getConfig(): PathsConfig {
  try {
    const raw = readFileSync(resolve(__dirname, '../config/paths.json'), 'utf-8');
    return JSON.parse(raw) as PathsConfig;
  } catch {
    return { adventureDataPath: '../Claude- Idle Game/adventureData' };
  }
}

function getAdventureRoot(): string {
  const config = getConfig();
  return resolve(__dirname, '..', config.adventureDataPath);
}

function parseBody(req: import('http').IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk: Buffer) => { body += chunk.toString(); });
    req.on('end', () => {
      try { resolve(JSON.parse(body)); }
      catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

export function adventureDataApi(): Plugin {
  return {
    name: 'adventure-data-api',
    configureServer(server) {

      // GET /api/export/slugs — list slugs that have an adventure.json
      server.middlewares.use('/api/export/slugs', (req, res, next) => {
        if (req.method !== 'GET') return next();

        const root = getAdventureRoot();
        const slugs: string[] = [];

        if (existsSync(root)) {
          for (const entry of readdirSync(root)) {
            const full = join(root, entry);
            if (statSync(full).isDirectory() && existsSync(join(full, 'adventure.json'))) {
              slugs.push(entry);
            }
          }
        }

        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ slugs }));
      });

      // POST /api/export — write adventure JSON to {root}/{slug}/adventure.json
      server.middlewares.use('/api/export', (req, res, next) => {
        if (req.method !== 'POST') return next();

        parseBody(req).then((data) => {
          const payload = data as { slug?: string };
          if (!payload.slug) {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'Missing slug in request body' }));
            return;
          }

          const root = getAdventureRoot();
          const adventureDir = join(root, payload.slug);
          mkdirSync(adventureDir, { recursive: true });
          writeFileSync(join(adventureDir, 'adventure.json'), JSON.stringify(data, null, 2), 'utf-8');

          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: true }));
        }).catch((err: unknown) => {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: String(err) }));
        });
      });

      // GET /api/import?slug=... — read adventure JSON from disk
      server.middlewares.use('/api/import', (req, res, next) => {
        if (req.method !== 'GET') return next();

        const url = new URL(req.url ?? '', 'http://localhost');
        const slug = url.searchParams.get('slug');

        if (!slug) {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: 'Missing slug query parameter' }));
          return;
        }

        const root = getAdventureRoot();
        const filePath = join(root, slug, 'adventure.json');

        if (!existsSync(filePath)) {
          res.statusCode = 404;
          res.end(JSON.stringify({ error: `Adventure "${slug}" not found` }));
          return;
        }

        const fileContent = readFileSync(filePath, 'utf-8');
        res.setHeader('Content-Type', 'application/json');
        res.end(fileContent);
      });
    },
  };
}
