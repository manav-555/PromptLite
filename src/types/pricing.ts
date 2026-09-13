export interface ModelPricingDefinition {
  id: string;
  provider: 'Google' | 'OpenAI' | 'Anthropic';
  displayName: string;
  name?: string; // Backward compatibility alias
  inputPricePerMillionTokens: number; // in USD
  outputPricePerMillionTokens?: number; // in USD
  currency?: string;
  effectiveDate?: string;
  effectiveThrough?: string;
  source?: string;
  futureStandardPricing?: {
    effectiveDate: string;
    inputPricePerMillionTokens: number;
    outputPricePerMillionTokens: number;
  };
  notes?: string;
  isDemoSamplePricing?: boolean;
}

// Backward compatibility alias for Phase 1/2 types
export type ModelPricingConfig = ModelPricingDefinition;

export interface CostAnalysisResult {
  model: ModelPricingDefinition;
  originalTokens: number;
  optimizedTokens: number;
  tokensSaved: number;
  reductionPercent: number;
  originalCostPerRun: number;
  optimizedCostPerRun: number;
  savingsPerRun: number;
  savingsPercent: number;
  savingsFor100Runs: number;
  savingsFor1000Runs: number;
  savingsFor10000Runs: number;
  isNegativeSavings: boolean;
  isEstimateNotice: string;
}

export interface IPricingEngine {
  getModel(modelId: string): ModelPricingDefinition | undefined;
  getAllModels(): ModelPricingDefinition[];
  calculateCostAnalysis(
    modelId: string,
    originalTokens: number,
    optimizedTokens: number
  ): CostAnalysisResult;
  // Preserved for Phase 1 & 2 backward compatibility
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
  };
}
