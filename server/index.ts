import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { getDb } from './db/index.js';
import { initializeDatabaseAndSeed } from './db/init.js';
import { restaurantSettings } from './db/schema.js';
import { getUploadsDir } from './middleware/upload.js';
import adminRouter from './routes/admin.js';
import publicRouter from './routes/public.js';

export async function createApp() {
  await initializeDatabaseAndSeed();

  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use(
    cors({
      origin: true,
      credentials: true,
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Static uploads & public images
  app.use('/uploads', express.static(getUploadsDir()));
  const publicImagesDir = path.resolve(process.cwd(), 'public', 'images');
  fs.mkdirSync(publicImagesDir, { recursive: true });
  app.use('/images', express.static(publicImagesDir));

  // SEO: dynamic robots.txt and sitemap.xml
  app.get('/robots.txt', async (_req, res) => {
    const db = getDb();
    const [settings] = await db.select().from(restaurantSettings).limit(1);
    const siteUrl = (settings?.publicSiteUrl || 'https://naidugarirestaurant.in').replace(/\/+$/, '');
    res.type('text/plain');
    res.send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${siteUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', async (_req, res) => {
    const db = getDb();
    const [settings] = await db.select().from(restaurantSettings).limit(1);
    const siteUrl = (settings?.publicSiteUrl || 'https://naidugarirestaurant.in').replace(/\/+$/, '');
    const routes = ['', '/menu', '/gallery', '/order', '/loyalty', '/feedback'];
    const urls = routes
      .map(
        (r) => `  <url>\n    <loc>${siteUrl}${r}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${r === '' ? '1.0' : '0.8'}</priority>\n  </url>`,
      )
      .join('\n');
    res.type('application/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
  });

  // API routes
  app.use('/api', publicRouter);
  app.use('/api/admin', adminRouter);

  // Serve built client in production
  const clientDistDir = path.resolve(process.cwd(), 'dist', 'client');
  if (fs.existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        next();
        return;
      }
      res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  // Global error handler
  app.use(
    (
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error('Unhandled server error:', err);
      res.status(500).json({ error: err.message || 'Internal server error' });
    },
  );

  return app;
}

const isMainModule =
  process.argv[1] &&
  (process.argv[1].endsWith('index.ts') || process.argv[1].endsWith('index.js'));

if (isMainModule) {
  const port = Number(process.env.PORT || 5000);
  createApp()
    .then((app) => {
      app.listen(port, () => {
        console.log(`Naidu Gari Family Restaurant server listening on http://localhost:${port}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}
