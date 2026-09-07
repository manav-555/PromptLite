import { ITokenEstimator, TokenEstimateResult } from '../../types/tokenizer';
import { defaultTokenEstimator } from './heuristic-estimator';

let activeEstimator: ITokenEstimator = defaultTokenEstimator;

export function getTokenEstimator(): ITokenEstimator {
  return activeEstimator;
}

export function setTokenEstimator(estimator: ITokenEstimator): void {
  activeEstimator = estimator;
}

export function estimateTokens(text: string): TokenEstimateResult {
  return activeEstimator.estimate(text);
}

export * from './heuristic-estimator';
