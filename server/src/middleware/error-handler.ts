import { Request, Response, NextFunction } from 'express';
import { ValidationError } from '../validation.js';
import { GeminiServiceError } from '../gemini-client.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  let statusCode = 500;
  let code = 'INTERNAL_SERVER_ERROR';
  let message = 'An unexpected server error occurred.';

  if (err instanceof ValidationError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
  } else if (err instanceof GeminiServiceError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
  } else if (err instanceof SyntaxError && 'body' in err) {
    // Malformed JSON body in request
    statusCode = 400;
    code = 'MALFORMED_JSON';
    message = 'Request body contains invalid JSON.';
  } else {
    // Log sanitized error message internally (without secrets)
    const errText = err instanceof Error ? err.message : String(err);
    console.error('[PromptLite Server] Unhandled error:', errText.replace(/key=[^&\s]+/gi, 'key=[REDACTED]'));
  }

  // Never return stack traces, sensitive environment data, or internal file paths
  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
    },
  });
}
