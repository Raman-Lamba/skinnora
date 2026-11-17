import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createApp } from './server/app';

const prod = process.argv.includes('--prod');
if (prod) process.env.NODE_ENV = 'production';
process.env.NODE_ENV ??= 'development';

const app = createApp();
if (process.env.NODE_ENV !== 'production') {
  const { createServer } = await import('vite');
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);
} else {
  const dist = path.resolve('dist');
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const port = Number(process.env.PORT) || 3000;
app.listen(port, '0.0.0.0', () => console.log(`Skinora on http://localhost:${port}`));
