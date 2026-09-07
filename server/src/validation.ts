import { OptimizeRequestBody, GeminiOptimizationPayload, OptimizationMode } from './types.js';
import { config } from './config.js';

export class ValidationError extends Error {
  public statusCode: number;
  public code: string;

  constructor(message: string, code: string = 'VALIDATION_ERROR', statusCode: number = 400) {
    super(message);
    this.name = 'ValidationError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

const VALID_MODES: Set<OptimizationMode> = new Set(['safe', 'balanced', 'aggressive']);

export function validateOptimizeRequest(body: unknown): OptimizeRequestBody {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Request body must be a valid JSON object.', 'INVALID_BODY', 400);
  }

  const { originalPrompt, mode } = body as Record<string, unknown>;

  if (typeof originalPrompt !== 'string' || originalPrompt.trim().length === 0) {
    throw new ValidationError('Prompt cannot be empty. Please provide a prompt to optimize.', 'EMPTY_PROMPT', 400);
  }

  if (originalPrompt.length > config.MAX_PROMPT_CHARS) {
    throw new ValidationError(
      `Prompt exceeds maximum allowed length of ${config.MAX_PROMPT_CHARS} characters.`,
      'PROMPT_TOO_LARGE',
      400
    );
  }

  if (typeof mode !== 'string' || !VALID_MODES.has(mode as OptimizationMode)) {
    throw new ValidationError(
      'Invalid optimization mode. Mode must be "safe", "balanced", or "aggressive".',
      'INVALID_MODE',
      400
    );
  }

  return {
    originalPrompt: originalPrompt.trim(),
    mode: mode as OptimizationMode,
  };
}

export function validateAndSanitizeGeminiPayload(raw: unknown): GeminiOptimizationPayload {
  if (!raw || typeof raw !== 'object') {
    throw new ValidationError('Gemini response was not a valid object.', 'MALFORMED_GEMINI_RESPONSE', 502);
  }

  const obj = raw as Record<string, unknown>;

  if (typeof obj.optimizedPrompt !== 'string' || obj.optimizedPrompt.trim().length === 0) {
    throw new ValidationError('Gemini response missing optimizedPrompt.', 'MALFORMED_GEMINI_RESPONSE', 502);
  }

  const changes = Array.isArray(obj.changes)
    ? obj.changes.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
    : [];

  const preservedRequirements = Array.isArray(obj.preservedRequirements)
    ? obj.preservedRequirements.filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
    : [];

  const warnings = Array.isArray(obj.warnings)
    ? obj.warnings.filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
    : [];

  let confidence = 85;
  if (typeof obj.confidence === 'number' && !isNaN(obj.confidence)) {
    confidence = Math.min(100, Math.max(0, Math.round(obj.confidence)));
  }

  // Sanitize optimized prompt
  const sanitizedPrompt = sanitizeOptimizedPrompt(obj.optimizedPrompt);

  return {
    optimizedPrompt: sanitizedPrompt,
    changes,
    preservedRequirements,
    warnings,
    confidence,
  };
}

export function sanitizeOptimizedPrompt(text: string): string {
  if (!text) return '';

  let cleaned = text;

  // Remove accidental markdown json wrapper if model returned code fences
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json\s*/i, '').replace(/```\s*$/i, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\w*\s*/i, '').replace(/```\s*$/i, '');
  }

  // Remove consecutive duplicate words (case-insensitive), e.g. "Ensure ensure" -> "Ensure"
  const duplicateWordRegex = /\b([a-zA-Z]+)\s+\1\b/gi;
  while (duplicateWordRegex.test(cleaned)) {
    cleaned = cleaned.replace(duplicateWordRegex, '$1');
  }

  // Clean up duplicate punctuation (e.g. "..", ",,")
  cleaned = cleaned.replace(/([.,!?;:])\s*\1+/g, '$1');

  // Clean up multiple spaces on same line
  cleaned = cleaned.replace(/[ \t]{2,}/g, ' ');

  // Clean up excessive blank lines
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n');

  return cleaned.trim();
}
