import { describe, it, expect, vi } from 'vitest';
import {
  isTransientError,
  mapToServiceError,
  calculateBackoffDelay,
  RetryConfig,
} from '../src/gemini-client.js';

/**
 * Generic retry runner testing the exact resilience algorithm used in gemini-client.ts
 */
async function executeWithRetryTest<T>(
  action: (attempt: number) => Promise<T>,
  retryConfig: RetryConfig
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= retryConfig.maxAttempts; attempt++) {
    try {
      return await action(attempt);
    } catch (err: unknown) {
      lastError = err;

      if (!isTransientError(err)) {
        throw mapToServiceError(err);
      }

      if (attempt < retryConfig.maxAttempts) {
        const delay = calculateBackoffDelay(attempt, retryConfig);
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
    }
  }

  throw mapToServiceError(lastError);
}

describe('Retry Flow Simulation (503 / 429 / 400)', () => {
  const fastConfig: RetryConfig = {
    maxAttempts: 3,
    baseDelayMs: 10,
    backoffFactor: 2,
    jitterMaxMs: 5,
  };

  it('retries 503 transient errors and succeeds when a subsequent attempt passes', async () => {
    let callCount = 0;

    const mockApi = async (attempt: number) => {
      callCount++;
      if (attempt < 3) {
        const err = new Error('503 Service Unavailable: This model is currently experiencing high demand.');
        (err as any).status = 503;
        throw err;
      }
      return {
        optimizedPrompt: 'Role: Reviewer. Check code.',
        changes: ['Streamlined prompt'],
        preservedRequirements: ['Retained constraints'],
        warnings: [],
        confidence: 95,
      };
    };

    const result = await executeWithRetryTest(mockApi, fastConfig);
    expect(callCount).toBe(3);
    expect(result.optimizedPrompt).toBe('Role: Reviewer. Check code.');
  });

  it('exhausts all 3 attempts on persistent 503 and throws SERVICE_OVERLOADED (503)', async () => {
    let callCount = 0;

    const persistentOverloadApi = async () => {
      callCount++;
      const err = new Error('503 Service Unavailable: High demand');
      (err as any).status = 503;
      throw err;
    };

    await expect(executeWithRetryTest(persistentOverloadApi, fastConfig)).rejects.toThrowError(
      'Gemini service is temporarily unavailable or overloaded. Please try again shortly.'
    );

    expect(callCount).toBe(3);
  });

  it('retries 429 rate limit errors up to maxAttempts', async () => {
    let callCount = 0;

    const rateLimitApi = async (attempt: number) => {
      callCount++;
      if (attempt === 1) {
        const err = new Error('429 Rate limit exceeded');
        (err as any).status = 429;
        throw err;
      }
      return { success: true };
    };

    const result = await executeWithRetryTest(rateLimitApi, fastConfig);
    expect(callCount).toBe(2);
    expect(result.success).toBe(true);
  });

  it('does NOT retry permanent 400 Bad Request errors', async () => {
    let callCount = 0;

    const badRequestApi = async () => {
      callCount++;
      const err = new Error('400 Bad Request: Prompt invalid');
      (err as any).status = 400;
      throw err;
    };

    await expect(executeWithRetryTest(badRequestApi, fastConfig)).rejects.toThrow();
    // Must stop after attempt 1
    expect(callCount).toBe(1);
  });

  it('does NOT retry permanent 401 Unauthorized / Invalid Key errors', async () => {
    let callCount = 0;

    const unauthorizedApi = async () => {
      callCount++;
      const err = new Error('401 API key not valid');
      (err as any).status = 401;
      throw err;
    };

    await expect(executeWithRetryTest(unauthorizedApi, fastConfig)).rejects.toThrowError(
      'Invalid or unauthorized Gemini API key'
    );
    // Must stop after attempt 1
    expect(callCount).toBe(1);
  });
});
