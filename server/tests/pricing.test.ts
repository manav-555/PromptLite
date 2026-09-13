import { describe, it, expect } from 'vitest';
import {
  PRICING_CATALOG,
  PricingEngine,
  UnsupportedModelError,
  formatCurrency,
  formatTokens,
  formatPercent,
  DEFAULT_MODEL_ID,
} from '../../src/core/pricing/index.js';

describe('Phase 3 Cost Intelligence & Authoritative Pricing Catalog', () => {
  const engine = new PricingEngine();

  describe('1. Authoritative Pricing Catalog Integrity & Validation', () => {
    it('contains valid and positive pricing for all catalog entries', () => {
      expect(PRICING_CATALOG.length).toBeGreaterThan(0);

      for (const entry of PRICING_CATALOG) {
        expect(entry.id).toBeTruthy();
        expect(entry.displayName).toBeTruthy();
        expect(entry.provider).toBeTruthy();
        expect(entry.currency).toBe('USD');
        expect(entry.inputPricePerMillionTokens).toBeGreaterThan(0);
        expect(entry.outputPricePerMillionTokens).toBeGreaterThan(0);
        expect(entry.source).toBeTruthy();
        expect(entry.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    });

    it('verifies exact authoritative Gemini 3.8 Flash pricing without 10x/100x errors', () => {
      const gemini = engine.getModel('gemini-3.8-flash');
      expect(gemini).toBeDefined();

      // Promotional pricing through Dec 31, 2026: $0.75 / 1M input, $3.75 / 1M output
      expect(gemini!.inputPricePerMillionTokens).toBe(0.75);
      expect(gemini!.outputPricePerMillionTokens).toBe(3.75);
      expect(gemini!.effectiveThrough).toBe('2026-12-31');

      // Reject old incorrect $0.075 / $0.30 values
      expect(gemini!.inputPricePerMillionTokens).not.toBe(0.075);
      expect(gemini!.outputPricePerMillionTokens).not.toBe(0.30);

      // Future standard pricing from Jan 1, 2027: $1.50 / 1M input, $7.50 / 1M output
      expect(gemini!.futureStandardPricing).toBeDefined();
      expect(gemini!.futureStandardPricing!.effectiveDate).toBe('2027-01-01');
      expect(gemini!.futureStandardPricing!.inputPricePerMillionTokens).toBe(1.50);
      expect(gemini!.futureStandardPricing!.outputPricePerMillionTokens).toBe(7.50);
    });

    it('strictly separates provider metadata from pricing source metadata', () => {
      const gemini = engine.getModel('gemini-3.8-flash')!;
      expect(gemini.provider).toBe('Google');
      expect(gemini.source).toContain('Google Gemini Developer API Documentation');
      expect(gemini.source).not.toBe(gemini.provider);

      const gpt4o = engine.getModel('gpt-4o')!;
      expect(gpt4o.provider).toBe('OpenAI');
      expect(gpt4o.source).toContain('OpenAI API Pricing');

      const claude = engine.getModel('claude-3-5-sonnet')!;
      expect(claude.provider).toBe('Anthropic');
      expect(claude.source).toContain('Anthropic API Pricing');
    });

    it('identifies default model as gemini-3.8-flash', () => {
      expect(DEFAULT_MODEL_ID).toBe('gemini-3.8-flash');
      const defaultModel = engine.getModel(DEFAULT_MODEL_ID);
      expect(defaultModel).toBeDefined();
      expect(defaultModel!.displayName).toBe('Gemini 3.8 Flash');
    });
  });

  describe('2. Unknown Model Handling (No Silent Fallback)', () => {
    it('returns undefined from getModel for unknown models', () => {
      expect(engine.getModel('nonexistent-model-xyz')).toBeUndefined();
      expect(engine.getModel('gemini-ultra-fake')).toBeUndefined();
      expect(engine.getModel('')).toBeUndefined();
    });

    it('throws UnsupportedModelError when calculateCostAnalysis is called with an unknown model', () => {
      expect(() => {
        engine.calculateCostAnalysis('unsupported-model-99', 500, 250);
      }).toThrow(UnsupportedModelError);

      try {
        engine.calculateCostAnalysis('unsupported-model-99', 500, 250);
      } catch (err: unknown) {
        expect(err).toBeInstanceOf(UnsupportedModelError);
        const unsupportedErr = err as UnsupportedModelError;
        expect(unsupportedErr.code).toBe('UNSUPPORTED_MODEL');
        expect(unsupportedErr.modelId).toBe('unsupported-model-99');
        expect(unsupportedErr.message).toContain('unsupported-model-99');
      }
    });

    it('does NOT silently calculate cost using gemini-3.8-flash when an arbitrary model is given', () => {
      expect(() => {
        engine.calculateCostAnalysis('gpt-5-turbo-imaginary', 1000, 500);
      }).toThrow(UnsupportedModelError);
    });
  });

  describe('3. Calculation Boundary & Formula Accuracy', () => {
    it('calculates cost strictly using input-token pricing without output tokens', () => {
      // Prompt: 1,000 tokens reduced to 600 tokens
      // Rate: $0.75 / 1M input tokens
      // Rate per token: 0.75 / 1,000,000 = 0.00000075
      // Original cost: 1,000 * 0.00000075 = $0.00075
      // Optimized cost: 600 * 0.00000075 = $0.00045
      // Savings per run: $0.00030
      const analysis = engine.calculateCostAnalysis('gemini-3.8-flash', 1000, 600);

      expect(analysis.originalCostPerRun).toBeCloseTo(0.00075, 7);
      expect(analysis.optimizedCostPerRun).toBeCloseTo(0.00045, 7);
      expect(analysis.savingsPerRun).toBeCloseTo(0.00030, 7);
      expect(analysis.tokensSaved).toBe(400);
      expect(analysis.reductionPercent).toBe(40.0);
      expect(analysis.isNegativeSavings).toBe(false);

      // Verify that output pricing ($3.75) was NEVER multiplied
      const incorrectOutputCost = (1000 / 1_000_000) * 3.75;
      expect(analysis.originalCostPerRun).not.toBeCloseTo(incorrectOutputCost, 6);
    });

    it('correctly calculates volume scale projections for 100, 1,000, and 10,000 runs', () => {
      const analysis = engine.calculateCostAnalysis('gemini-3.8-flash', 1000, 600);

      // Savings per run = $0.0003
      // 100 runs = $0.03
      // 1,000 runs = $0.30
      // 10,000 runs = $3.00
      expect(analysis.savingsFor100Runs).toBeCloseTo(0.03, 5);
      expect(analysis.savingsFor1000Runs).toBeCloseTo(0.30, 5);
      expect(analysis.savingsFor10000Runs).toBeCloseTo(3.00, 5);
    });

    it('handles negative savings (prompt expansion) accurately without pretending there are savings', () => {
      // Original: 200 tokens, Optimized: 300 tokens (e.g. user added constraints or few-shot examples)
      const analysis = engine.calculateCostAnalysis('gemini-3.8-flash', 200, 300);

      expect(analysis.tokensSaved).toBe(-100);
      expect(analysis.isNegativeSavings).toBe(true);
      expect(analysis.savingsPerRun).toBeLessThan(0);
      expect(analysis.savingsFor1000Runs).toBeLessThan(0);
      expect(analysis.reductionPercent).toBe(-50.0);
    });

    it('handles edge case of 0 tokens safely', () => {
      const analysis = engine.calculateCostAnalysis('gemini-3.8-flash', 0, 0);

      expect(analysis.originalCostPerRun).toBe(0);
      expect(analysis.optimizedCostPerRun).toBe(0);
      expect(analysis.savingsPerRun).toBe(0);
      expect(analysis.savingsFor1000Runs).toBe(0);
      expect(analysis.reductionPercent).toBe(0);
      expect(analysis.isNegativeSavings).toBe(false);
    });

    it('handles large production prompts accurately (50,000 tokens)', () => {
      // 50k tokens reduced to 35k tokens (30% reduction)
      // Rate: $0.75 / 1M = 0.00000075
      // Original: 50,000 * 0.00000075 = $0.0375
      // Optimized: 35,000 * 0.00000075 = $0.02625
      // Savings: 15,000 * 0.00000075 = $0.01125
      const analysis = engine.calculateCostAnalysis('gemini-3.8-flash', 50000, 35000);

      expect(analysis.originalCostPerRun).toBeCloseTo(0.0375, 6);
      expect(analysis.optimizedCostPerRun).toBeCloseTo(0.02625, 6);
      expect(analysis.savingsPerRun).toBeCloseTo(0.01125, 6);
      expect(analysis.savingsFor1000Runs).toBeCloseTo(11.25, 3);
      expect(analysis.savingsFor10000Runs).toBeCloseTo(112.50, 2);
    });
  });

  describe('4. Magnitude-Aware Number & Currency Formatting', () => {
    it('formats micro-costs without false $0.00 display', () => {
      // $0.00018 must NOT display as $0.00
      const formatted = formatCurrency(0.00018);
      expect(formatted).toBe('$0.00018');

      // $0.0000075 (single-token cost on Gemini 3.8 Flash)
      const tinyFormatted = formatCurrency(0.0000075);
      expect(tinyFormatted).toBe('$0.000008');

      // $0.05 displays standard two decimals
      expect(formatCurrency(0.05)).toBe('$0.05');

      // $1.50 displays standard two decimals
      expect(formatCurrency(1.5)).toBe('$1.50');

      // Zero displays $0.00
      expect(formatCurrency(0)).toBe('$0.00');
    });

    it('formats token counts cleanly with commas', () => {
      expect(formatTokens(0)).toBe('0');
      expect(formatTokens(450)).toBe('450');
      expect(formatTokens(1250)).toBe('1,250');
      expect(formatTokens(1000000)).toBe('1,000,000');
    });

    it('formats percentages cleanly', () => {
      expect(formatPercent(42.56)).toBe('42.6%');
      expect(formatPercent(0)).toBe('0.0%');
      expect(formatPercent(100)).toBe('100.0%');
    });
  });
});
