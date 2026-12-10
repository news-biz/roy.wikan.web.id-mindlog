import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: process.env.VITE_BASE_PATH || '/',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Dev-only middleware: automatically persists Box 7 config.js updates directly to public/config.js
      {
        name: 'dev-write-config-js',
        apply: 'serve',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const reqPath = (req.url || '').split('?')[0];
            if (reqPath.endsWith('/config.js') && req.method === 'GET') {
              res.setHeader('Cache-Control', 'no-store');
            }
            if (!reqPath.endsWith('/__dev/write-config-js')) {
              next();
              return;
            }
            if (req.method !== 'POST') {
              res.statusCode = 405;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({error: 'Method not allowed'}));
              return;
            }

            const MAX_BYTES = 256 * 1024;
            let totalBytes = 0;
            const chunks: Buffer[] = [];
            let aborted = false;

            req.on('data', (chunk: Buffer) => {
              if (aborted) return;
              totalBytes += chunk.length;
              if (totalBytes > MAX_BYTES) {
                aborted = true;
                res.statusCode = 413;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({error: 'Payload terlalu besar'}));
                req.destroy();
                return;
              }
              chunks.push(chunk);
            });

            req.on('end', () => {
              if (aborted) return;
              try {
                const rawBody = Buffer.concat(chunks).toString('utf-8');
                const body = JSON.parse(rawBody) as {content?: unknown};
                if (typeof body?.content !== 'string') {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({error: 'Field content tidak valid'}));
                  return;
                }

                const match = body.content.match(
                  /^\/\*\*[\s\S]*?\*\/\s*window\.DEVLOG_CONFIG\s*=\s*(\{[\s\S]*\})\s*;?\s*$/
                );
                if (!match?.[1]) {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({error: 'Format window.DEVLOG_CONFIG tidak valid'}));
                  return;
                }

                const parsedConfig = JSON.parse(match[1]) as Record<string, unknown>;
                if (!parsedConfig || typeof parsedConfig !== 'object' || Array.isArray(parsedConfig)) {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({error: 'Objek konfigurasi tidak valid'}));
                  return;
                }

                const safeOutput = `/**\n * Mind Log — File Konfigurasi Pusat (public/config.js)\n */\nwindow.DEVLOG_CONFIG = ${JSON.stringify(parsedConfig, null, 2)};\n`;
                const targetFile = path.resolve(__dirname, 'public/config.js');
                if (fs.existsSync(targetFile) && fs.readFileSync(targetFile, 'utf-8') === safeOutput) {
                  res.statusCode = 200;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ok: true, path: 'public/config.js', unchanged: true}));
                  return;
                }
                const tempFile = path.resolve(__dirname, 'public/.config.js.tmp');
                fs.writeFileSync(tempFile, safeOutput, 'utf-8');
                fs.renameSync(tempFile, targetFile);

                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ok: true, path: 'public/config.js'}));
              } catch {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({error: 'Gagal memproses payload config.js'}));
              }
            });
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
