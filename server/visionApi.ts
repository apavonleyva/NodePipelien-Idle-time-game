/**
 * Vite dev-server middleware for vision model proxy.
 * POST /api/vision/describe — sends image to vision provider, returns caption + tags.
 */

import type { Plugin } from 'vite';
import { readFileSync, existsSync } from 'fs';
import { resolve, join } from 'path';

interface VisionApiConfig {
  adventureDataPath: string;
  ollamaUrl: string;
}

function getConfig(): VisionApiConfig {
  try {
    const raw = readFileSync(resolve(__dirname, '../config/paths.json'), 'utf-8');
    const parsed = JSON.parse(raw) as Record<string, string>;
    return {
      adventureDataPath: parsed.adventureDataPath ?? '../Claude- Idle Game/adventureData',
      ollamaUrl: parsed.ollamaUrl ?? 'http://127.0.0.1:11434',
    };
  } catch {
    return {
      adventureDataPath: '../Claude- Idle Game/adventureData',
      ollamaUrl: 'http://127.0.0.1:11434',
    };
  }
}

export function visionApi(): Plugin {
  return {
    name: 'vision-api',
    configureServer(server) {
      server.middlewares.use('/api/vision/describe', (req, res, next) => {
        if (req.method !== 'POST') return next();

        let body = '';
        req.on('data', (chunk: Buffer) => { body += chunk.toString(); });
        req.on('end', () => {
          void (async () => {
            try {
              const { imageId, relativePath, base64Data, prompt } = JSON.parse(body) as {
                imageId: string;
                relativePath?: string;
                mimeType?: string;
                base64Data?: string;
                prompt?: string;
              };

              let imageBase64 = base64Data ?? '';

              // If no base64 provided, read from disk
              if (!imageBase64 && relativePath) {
                const config = getConfig();
                const root = resolve(__dirname, '..', config.adventureDataPath);
                const fullPath = join(root, relativePath);

                if (!existsSync(fullPath)) {
                  res.statusCode = 404;
                  res.end(JSON.stringify({ error: `Image not found: ${relativePath}` }));
                  return;
                }

                const buffer = readFileSync(fullPath);
                imageBase64 = buffer.toString('base64');
              }

              if (!imageBase64) {
                res.statusCode = 400;
                res.end(JSON.stringify({ error: 'No image data provided (base64Data or relativePath required)' }));
                return;
              }

              // Try Ollama vision endpoint
              const config = getConfig();
              const describePrompt = prompt ?? 'Describe this image in detail for use in an idle RPG game. Return a JSON object with: caption (2-3 sentences) and tags (array of 5-10 descriptive strings).';

              try {
                const ollamaResponse = await fetch(`${config.ollamaUrl}/api/generate`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    model: 'llava',
                    prompt: describePrompt,
                    images: [imageBase64],
                    stream: false,
                    format: 'json',
                  }),
                });

                if (ollamaResponse.ok) {
                  const ollamaResult = await ollamaResponse.json() as { response: string };
                  const parsed = JSON.parse(ollamaResult.response) as { caption: string; tags: string[] };
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({
                    caption: parsed.caption ?? 'No caption generated',
                    tags: parsed.tags ?? [],
                    model: 'llava',
                    imageId,
                  }));
                  return;
                }
              } catch {
                // Ollama not available, fall through to mock
              }

              // Fallback: mock response when no vision model is available
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({
                caption: 'A detailed fantasy illustration with rich colors and intricate details. The image suggests a world full of adventure and mystery.',
                tags: ['fantasy', 'illustration', 'detailed', 'colorful', 'adventure'],
                model: 'mock-fallback',
                imageId,
              }));
            } catch (err) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: String(err) }));
            }
          })();
        });
      });
    },
  };
}
