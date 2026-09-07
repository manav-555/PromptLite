import { describe, it, expect } from 'vitest';
import { validateAndSanitizeGeminiPayload, ValidationError } from '../src/validation.js';

describe('Gemini Response Schema Validation', () => {
  it('accepts valid structured Gemini output', () => {
    const raw = {
      optimizedPrompt: 'Role: Senior Reviewer. Inspect code for memory leaks.',
      changes: ['Converted preamble into direct role directive'],
      preservedRequirements: ['Retained memory leak inspection constraint'],
      warnings: [],
      confidence: 95,
    };

    const validated = validateAndSanitizeGeminiPayload(raw);
    expect(validated.optimizedPrompt).toBe('Role: Senior Reviewer. Inspect code for memory leaks.');
    expect(validated.changes).toHaveLength(1);
    expect(validated.preservedRequirements).toHaveLength(1);
    expect(validated.warnings).toEqual([]);
    expect(validated.confidence).toBe(95);
  });

  it('rejects missing or empty optimizedPrompt', () => {
    expect(() =>
      validateAndSanitizeGeminiPayload({
        optimizedPrompt: '',
        changes: [],
        preservedRequirements: [],
        warnings: [],
        confidence: 90,
      })
    ).toThrowError(ValidationError);

    expect(() =>
      validateAndSanitizeGeminiPayload({
        changes: ['removed filler'],
      })
    ).toThrowError('Gemini response missing optimizedPrompt');
  });

  it('rejects non-object responses', () => {
    expect(() => validateAndSanitizeGeminiPayload(null)).toThrowError(ValidationError);
    expect(() => validateAndSanitizeGeminiPayload('not a json object')).toThrowError(ValidationError);
  });

  it('bounds confidence between 0 and 100', () => {
    const high = validateAndSanitizeGeminiPayload({
      optimizedPrompt: 'Test',
      confidence: 150,
    });
    expect(high.confidence).toBe(100);

    const low = validateAndSanitizeGeminiPayload({
      optimizedPrompt: 'Test',
      confidence: -20,
    });
    expect(low.confidence).toBe(0);
  });
});
