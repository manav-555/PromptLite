import { CostAnalysisResult, IPricingEngine, ModelPricingDefinition } from '../../types/pricing';
import { DEFAULT_MODEL_ID, PRICING_CATALOG } from './catalog';

export class UnsupportedModelError extends Error {
  readonly code = 'UNSUPPORTED_MODEL';
  readonly modelId: string;

  constructor(modelId: string) {
    super(`Model '${modelId}' is not found in the pricing catalog. Cannot calculate cost.`);
    this.name = 'UnsupportedModelError';
    this.modelId = modelId;
  }
}

export class PricingEngine implements IPricingEngine {
  private catalog: Map<string, ModelPricingDefinition>;

  constructor(catalog: ModelPricingDefinition[] = PRICING_CATALOG) {
    this.catalog = new Map(catalog.map((m) => [m.id.toLowerCase(), m]));
  }

  /**
   * Retrieves a model pricing definition by model ID.
   * Returns undefined if the model ID is unknown (NO silent fallback).
   */
  getModel(modelId: string): ModelPricingDefinition | undefined {
    if (!modelId) return undefined;
    return this.catalog.get(modelId.trim().toLowerCase());
  }

  getAllModels(): ModelPricingDefinition[] {
    return Array.from(this.catalog.values());
  }

  /**
   * Calculates comprehensive Cost Intelligence for prompt optimization.
   *
   * Formulated strictly using INPUT token pricing:
   *   cost = inputTokens / 1,000,000 * inputPricePerMillionTokens
   *
   * Rejects unknown models explicitly without silent fallback.
   */
  calculateCostAnalysis(
    modelId: string,
    originalTokens: number,
    optimizedTokens: number
  ): CostAnalysisResult {
    const model = this.getModel(modelId);
    if (!model) {
      throw new UnsupportedModelError(modelId);
    }

    // Sanitize token counts (clamp non-finite or negative numbers to 0)
    const origTokens = Math.max(0, isFinite(originalTokens) ? Math.round(originalTokens) : 0);
    const optTokens = Math.max(0, isFinite(optimizedTokens) ? Math.round(optimizedTokens) : 0);

    const inputRatePerToken = model.inputPricePerMillionTokens / 1_000_000;

    const originalCostPerRun = origTokens * inputRatePerToken;
    const optimizedCostPerRun = optTokens * inputRatePerToken;
    const savingsPerRun = originalCostPerRun - optimizedCostPerRun;

    const tokensSaved = origTokens - optTokens;
    const reductionPercent =
      origTokens > 0 ? (tokensSaved / origTokens) * 100 : 0;
    const savingsPercent =
      originalCostPerRun > 0 ? (savingsPerRun / originalCostPerRun) * 100 : 0;

    const savingsFor100Runs = savingsPerRun * 100;
    const savingsFor1000Runs = savingsPerRun * 1_000;
    const savingsFor10000Runs = savingsPerRun * 10_000;

    const isNegativeSavings = savingsPerRun < 0;

    const isEstimateNotice =
      `Estimated input cost based on ${model.displayName} authoritative catalog rate (${model.currency} $${model.inputPricePerMillionTokens.toFixed(2)}/1M input tokens). Output token costs and dynamic caching are not modeled.`;

    return {
      model,
      originalTokens: origTokens,
      optimizedTokens: optTokens,
      tokensSaved,
      reductionPercent: Math.round(reductionPercent * 10) / 10,
      originalCostPerRun,
      optimizedCostPerRun,
      savingsPerRun,
      savingsPercent: Math.round(savingsPercent * 10) / 10,
      savingsFor100Runs,
      savingsFor1000Runs,
      savingsFor10000Runs,
      isNegativeSavings,
      isEstimateNotice,
    };
  }

  /**
   * Phase 1 & 2 backward compatibility calculation helper.
   * If modelId is not found, delegates to calculateCostAnalysis which throws UnsupportedModelError.
   */
  calculateCostEstimate(
    modelId: string,
    originalTokens: number,
    optimizedTokens: number
  ): {
    originalCostPerRun: number;
    optimizedCostPerRun: number;
    savingsPerRun: number;
    savingsPer1kRuns: number;
    isEstimateNotice: string;
  } {
    // If empty or undefined, use default active model ID
    const targetId = modelId || DEFAULT_MODEL_ID;
    const analysis = this.calculateCostAnalysis(targetId, originalTokens, optimizedTokens);

    return {
      originalCostPerRun: analysis.originalCostPerRun,
      optimizedCostPerRun: analysis.optimizedCostPerRun,
      savingsPerRun: Math.max(0, analysis.savingsPerRun),
      savingsPer1kRuns: Math.max(0, analysis.savingsFor1000Runs),
      isEstimateNotice: analysis.isEstimateNotice,
    };
  }
}

export const defaultPricingEngine = new PricingEngine();
