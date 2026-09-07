import { IOptimizerEngine } from '../../types/optimizer';
import { defaultGeminiOptimizerEngine } from './gemini-engine';

let activeOptimizerEngine: IOptimizerEngine = defaultGeminiOptimizerEngine;

export function getOptimizerEngine(): IOptimizerEngine {
  return activeOptimizerEngine;
}

export function setOptimizerEngine(engine: IOptimizerEngine): void {
  activeOptimizerEngine = engine;
}

export * from './gemini-engine';
export * from './mock-engine';
