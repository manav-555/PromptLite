export interface TokenEstimateResult {
  tokens: number;
  characters: number;
  words: number;
  isEstimate: true;
  estimatorType: string;
  notes: string;
}

export interface ITokenEstimator {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  estimate(text: string): TokenEstimateResult;
}
