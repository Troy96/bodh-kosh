import 'dotenv/config';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { bearerAuth } from 'hono/bearer-auth';
import { ingestPhotoRoute } from './routes/ingest-photo.js';
import { ingestTextRoute } from './routes/ingest-text.js';
import { sourcesRoute } from './routes/sources.js';

const app = new Hono();

app.use('*', logger());
app.use('*', cors({ origin: '*' }));

// Health check (no auth)
app.get('/health', (c) => c.json({ status: 'ok', ts: new Date().toISOString() }));

// Auth middleware for all /api routes
const secret = process.env.API_SECRET;
if (!secret) {
  console.warn('[WARN] API_SECRET is not set — all requests will be accepted');
}

app.use('/api/*', (c, next) => {
  if (!secret) return next();
  return bearerAuth({ token: secret })(c, next);
});

app.route('/api/ingest/photo', ingestPhotoRoute);
app.route('/api/ingest/text', ingestTextRoute);
app.route('/api/sources', sourcesRoute);

const port = Number(process.env.PORT ?? 3000);
console.log(`[server] listening on http://localhost:${port}`);

serve({ fetch: app.fetch, port });
