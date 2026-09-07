import { IPricingEngine, ModelPricingConfig } from '../../types/pricing';

export const DEMO_MODELS: ModelPricingConfig[] = [
  {
    id: 'gpt-4o-sample',
    name: 'GPT-4o (Demo Reference)',
    provider: 'OpenAI',
    inputPricePerMillionTokens: 2.50,
    isDemoSamplePricing: true,
    notes: 'Demo baseline reference cost (~$2.50/M input tokens)',
  },
  {
    id: 'claude-3-5-sonnet-sample',
    name: 'Claude 3.5 Sonnet (Demo Reference)',
    provider: 'Anthropic',
    inputPricePerMillionTokens: 3.00,
    isDemoSamplePricing: true,
    notes: 'Demo baseline reference cost (~$3.00/M input tokens)',
  },
  {
    id: 'gemini-1-5-flash-sample',
    name: 'Gemini 1.5 Flash (Demo Reference)',
    provider: 'Google',
    inputPricePerMillionTokens: 0.075,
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

  calculateCostEstimate(
    modelId: string,
    originalTokens: number,
    optimizedTokens: number
  ) {
    const model = this.getModel(modelId) || DEMO_MODELS[0];
    const ratePerToken = model.inputPricePerMillionTokens / 1_000_000;

    const originalCostPerRun = originalTokens * ratePerToken;
    const optimizedCostPerRun = optimizedTokens * ratePerToken;
    const savingsPerRun = Math.max(0, originalCostPerRun - optimizedCostPerRun);
    const savingsPer1kRuns = savingsPerRun * 1_000;

    return {
      originalCostPerRun,
      optimizedCostPerRun,
      savingsPerRun,
      savingsPer1kRuns,
      isEstimateNotice: 'Estimated demo reference. Dynamic live pricing engine implemented in Phase 3.',
    };
  }
}

export const defaultPricingEngine = new SamplePricingEngine();
