import { ModelPricingDefinition } from '../../types/pricing';

export const DEFAULT_MODEL_ID = 'gemini-3.8-flash';

/**
 * Authoritative Model Pricing Catalog.
 * Strictly separates pricing data, metadata, and provider sources from calculation logic.
 * Pricing is expressed in USD per 1,000,000 tokens.
 */
export const PRICING_CATALOG: ModelPricingDefinition[] = [
  {
    id: 'gemini-3.8-flash',
    provider: 'Google',
    displayName: 'Gemini 3.8 Flash',
    inputPricePerMillionTokens: 0.75, // Promo rate through Dec 31, 2026
    outputPricePerMillionTokens: 3.75,
    currency: 'USD',
    effectiveDate: '2025-02-01',
    effectiveThrough: '2026-12-31',
    source: 'Google Gemini Developer API Documentation',
    futureStandardPricing: {
      effectiveDate: '2027-01-01',
      inputPricePerMillionTokens: 1.50,
      outputPricePerMillionTokens: 7.50,
    },
    notes: 'Current promotional rate: $0.75/1M input through Dec 31, 2026 ($1.50/1M standard from Jan 1, 2027).',
  },
  {
    id: 'gpt-4o',
    provider: 'OpenAI',
    displayName: 'GPT-4o',
    inputPricePerMillionTokens: 2.50,
    outputPricePerMillionTokens: 10.00,
    currency: 'USD',
    effectiveDate: '2024-08-01',
    source: 'OpenAI API Pricing Documentation',
    notes: 'Authoritative OpenAI API rate: $2.50/1M input tokens.',
  },
  {
    id: 'gpt-4o-mini',
    provider: 'OpenAI',
    displayName: 'GPT-4o mini',
    inputPricePerMillionTokens: 0.15,
    outputPricePerMillionTokens: 0.60,
    currency: 'USD',
    effectiveDate: '2024-07-18',
    source: 'OpenAI API Pricing Documentation',
    notes: 'Authoritative OpenAI API rate: $0.15/1M input tokens.',
  },
  {
    id: 'claude-3-5-sonnet',
    provider: 'Anthropic',
    displayName: 'Claude 3.5 Sonnet',
    inputPricePerMillionTokens: 3.00,
    outputPricePerMillionTokens: 15.00,
    currency: 'USD',
    effectiveDate: '2024-10-22',
    source: 'Anthropic API Pricing Documentation',
    notes: 'Authoritative Anthropic API rate: $3.00/1M input tokens.',
  },
  {
    id: 'claude-3-5-haiku',
    provider: 'Anthropic',
    displayName: 'Claude 3.5 Haiku',
    inputPricePerMillionTokens: 0.80,
    outputPricePerMillionTokens: 4.00,
    currency: 'USD',
    effectiveDate: '2024-11-04',
    source: 'Anthropic API Pricing Documentation',
    notes: 'Authoritative Anthropic API rate: $0.80/1M input tokens.',
  },

  // Legacy Phase 1 aliases retained for backward-compatibility tests
  {
    id: 'gpt-4o-sample',
    provider: 'OpenAI',
    displayName: 'GPT-4o (Demo Reference)',
    inputPricePerMillionTokens: 2.50,
    outputPricePerMillionTokens: 10.00,
    currency: 'USD',
    effectiveDate: '2024-08-01',
    source: 'Phase 1 Legacy Reference',
    isDemoSamplePricing: true,
    notes: 'Legacy reference entry for backward compatibility.',
  },
  {
    id: 'claude-3-5-sonnet-sample',
    provider: 'Anthropic',
    displayName: 'Claude 3.5 Sonnet (Demo Reference)',
    inputPricePerMillionTokens: 3.00,
    outputPricePerMillionTokens: 15.00,
    currency: 'USD',
    effectiveDate: '2024-10-22',
    source: 'Phase 1 Legacy Reference',
    isDemoSamplePricing: true,
    notes: 'Legacy reference entry for backward compatibility.',
  },
  {
    id: 'gemini-1-5-flash-sample',
    provider: 'Google',
    displayName: 'Gemini 1.5 Flash (Demo Reference)',
    inputPricePerMillionTokens: 0.075,
    outputPricePerMillionTokens: 0.30,
    currency: 'USD',
    effectiveDate: '2024-05-01',
    source: 'Phase 1 Legacy Reference',
    isDemoSamplePricing: true,
    notes: 'Legacy reference entry for backward compatibility.',
  },
];
