import { IPricingEngine } from '../../types/pricing';
import { defaultPricingEngine } from './pricing-engine';

let activePricingEngine: IPricingEngine = defaultPricingEngine;

export function getPricingEngine(): IPricingEngine {
  return activePricingEngine;
}

export function setPricingEngine(engine: IPricingEngine): void {
  activePricingEngine = engine;
}

export * from './catalog';
export * from './formatters';
export * from './pricing-engine';
export { DEMO_MODELS, SamplePricingEngine } from './sample-pricing';

