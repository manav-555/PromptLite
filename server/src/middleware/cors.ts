import { Request, Response, NextFunction } from 'express';

/**
 * CORS Middleware for PromptLite.
 * Specifically allows Chrome extension origins (chrome-extension://<id>)
 * and local development origins (localhost, 127.0.0.1) without using
 * an insecure wildcard '*' for production assumptions.
 */
export function corsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;

  if (origin) {
    const isExtensionOrigin = origin.startsWith('chrome-extension://');
    const isLocalhostOrigin = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

    if (isExtensionOrigin || isLocalhostOrigin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Max-Age', '86400');
    }
  }

  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  next();
}
