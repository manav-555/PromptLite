export interface ModelPricingConfig {
  id: string;
  name: string;
  provider: 'OpenAI' | 'Anthropic' | 'Google' | 'Custom';
  inputPricePerMillionTokens: number; // in USD
  isDemoSamplePricing: boolean;
  notes?: string;
}

export interface IPricingEngine {
  getModel(modelId: string): ModelPricingConfig | undefined;
  getAllModels(): ModelPricingConfig[];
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
