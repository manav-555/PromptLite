import { describe, it, expect, vi } from 'vitest';
import {
  isTransientError,
  calculateBackoffDelay,
  mapToServiceError,
  DEFAULT_RETRY_CONFIG,
  RetryConfig,
} from '../src/gemini-client.js';

describe('Gemini Client Resilience & Retry Logic', () => {
  describe('isTransientError classification', () => {
    it('identifies HTTP 503 as transient', () => {
      expect(isTransientError({ status: 503 })).toBe(true);
      expect(isTransientError({ statusCode: 503 })).toBe(true);
      expect(isTransientError(new Error('503 Service Unavailable'))).toBe(true);
      expect(isTransientError(new Error('This model is currently experiencing high demand.'))).toBe(true);
      expect(isTransientError(new Error('The service is temporarily overloaded.'))).toBe(true);
    });

    it('identifies HTTP 429 rate limit as transient', () => {
      expect(isTransientError({ status: 429 })).toBe(true);
      expect(isTransientError(new Error('429 Too Many Requests: Rate limit exceeded'))).toBe(true);
      expect(isTransientError(new Error('Quota exceeded for quota metric'))).toBe(true);
    });

    it('identifies transient 5xx server errors and network drops', () => {
      expect(isTransientError({ status: 500 })).toBe(true);
      expect(isTransientError({ status: 502 })).toBe(true);
      expect(isTransientError({ status: 504 })).toBe(true);
      expect(isTransientError(new Error('ECONNRESET'))).toBe(true);
      expect(isTransientError(new Error('ETIMEDOUT'))).toBe(true);
    });

    it('never treats permanent 400 Bad Request as transient', () => {
      expect(isTransientError({ status: 400 })).toBe(false);
      expect(isTransientError(new Error('400 Bad Request: Invalid prompt'))).toBe(false);
    });

    it('never treats permanent 401 Unauthorized / Invalid API Key as transient', () => {
      expect(isTransientError({ status: 401 })).toBe(false);
      expect(isTransientError(new Error('401 Unauthorized: Invalid API key'))).toBe(false);
      expect(isTransientError(new Error('API key not valid'))).toBe(false);
    });

    it('never treats permanent 403 Forbidden as transient', () => {
      expect(isTransientError({ status: 403 })).toBe(false);
      expect(isTransientError(new Error('403 Forbidden: Permission denied'))).toBe(false);
    });

    it('never treats permanent 404 Not Found as transient', () => {
      expect(isTransientError({ status: 404 })).toBe(false);
      expect(isTransientError(new Error('404 Not Found: Model does not exist'))).toBe(false);
    });
  });

  describe('calculateBackoffDelay with jitter', () => {
    it('calculates bounded delays with jitter for attempts', () => {
      const config: RetryConfig = {
        maxAttempts: 3,
        baseDelayMs: 500,
        backoffFactor: 2,
        jitterMaxMs: 200,
      };

      // Attempt 1: 500ms + (0-200ms jitter) -> [500, 700]
      for (let i = 0; i < 20; i++) {
        const delay = calculateBackoffDelay(1, config);
        expect(delay).toBeGreaterThanOrEqual(500);
        expect(delay).toBeLessThanOrEqual(700);
      }

      // Attempt 2: 1000ms + (0-200ms jitter) -> [1000, 1200]
      for (let i = 0; i < 20; i++) {
        const delay = calculateBackoffDelay(2, config);
        expect(delay).toBeGreaterThanOrEqual(1000);
        expect(delay).toBeLessThanOrEqual(1200);
      }
    });

    it('uses default retry configuration parameters within reasonable bounds', () => {
      expect(DEFAULT_RETRY_CONFIG.maxAttempts).toBe(3);
      expect(DEFAULT_RETRY_CONFIG.baseDelayMs).toBe(800);
      expect(DEFAULT_RETRY_CONFIG.backoffFactor).toBe(2);
      expect(DEFAULT_RETRY_CONFIG.jitterMaxMs).toBe(400);

      const delay1 = calculateBackoffDelay(1);
      expect(delay1).toBeGreaterThanOrEqual(800);
      expect(delay1).toBeLessThanOrEqual(1200);
    });
  });

  describe('mapToServiceError safe conversion', () => {
    it('maps 503 to SERVICE_OVERLOADED without leaking secrets', () => {
      const err = new Error('503 Service Unavailable: key=AIzaSecretKey123456');
      const mapped = mapToServiceError(err);
      expect(mapped.statusCode).toBe(503);
      expect(mapped.code).toBe('SERVICE_OVERLOADED');
      expect(mapped.message).toBe('Gemini service is temporarily unavailable or overloaded. Please try again shortly.');
    });

    it('maps 429 to RATE_LIMIT_EXCEEDED', () => {
      const err = new Error('429 Resource has been exhausted (e.g. check quota)');
      const mapped = mapToServiceError(err);
      expect(mapped.statusCode).toBe(429);
      expect(mapped.code).toBe('RATE_LIMIT_EXCEEDED');
      expect(mapped.message).toBe('Gemini API rate limit reached. Please wait a moment before trying again.');
    });

    it('maps 401/403 to INVALID_API_KEY', () => {
      const err = new Error('401 API key not valid');
      const mapped = mapToServiceError(err);
      expect(mapped.statusCode).toBe(401);
      expect(mapped.code).toBe('INVALID_API_KEY');
      expect(mapped.message).toContain('Invalid or unauthorized Gemini API key');
    });

    it('strictly redacts keys in log outputs', () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const secretKey = 'AIzaSyASecretKey999';
      mapToServiceError(new Error(`Unexpected internal error at endpoint?key=${secretKey}`));

      expect(consoleErrorSpy).toHaveBeenCalled();
      const loggedMessage = consoleErrorSpy.mock.calls[0][1];
      expect(loggedMessage).not.toContain(secretKey);
      expect(loggedMessage).toContain('[REDACTED]');

      consoleErrorSpy.mockRestore();
    });
  });
});
