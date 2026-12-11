import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import nunjucks from 'nunjucks';
import { env } from './config/env.js';
import { generalRateLimiter } from './middleware/rateLimit.middleware.js';
import { notFoundHandler, errorHandler } from './middleware/error.middleware.js';
import { createWebRouter } from './routes/web.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp({ db = null, aiProvider = null } = {}) {
  const app = express();
  const isDev = env.NODE_ENV === 'development';

  if (env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
  }

  const viewsPath = path.join(__dirname, 'views');
  nunjucks.configure(viewsPath, {
    autoescape: true,
    express: app,
    noCache: isDev,
  });
  app.set('view engine', 'njk');

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(express.static(path.resolve(__dirname, '..', 'public')));
  app.use('/assets', express.static(path.resolve(__dirname, '..', 'assets')));

  if (env.NODE_ENV !== 'test') {
    app.use(generalRateLimiter);
  }

  app.use((req, res, next) => {
    res.locals.appName = env.APP_NAME;
    res.locals.currentPath = req.path;
    next();
  });

  app.use('/', createWebRouter({ db, aiProvider }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
