import { ITokenEstimator, TokenEstimateResult } from '../../types/tokenizer';

/**
 * Phase 1 Local Token Estimator.
 * Clearly labeled as an estimation heuristic based on subword, punctuation,
 * and whitespace tokenization patterns. Provider-specific tokenizers
 * (e.g., tiktoken, anthropic-tokenizer, gemini-countTokens) will plug in
 * via the ITokenEstimator interface in future phases.
 */
export class HeuristicTokenEstimator implements ITokenEstimator {
  readonly id = 'local-heuristic-v1';
  readonly name = 'Local Heuristic Estimator (Phase 1)';
  readonly description = 'Estimated token counter based on language subwords and punctuation distribution';

  estimate(text: string): TokenEstimateResult {
    if (!text || text.trim().length === 0) {
      return {
        tokens: 0,
        characters: 0,
        words: 0,
        isEstimate: true,
        estimatorType: this.id,
        notes: 'Empty input',
      };
    }

    const characters = text.length;
    const words = text.trim().split(/\s+/).filter(Boolean).length;

    // Subword estimation heuristic:
    // 1. Matches common word chunks, punctuation, numbers, and special symbols
    // 2. Average English word is ~1.3 tokens.
    // 3. Technical text / code / punctuation tends to have a higher token-to-word ratio.
    const punctuationMatches = text.match(/[^\w\s]/g) || [];
    const numberMatches = text.match(/\b\d+\b/g) || [];
    const punctuationCount = punctuationMatches.length;
    const numberCount = numberMatches.length;

    // Weighted formula:
    // Base tokens from character length (standard ~3.9 - 4.1 chars per token in English prose)
    const baseTokensFromChars = characters / 4.0;
    // Word-based estimate
    const baseTokensFromWords = words * 1.28;
    // Punctuation and standalone symbols often consume dedicated tokens
    const symbolPenalty = punctuationCount * 0.45 + numberCount * 0.3;

    // Blend estimates with boundary floor
    const blended = Math.round((baseTokensFromChars * 0.55 + baseTokensFromWords * 0.45) + symbolPenalty);
    const estimatedTokens = Math.max(words > 0 ? 1 : 0, blended);

    return {
      tokens: estimatedTokens,
      characters,
      words,
      isEstimate: true,
      estimatorType: this.id,
      notes: 'Local estimation (~4 chars/token heuristic). Provider-specific tokenizers activate in Phase 2/3.',
    };
  }
}

export const defaultTokenEstimator = new HeuristicTokenEstimator();
