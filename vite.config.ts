import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // Make .env / .env.local variables available to dev API middleware
  const env = loadEnv(mode, process.cwd(), '');
  for (const [k, v] of Object.entries(env)) {
    if (process.env[k] === undefined) {
      process.env[k] = v;
    }
  }

  return {
    plugins: [
      react(),
      tailwindcss(),
      // Dev-only API bridge so `npm run dev` serves `/api/*` locally on port 3000
      // using the exact same serverless router as Vercel (`api/[...path].ts`).
      {
        name: 'krishikotha-dev-api',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            if (!req.url || !req.url.startsWith('/api')) {
              return next();
            }

            try {
              const httpMod = await server.ssrLoadModule('/server/http.ts');
              const routerMod = await server.ssrLoadModule('/server/router.ts');

              const parsedUrl = new URL(req.url, 'http://localhost:3000');
              const query: Record<string, string | string[] | undefined> = {};
              for (const [k, v] of parsedUrl.searchParams.entries()) {
                const existing = query[k];
                if (existing === undefined) query[k] = v;
                else if (Array.isArray(existing)) existing.push(v);
                else query[k] = [existing, v];
              }

              const method = (req.method || 'GET').toUpperCase();
              const body = ['POST', 'PUT', 'PATCH'].includes(method)
                ? await httpMod.readJsonBody(req)
                : undefined;

              await routerMod.routeApiRequest(
                {
                  method,
                  pathname: parsedUrl.pathname,
                  query,
                  headers: req.headers,
                  body,
                  ip: req.socket?.remoteAddress || '127.0.0.1',
                  requestId: httpMod.createRequestId(),
                },
                res
              );
            } catch (err) {
              console.error('[Dev API Middleware Error]', err);
              if (!res.writableEnded) {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
                res.end(
                  JSON.stringify({
                    ok: false,
                    error: { code: 'DEV_API_ERROR', message: 'Internal dev API error.' },
                  })
                );
              }
            }
          });
        },
      },
      // Copies src/assets into dist/ so root-relative URLs still resolve in production builds.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
