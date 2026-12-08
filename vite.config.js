import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Runs the Vercel-style handlers in /api during `npm run dev`,
// so local and production behave the same. On Vercel this plugin is unused.
function localApi() {
  return {
    name: 'saffri-local-api',
    configureServer(server) {
      server.middlewares.use('/api', async (req, res, next) => {
        const name = (req.url || '').split('?')[0].replace(/^\/+|\/+$/g, '');
        const file = resolve(process.cwd(), 'api', `${name}.js`);
        if (!name || name.startsWith('_') || !existsSync(file)) return next();
        try {
          const mod = await server.ssrLoadModule(file);
          await mod.default(req, res);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: err.message }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Expose .env values (CMC_API_KEY, INVOICE_SECRET, CMC_MOCK) to the local API only.
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''));
  return { plugins: [react(), localApi()] };
});
