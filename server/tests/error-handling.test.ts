import { describe, it, expect } from 'vitest';
import { errorHandler } from '../src/middleware/error-handler.js';
import { GeminiServiceError } from '../src/gemini-client.js';
import { Request, Response } from 'express';

describe('Safe Error Handler', () => {
  it('formats errors safely with success: false and code', () => {
    let capturedStatus = 0;
    let capturedJson: any = null;

    const mockReq = {} as Request;
    const mockRes = {
      status: (code: number) => {
        capturedStatus = code;
        return mockRes;
      },
      json: (data: any) => {
        capturedJson = data;
        return mockRes;
      },
    } as unknown as Response;

    const error = new GeminiServiceError(
      'Gemini API rate limit reached. Please wait a moment before trying again.',
      'RATE_LIMIT_EXCEEDED',
      429
    );

    errorHandler(error, mockReq, mockRes, () => {});

    expect(capturedStatus).toBe(429);
    expect(capturedJson).toEqual({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Gemini API rate limit reached. Please wait a moment before trying again.',
      },
    });
    expect(capturedJson.error.stack).toBeUndefined();
  });

  it('never leaks API keys in error messages', () => {
    let capturedJson: any = null;
    const mockRes = {
      status: () => mockRes,
      json: (data: any) => {
        capturedJson = data;
        return mockRes;
      },
    } as unknown as Response;

    const fakeKey = 'AIzaSyA_SecretTestKey1234567890';
    const error = new Error(`Connection failed with key=${fakeKey}`);

    errorHandler(error, {} as Request, mockRes, () => {});

    const serialized = JSON.stringify(capturedJson);
    expect(serialized).not.toContain(fakeKey);
    expect(capturedJson.error.message).toBe('An unexpected server error occurred.');
  });
});
