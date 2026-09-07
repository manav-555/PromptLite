import { describe, it, expect } from 'vitest';
import { sanitizeOptimizedPrompt } from '../src/validation.js';

describe('Prompt Sanitization and Post-Processing', () => {
  it('eliminates consecutive duplicate words (e.g. "Ensure ensure")', () => {
    const input = 'Ensure ensure that you do not break compatibility.';
    const output = sanitizeOptimizedPrompt(input);
    expect(output).toBe('Ensure that you do not break compatibility.');
    expect(output).not.toContain('Ensure ensure');
  });

  it('eliminates multiple different consecutive duplicate words', () => {
    const input = 'Please Please check the the output format format.';
    const output = sanitizeOptimizedPrompt(input);
    expect(output).toBe('Please check the output format.');
  });

  it('strips accidental markdown json code fences', () => {
    const input = '```json\nRole: Reviewer. Output JSON.\n```';
    const output = sanitizeOptimizedPrompt(input);
    expect(output).toBe('Role: Reviewer. Output JSON.');
    expect(output).not.toContain('```');
  });

  it('cleans duplicate punctuation and multiple spaces', () => {
    const input = 'Review this carefully..  Ensure all tests pass,, ok?';
    const output = sanitizeOptimizedPrompt(input);
    expect(output).toBe('Review this carefully. Ensure all tests pass, ok?');
  });
});
