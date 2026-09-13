import { IPricingEngine, ModelPricingConfig } from '../../types/pricing';

export const DEMO_MODELS: ModelPricingConfig[] = [
  {
    id: 'gpt-4o-sample',
    displayName: 'GPT-4o (Demo Reference)',
    name: 'GPT-4o (Demo Reference)',
    provider: 'OpenAI',
    inputPricePerMillionTokens: 2.50,
    outputPricePerMillionTokens: 10.00,
    isDemoSamplePricing: true,
    notes: 'Demo baseline reference cost (~$2.50/M input tokens)',
  },
  {
    id: 'claude-3-5-sonnet-sample',
    displayName: 'Claude 3.5 Sonnet (Demo Reference)',
    name: 'Claude 3.5 Sonnet (Demo Reference)',
    provider: 'Anthropic',
    inputPricePerMillionTokens: 3.00,
    outputPricePerMillionTokens: 15.00,
    isDemoSamplePricing: true,
    notes: 'Demo baseline reference cost (~$3.00/M input tokens)',
  },
  {
    id: 'gemini-1-5-flash-sample',
    displayName: 'Gemini 1.5 Flash (Demo Reference)',
    name: 'Gemini 1.5 Flash (Demo Reference)',
    provider: 'Google',
    inputPricePerMillionTokens: 0.075,
    outputPricePerMillionTokens: 0.30,
    isDemoSamplePricing: true,
    notes: 'Demo baseline reference cost (~$0.075/M input tokens)',
  },
];

export class SamplePricingEngine implements IPricingEngine {
  private models: Map<string, ModelPricingConfig>;

  constructor(models: ModelPricingConfig[] = DEMO_MODELS) {
    this.models = new Map(models.map((m) => [m.id, m]));
  }

  getModel(modelId: string): ModelPricingConfig | undefined {
    return this.models.get(modelId) || this.models.get('gpt-4o-sample');
  }

  getAllModels(): ModelPricingConfig[] {
    return Array.from(this.models.values());
  }

  calculateCostAnalysis(
    modelId: string,
    originalTokens: number,
    optimizedTokens: number
  ) {
    const model = this.getModel(modelId) || DEMO_MODELS[0];
    const ratePerToken = model.inputPricePerMillionTokens / 1_000_000;

    const originalCostPerRun = originalTokens * ratePerToken;
    const optimizedCostPerRun = optimizedTokens * ratePerToken;
    const savingsPerRun = originalCostPerRun - optimizedCostPerRun;
    const tokensSaved = originalTokens - optimizedTokens;
    const reductionPercent = originalTokens > 0 ? (tokensSaved / originalTokens) * 100 : 0;
    const savingsPercent = originalCostPerRun > 0 ? (savingsPerRun / originalCostPerRun) * 100 : 0;

    return {
      model,
      originalTokens,
      optimizedTokens,
      tokensSaved,
      reductionPercent: Math.round(reductionPercent * 10) / 10,
      originalCostPerRun,
      optimizedCostPerRun,
      savingsPerRun,
      savingsPercent: Math.round(savingsPercent * 10) / 10,
      savingsFor100Runs: savingsPerRun * 100,
      savingsFor1000Runs: savingsPerRun * 1_000,
      savingsFor10000Runs: savingsPerRun * 10_000,
      isNegativeSavings: savingsPerRun < 0,
      isEstimateNotice: 'Estimated demo reference. Dynamic live pricing engine implemented in Phase 3.',
    };
  }

  calculateCostEstimate(
    modelId: string,
    originalTokens: number,
    optimizedTokens: number
  ) {
    const analysis = this.calculateCostAnalysis(modelId, originalTokens, optimizedTokens);
    return {
      originalCostPerRun: analysis.originalCostPerRun,
      optimizedCostPerRun: analysis.optimizedCostPerRun,
      savingsPerRun: Math.max(0, analysis.savingsPerRun),
      savingsPer1kRuns: Math.max(0, analysis.savingsFor1000Runs),
      isEstimateNotice: analysis.isEstimateNotice,
    };
  }
}

export const defaultPricingEngine = new SamplePricingEngine();
