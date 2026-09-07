import { GoogleGenAI, Type } from '@google/genai';
import { config, isApiKeyConfigured } from './config.js';
import { GeminiOptimizationPayload, OptimizationMode } from './types.js';
import { validateAndSanitizeGeminiPayload, ValidationError } from './validation.js';

export class GeminiServiceError extends Error {
  public statusCode: number;
  public code: string;

  constructor(message: string, code: string = 'GEMINI_ERROR', statusCode: number = 502) {
    super(message);
    this.name = 'GeminiServiceError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface RetryConfig {
  maxAttempts: number;
  baseDelayMs: number;
  backoffFactor: number;
  jitterMaxMs: number;
}

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxAttempts: 3,
  baseDelayMs: 800,
  backoffFactor: 2,
  jitterMaxMs: 400,
};

/**
 * Calculates exponential backoff delay with random jitter to prevent client synchronization.
 */
export function calculateBackoffDelay(attempt: number, retryConfig: RetryConfig = DEFAULT_RETRY_CONFIG): number {
  const exponential = retryConfig.baseDelayMs * Math.pow(retryConfig.backoffFactor, attempt - 1);
  const jitter = Math.random() * retryConfig.jitterMaxMs;
  return Math.round(exponential + jitter);
}

/**
 * Determines whether a given failure is transient (503, 429, 5xx, network drops)
 * or permanent (400, 401, 403, 404, validation errors).
 */
export function isTransientError(err: unknown): boolean {
  if (!err) return false;

  const status = (err as Record<string, unknown>)?.status || (err as Record<string, unknown>)?.statusCode;
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();

  // Permanent errors must NEVER be retried
  if (
    status === 400 ||
    status === 401 ||
    status === 403 ||
    status === 404 ||
    msg.includes('invalid api key') ||
    msg.includes('api_key_not_configured') ||
    msg.includes('api key not valid') ||
    msg.includes('400') ||
    msg.includes('401') ||
    msg.includes('403') ||
    msg.includes('404')
  ) {
    return false;
  }

  // Transient errors that SHOULD be retried
  if (
    status === 503 ||
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 504 ||
    status === 'UNAVAILABLE' ||
    msg.includes('503') ||
    msg.includes('overloaded') ||
    msg.includes('high demand') ||
    msg.includes('unavailable') ||
    msg.includes('rate limit') ||
    msg.includes('429') ||
    msg.includes('quota') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout')
  ) {
    return true;
  }

  return false;
}

/**
 * Maps raw provider or runtime errors to safe, user-friendly GeminiServiceErrors.
 * Strictly redacts any potential API keys or sensitive query parameters.
 */
export function mapToServiceError(err: unknown): GeminiServiceError {
  if (err instanceof GeminiServiceError) {
    return err;
  }
  if (err instanceof ValidationError) {
    return new GeminiServiceError(err.message, err.code, err.statusCode);
  }

  const errMsg = (err instanceof Error ? err.message : String(err)).replace(/key=[^&\s]+/gi, 'key=[REDACTED]');
  const status = (err as Record<string, unknown>)?.status || (err as Record<string, unknown>)?.statusCode;

  if (
    status === 429 ||
    errMsg.includes('429') ||
    errMsg.toLowerCase().includes('quota') ||
    errMsg.toLowerCase().includes('rate limit')
  ) {
    return new GeminiServiceError(
      'Gemini API rate limit reached. Please wait a moment before trying again.',
      'RATE_LIMIT_EXCEEDED',
      429
    );
  }

  if (
    status === 401 ||
    status === 403 ||
    errMsg.includes('403') ||
    errMsg.includes('401') ||
    errMsg.toLowerCase().includes('api key')
  ) {
    return new GeminiServiceError(
      'Invalid or unauthorized Gemini API key. Please check your GEMINI_API_KEY in server/.env.',
      'INVALID_API_KEY',
      401
    );
  }

  if (
    status === 503 ||
    errMsg.includes('503') ||
    errMsg.toLowerCase().includes('overloaded') ||
    errMsg.toLowerCase().includes('unavailable') ||
    errMsg.toLowerCase().includes('high demand')
  ) {
    return new GeminiServiceError(
      'Gemini service is temporarily unavailable or overloaded. Please try again shortly.',
      'SERVICE_OVERLOADED',
      503
    );
  }

  console.error('[PromptLite Server] Gemini API call error:', errMsg);
  return new GeminiServiceError(
    'Gemini optimization service encountered an error. Please try again.',
    'GEMINI_SERVICE_ERROR',
    502
  );
}

function buildSystemInstruction(mode: OptimizationMode): string {
  const baseInstruction = `You are PromptLite's core prompt optimization engine.
Your mission: Minimize unnecessary tokens while maximizing behavioral equivalence.
Core promise: Write better prompts. Use fewer tokens. Preserve behavior.

Fundamental guidelines:
1. Preserve the user's original intent, functional requirements, technical constraints, output formats, variable placeholders (e.g. {{variable}} or <variable>), and safety guardrails.
2. Never optimize purely for maximum token reduction if it risks breaking downstream behavior.
3. Remove conversational fluff, verbose pleasantries ("please note that", "kindly ensure", "as an AI model"), and repetitive instructions.
4. Output structured JSON matching the requested schema.`;

  if (mode === 'safe') {
    return `${baseInstruction}

MODE: SAFE (Conservative)
- Priority: 100% Behavioral Preservation.
- Make conservative changes.
- Strip conversational filler and wordy transitions only.
- Preserve all examples, schemas, constraints, and instructions completely.
- Confidence should reflect high certainty (~95-100).`;
  }

  if (mode === 'balanced') {
    return `${baseInstruction}

MODE: BALANCED (Default / Recommended)
- Priority: Meaningful Token Reduction with Strict Equivalence.
- Remove redundant phrasing, merge duplicate instructions, and convert verbose narrative into direct, crisp imperatives.
- Retain all constraints, output specifications, variables, and critical examples.
- Confidence should reflect high certainty (~90-96).`;
  }

  // Aggressive
  return `${baseInstruction}

MODE: AGGRESSIVE (Maximum Compression)
- Priority: Maximum Token Reduction.
- Condense background context and illustrative framing into terse technical specifications.
- If compression introduces any potential risk of behavioral drift or nuances that the model might interpret differently, you MUST explicitly document each risk in the "warnings" array.
- Confidence should honestly reflect potential drift risk (~75-88).`;
}

export async function optimizePromptWithGemini(
  originalPrompt: string,
  mode: OptimizationMode,
  retryConfig: RetryConfig = DEFAULT_RETRY_CONFIG
): Promise<GeminiOptimizationPayload> {
  if (!isApiKeyConfigured()) {
    throw new GeminiServiceError(
      'Gemini API key is not configured on the server. Please add your GEMINI_API_KEY to server/.env.',
      'API_KEY_NOT_CONFIGURED',
      503
    );
  }

  const ai = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY! });
  const systemInstruction = buildSystemInstruction(mode);
  const promptContent = `Optimize the following prompt using ${mode.toUpperCase()} mode:\n\n---\n${originalPrompt}\n---`;

  let lastError: unknown;

  for (let attempt = 1; attempt <= retryConfig.maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: config.GEMINI_MODEL,
        contents: promptContent,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              optimizedPrompt: {
                type: Type.STRING,
                description: 'The optimized, refactored prompt text.',
              },
              changes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'List of specific structural or wording improvements made.',
              },
              preservedRequirements: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'List of functional constraints, variables, and requirements strictly preserved.',
              },
              warnings: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Potential behavior changes or edge cases to test, especially in aggressive mode.',
              },
              confidence: {
                type: Type.NUMBER,
                description: 'Model self-reported confidence score from 0 to 100.',
              },
            },
            required: ['optimizedPrompt', 'changes', 'preservedRequirements', 'warnings', 'confidence'],
          },
        },
      });

      const rawText = typeof response.text === 'function' ? (response.text as () => string)() : response.text;
      if (!rawText || rawText.trim().length === 0) {
        throw new GeminiServiceError('Gemini API returned an empty response.', 'EMPTY_GEMINI_RESPONSE', 502);
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        throw new GeminiServiceError(
          'Failed to parse structured JSON from Gemini response.',
          'INVALID_JSON_RESPONSE',
          502
        );
      }

      return validateAndSanitizeGeminiPayload(parsed);
    } catch (err: unknown) {
      lastError = err;

      // If permanent error, do not retry - throw mapped error immediately
      if (!isTransientError(err)) {
        throw mapToServiceError(err);
      }

      // If transient error and attempts remain, wait with jitter before retrying
      if (attempt < retryConfig.maxAttempts) {
        const delay = calculateBackoffDelay(attempt, retryConfig);
        console.warn(
          `[PromptLite Server] Transient Gemini error on attempt ${attempt}/${retryConfig.maxAttempts}. Retrying in ${delay}ms...`
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
    }
  }

  // All retries exhausted
  throw mapToServiceError(lastError);
}
