import { describe, it, expect } from 'vitest';
import { validateOptimizeRequest, ValidationError } from '../src/validation.js';

describe('Backend Request Validation', () => {
  it('accepts valid requests with originalPrompt and valid mode', () => {
    const valid = validateOptimizeRequest({
      originalPrompt: 'Review this Python function for memory leaks.',
      mode: 'balanced',
    });

    expect(valid.originalPrompt).toBe('Review this Python function for memory leaks.');
    expect(valid.mode).toBe('balanced');
  });

  it('rejects empty prompts with 400 EMPTY_PROMPT', () => {
    expect(() => validateOptimizeRequest({ originalPrompt: '', mode: 'safe' }))
      .toThrowError(ValidationError);

    try {
      validateOptimizeRequest({ originalPrompt: '   \n  ', mode: 'safe' });
    } catch (err) {
      expect(err).toBeInstanceOf(ValidationError);
      expect((err as ValidationError).code).toBe('EMPTY_PROMPT');
      expect((err as ValidationError).statusCode).toBe(400);
    }
  });

  it('rejects missing originalPrompt field', () => {
    expect(() => validateOptimizeRequest({ mode: 'safe' }))
      .toThrowError('Prompt cannot be empty');
  });

  it('rejects invalid mode with 400 INVALID_MODE', () => {
    try {
      validateOptimizeRequest({
        originalPrompt: 'Optimize this prompt',
        mode: 'super-ultra-mode',
      });
    } catch (err) {
      expect(err).toBeInstanceOf(ValidationError);
      expect((err as ValidationError).code).toBe('INVALID_MODE');
      expect((err as ValidationError).statusCode).toBe(400);
    }
  });

  it('rejects oversized prompts exceeding 50,000 characters', () => {
    const hugePrompt = 'A'.repeat(50_001);
    try {
      validateOptimizeRequest({
        originalPrompt: hugePrompt,
        mode: 'aggressive',
      });
    } catch (err) {
      expect(err).toBeInstanceOf(ValidationError);
      expect((err as ValidationError).code).toBe('PROMPT_TOO_LARGE');
      expect((err as ValidationError).statusCode).toBe(400);
    }
  });
});
