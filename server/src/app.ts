import express, { Express } from 'express';
import { corsMiddleware } from './middleware/cors.js';
import { errorHandler } from './middleware/error-handler.js';
import { healthRouter } from './routes/health.js';
import { optimizeRouter } from './routes/optimize.js';

export function createApp(): Express {
  const app = express();

  // Basic security and parsing middlewares
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));
  app.use(corsMiddleware);

  // Mount routes
  app.use(healthRouter);
  app.use(optimizeRouter);

  // Fallback 404 handler
  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'The requested endpoint does not exist.',
      },
    });
  });

  // Safe global error handler
  app.use(errorHandler);

  return app;
}
