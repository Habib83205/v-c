import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { loadConfig, type AppConfig } from './config.js';
import { GameService } from './services/gameService.js';
import { createGameRouter } from './routes/gameRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp(config: AppConfig = loadConfig(), gameService?: GameService) {
  const app = express();
  app.set('trust proxy', 1);
  const service = gameService ?? new GameService(config);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          mediaSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    })
  );

  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      if (!origin) {
        return callback(null, { origin: true, methods: ['GET', 'POST'] });
      }
      let isSameHost = false;
      try {
        const reqHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString();
        if (reqHost && new URL(origin).host === reqHost) {
          isSameHost = true;
        }
      } catch {
        isSameHost = false;
      }
      const allowed =
        isSameHost ||
        config.corsOrigins.includes(origin) ||
        config.corsOrigins.includes('*');
      return callback(null, { origin: allowed, methods: ['GET', 'POST'] });
    })
  );

  app.use(express.json({ limit: '64kb' }));

  app.use('/api', createGameRouter(config, service));

  // Serve built frontend in local/desktop production when client/dist exists
  // (On Vercel, client/dist is served directly from Edge CDN, keeping the API function tiny.)
  const candidateClientDistPaths = process.env.VERCEL
    ? []
    : [
        ...(process.env.VNC_CLIENT_DIST ? [path.resolve(process.env.VNC_CLIENT_DIST)] : []),
        path.resolve(__dirname, '..', '..', 'client', 'dist'),
        path.resolve(__dirname, '..', '..', '..', '..', 'client', 'dist'),
        path.resolve(process.cwd(), 'client', 'dist'),
        path.resolve(process.cwd(), '..', 'client', 'dist'),
      ];

  const clientDistPath = candidateClientDistPaths.find((p) =>
    fs.existsSync(path.join(p, 'index.html'))
  );

  if (clientDistPath) {
    app.use(
      express.static(clientDistPath, {
        maxAge: '1h',
        etag: true,
        index: false,
      })
    );
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/assets/')) return next();
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  return app;
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const config = loadConfig();
  const app = createApp(config);

  app.listen(config.port, () => {
    console.log(`\n  V&C.exe Backend listening on http://localhost:${config.port}`);
    const fallbackNote =
      config.aiFallbackModels.length > 0
        ? `, fallbacks=[${config.aiFallbackModels.join(', ')}]`
        : '';
    console.log(
      `  AI Mode: ${
        config.aiConfigured
          ? `LIVE (${config.aiProvider} / ${config.aiModel}${fallbackNote}, freeOnly=${config.aiFreeOnly})`
          : `OFFLINE FALLBACK (${config.aiBlockedReason ?? 'API key not set in .env'})`
      }\n`
    );
  });
}
