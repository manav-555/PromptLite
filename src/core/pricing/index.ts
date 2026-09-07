import { IPricingEngine } from '../../types/pricing';
import { defaultPricingEngine } from './sample-pricing';

let activePricingEngine: IPricingEngine = defaultPricingEngine;

export function getPricingEngine(): IPricingEngine {
  return activePricingEngine;
}

export function setPricingEngine(engine: IPricingEngine): void {
  activePricingEngine = engine;
}

export * from './sample-pricing';
