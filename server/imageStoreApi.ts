/**
 * Vite dev-server middleware for image storage.
 * Handles upload, save, list, and serve images under the adventure folder.
 * Enforces path safety: no "..", no absolute paths, only under allowed root.
 */

import type { Plugin } from 'vite';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'fs';
import { join, resolve, relative, extname } from 'path';
import { createHash } from 'crypto';

interface ImageStoreConfig {
  adventureDataPath: string;
}

function getConfig(): ImageStoreConfig {
  try {
    const raw = readFileSync(resolve(__dirname, '../config/paths.json'), 'utf-8');
    return JSON.parse(raw) as ImageStoreConfig;
  } catch {
    return { adventureDataPath: '../Claude- Idle Game/adventureData' };
  }
}

/** Validate that a path doesn't escape the allowed root. */
function isPathSafe(requestedPath: string, root: string): boolean {
  if (requestedPath.includes('..')) return false;
  const resolved = resolve(root, requestedPath);
  const rel = relative(root, resolved);
  return !rel.startsWith('..') && !rel.startsWith('/');
}

export function imageStoreApi(): Plugin {
  return {
    name: 'image-store-api',
    configureServer(server) {
      // Serve images: GET /api/images/:path
      server.middlewares.use('/api/images', (req, res, next) => {
        if (req.method !== 'GET') return next();

        const config = getConfig();
        const root = resolve(__dirname, '..', config.adventureDataPath);
        const imagePath = decodeURIComponent(req.url?.replace(/^\//, '') ?? '');

        if (!imagePath || !isPathSafe(imagePath, root)) {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: 'Invalid image path' }));
          return;
        }

        const fullPath = resolve(root, imagePath);
        if (!existsSync(fullPath)) {
          res.statusCode = 404;
          res.end(JSON.stringify({ error: 'Image not found' }));
          return;
        }

        const ext = extname(fullPath).toLowerCase();
        const mimeMap: Record<string, string> = {
          '.png': 'image/png',
          '.jpg': 'image/jpeg',
          '.jpeg': 'image/jpeg',
          '.webp': 'image/webp',
        };

        res.setHeader('Content-Type', mimeMap[ext] ?? 'application/octet-stream');
        res.end(readFileSync(fullPath));
      });

      // Upload image: POST /api/images/upload
      server.middlewares.use('/api/images/upload', (req, res, next) => {
        if (req.method !== 'POST') return next();

        let body = '';
        req.on('data', (chunk: Buffer) => { body += chunk.toString(); });
        req.on('end', () => {
          try {
            const { adventureSlug, category, filename, base64Data } = JSON.parse(body) as {
              adventureSlug: string;
              category: string;
              filename: string;
              base64Data: string;
            };

            if (!adventureSlug || !filename || !base64Data) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Missing required fields: adventureSlug, filename, base64Data' }));
              return;
            }

            const config = getConfig();
            const root = resolve(__dirname, '..', config.adventureDataPath);
            const imageDir = join(root, adventureSlug, 'images', category || 'uncategorized');
            const relativePath = join(adventureSlug, 'images', category || 'uncategorized', filename);

            if (!isPathSafe(relativePath, root)) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Invalid path' }));
              return;
            }

            // Strip data URL prefix if present
            const rawBase64 = base64Data.replace(/^data:image\/[^;]+;base64,/, '');
            const buffer = Buffer.from(rawBase64, 'base64');

            // Compute SHA-256 hash
            const hash = createHash('sha256').update(buffer).digest('hex');

            // Ensure directory exists
            mkdirSync(imageDir, { recursive: true });

            // Write file
            const fullPath = join(imageDir, filename);
            writeFileSync(fullPath, buffer);

            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({
              relativePath,
              hash,
              sizeBytes: buffer.length,
            }));
          } catch (err) {
            res.statusCode = 500;
            res.end(JSON.stringify({ error: String(err) }));
          }
        });
      });

      // List images: GET /api/images/list/:adventureSlug
      server.middlewares.use('/api/images/list', (req, res, next) => {
        if (req.method !== 'GET') return next();

        const adventureSlug = decodeURIComponent(req.url?.replace(/^\//, '') ?? '');
        if (!adventureSlug) {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: 'Missing adventure slug' }));
          return;
        }

        const config = getConfig();
        const root = resolve(__dirname, '..', config.adventureDataPath);
        const imagesDir = join(root, adventureSlug, 'images');

        if (!existsSync(imagesDir)) {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ images: [] }));
          return;
        }

        const images: Array<{ relativePath: string; filename: string; category: string; sizeBytes: number }> = [];

        function scanDir(dir: string, category: string): void {
          for (const entry of readdirSync(dir)) {
            const fullPath = join(dir, entry);
            const stat = statSync(fullPath);
            if (stat.isDirectory()) {
              scanDir(fullPath, entry);
            } else if (['.png', '.jpg', '.jpeg', '.webp'].includes(extname(entry).toLowerCase())) {
              images.push({
                relativePath: join(adventureSlug, 'images', category, entry),
                filename: entry,
                category,
                sizeBytes: stat.size,
              });
            }
          }
        }

        scanDir(imagesDir, '');

        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ images }));
      });
    },
  };
}
