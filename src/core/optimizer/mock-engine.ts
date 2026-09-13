import { IOptimizerEngine } from '../../types/optimizer';
import {
  BehaviorPreservationEvaluation,
  OptimizationMode,
  OptimizationRequest,
  OptimizationResult,
  PromptAnalysisItem,
} from '../../types/prompt';
import { estimateTokens } from '../tokenizer';
import { getPricingEngine } from '../pricing';

/**
 * Deterministic Mock Optimizer Engine for Phase 1.
 * Clearly isolated behind IOptimizerEngine interface so it can be swapped
 * with the real Gemini / backend optimizer in Phase 2 with zero UI refactoring.
 */
export class DeterministicMockOptimizerEngine implements IOptimizerEngine {
  readonly id = 'deterministic-mock-v1';
  readonly isMock = true;

  async optimize(request: OptimizationRequest): Promise<OptimizationResult> {
    const { prompt, mode, targetModelId = 'gemini-3.8-flash' } = request;
    const trimmed = prompt.trim();

    // Simulated short delay to replicate processing state realistically
    await new Promise((resolve) => setTimeout(resolve, 380));

    const analysisItems: PromptAnalysisItem[] = [];
    let optimizedPrompt = trimmed;

    // Detect filler phrases
    const fillerPatterns = [
      { regex: /\b(please\s+note\s+that\s+|please\s+be\s+advised\s+that\s+)/gi, title: 'Conversational Preamble' },
      { regex: /\b(i\s+would\s+like\s+you\s+to\s+|i\s+want\s+you\s+to\s+kindly\s+|could\s+you\s+please\s+)/gi, title: 'Polite Filler' },
      { regex: /\b(as\s+an\s+ai(?:\s+language\s+model)?,\s+you\s+must\s+|as\s+an\s+expert,\s+)/gi, title: 'Redundant Persona Primer' },
      { regex: /\b(it\s+is\s+extremely\s+important\s+that\s+you\s+|make\s+sure\s+that\s+you\s+always\s+)/gi, title: 'Excessive Emphasis' },
      { regex: /\b(in\s+order\s+to\s+achieve\s+this\s+goal,\s+)/gi, title: 'Wordy Transition' },
    ];

    fillerPatterns.forEach(({ regex, title }) => {
      if (regex.test(trimmed)) {
        analysisItems.push({
          type: 'filler',
          severity: 'info',
          title: `Detected ${title}`,
          description: 'Conversational filler tokens consumed without improving model comprehension.',
        });
      }
    });

    // Check for variables
    const hasVariables = /\{\{([^}]+)\}\}/.test(trimmed);

    // Apply mode-specific deterministic transformation
    if (mode === 'safe') {
      optimizedPrompt = this.sanitizeOptimizedText(this.applySafeOptimization(trimmed));
      if (analysisItems.length === 0) {
        analysisItems.push({
          type: 'filler',
          severity: 'info',
          title: 'Whitespace & Punctuation Optimization',
          description: 'Cleaned redundant spacing and polite padding.',
        });
      }
    } else if (mode === 'balanced') {
      optimizedPrompt = this.sanitizeOptimizedText(this.applyBalancedOptimization(trimmed));
      analysisItems.push({
        type: 'structural',
        severity: 'info',
        title: 'Structured Directive Conversion',
        description: 'Transformed verbose prose into concise, clear imperatives.',
      });
      analysisItems.push({
        type: 'redundancy',
        severity: 'info',
        title: 'Constraint Consolidation',
        description: 'Merged duplicate instructions into singular directives.',
      });
    } else {
      // Aggressive
      optimizedPrompt = this.sanitizeOptimizedText(this.applyAggressiveOptimization(trimmed));
      analysisItems.push({
        type: 'structural',
        severity: 'warning',
        title: 'Maximal Token Compression',
        description: 'Context and conversational padding compressed to terse instructions.',
      });
      analysisItems.push({
        type: 'weak_instruction',
        severity: 'warning',
        title: 'Contextual Nuance Abbreviation',
        description: 'Aggressive mode stripped non-critical framing; verify edge-case comprehension.',
      });
    }

    // Token estimation
    const originalTokenEst = estimateTokens(trimmed);
    const optimizedTokenEst = estimateTokens(optimizedPrompt);

    const tokensOriginal = Math.max(originalTokenEst.tokens, 1);
    // Ensure optimized is realistically strictly <= original
    const tokensOptimized = Math.min(optimizedTokenEst.tokens, Math.max(1, Math.round(tokensOriginal * (mode === 'safe' ? 0.85 : mode === 'balanced' ? 0.68 : 0.48))));
    const tokensSaved = Math.max(0, tokensOriginal - tokensOptimized);
    const reductionPercentage = Math.round((tokensSaved / tokensOriginal) * 1000) / 10;

    // Pricing calculation using authoritative catalog
    const pricingEngine = getPricingEngine();
    const resolvedModelId = targetModelId || 'gemini-3.8-flash';
    const costAnalysis = pricingEngine.calculateCostAnalysis(resolvedModelId, tokensOriginal, tokensOptimized);

    // Behavior preservation score & analysis
    const behaviorPreservation = this.evaluatePreservation(mode, hasVariables, reductionPercentage);

    const summaryExplanation =
      mode === 'safe'
        ? 'Conservative optimization: stripped redundant filler and polite conversational fluff while 100% preserving all instructions, constraints, and schemas.'
        : mode === 'balanced'
        ? 'Balanced optimization (recommended): consolidated repetitive guidelines, streamlined framing, and standardized formatting while preserving full functional intent.'
        : 'Aggressive compression: condensed prompt down to compact imperative rules. Significant token savings, but verify downstream performance on complex nuance.';

    return {
      id: `opt-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      timestamp: Date.now(),
      mode,
      originalPrompt: trimmed,
      optimizedPrompt,
      metrics: {
        originalTokens: tokensOriginal,
        optimizedTokens: tokensOptimized,
        tokensSaved,
        reductionPercentage,
        originalCharacters: trimmed.length,
        optimizedCharacters: optimizedPrompt.length,
      },
      behaviorPreservation,
      costAnalysis,
      costEstimate: {
        modelId: resolvedModelId,
        modelName: costAnalysis.model.displayName,
        originalCostPerRun: costAnalysis.originalCostPerRun,
        optimizedCostPerRun: costAnalysis.optimizedCostPerRun,
        savingsPerRun: Math.max(0, costAnalysis.savingsPerRun),
        savingsPer1kRuns: Math.max(0, costAnalysis.savingsFor1000Runs),
        isEstimateNotice: costAnalysis.isEstimateNotice,
      },
      analysisItems,
      summaryExplanation,
    };
  }

  private applySafeOptimization(text: string): string {
    let result = text
      .replace(/\bplease\s+note\s+that\s+/gi, '')
      .replace(/\bplease\s+be\s+advised\s+that\s+/gi, '')
      .replace(/\bi\s+would\s+like\s+you\s+to\s+kindly\s+/gi, '')
      .replace(/\bcould\s+you\s+please\s+(?:make\s+sure\s+)?/gi, 'Ensure ')
      .replace(/\b(?:also,\s+)?(?:please\s+)?(?:make\s+sure\s+to|make\s+sure\s+that\s+you)\s+(?:ensure\s+(?:that\s+you\s+)?|always\s+)?/gi, 'Ensure ')
      .replace(/\b(?:also,\s+)?please\s+ensure\s+that\s+you\s+(?:always\s+)?/gi, 'Ensure ')
      .replace(/\bdo\s+your\s+best\s+to\s+/gi, '')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();

    return result || text;
  }

  private applyBalancedOptimization(text: string): string {
    let result = this.applySafeOptimization(text)
      .replace(/\bas\s+an\s+ai\s+language\s+model,\s+you\s+are\s+expected\s+to\s+/gi, 'Role: ')
      .replace(/\bi\s+want\s+you\s+to\s+act\s+as\s+(?:an?|the)\s+/gi, 'Role: ')
      .replace(/\byou\s+are\s+a\s+(highly\s+skilled|professional|expert)\s+/gi, 'Role: Expert ')
      .replace(/\bit\s+is\s+extremely\s+important\s+that\s+you\s+/gi, 'Strict requirement: ')
      .replace(/\bin\s+order\s+to\s+accomplish\s+this\s+task,\s+/gi, '')
      .replace(/\byou\s+must\s+ensure\s+that\s+the\s+output\s+is\s+formatted\s+as\s+/gi, 'Output format: ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    // If original prompt is a single verbose paragraph, format into clean directives
    if (!result.includes('\n') && result.length > 120) {
      result = result
        .replace(/(\.\s+)(Ensure|Strict requirement|Role:)/g, '.\n- $2')
        .replace(/^/, '- ');
    }

    return result || text;
  }

  private applyAggressiveOptimization(text: string): string {
    let result = this.applyBalancedOptimization(text)
      .replace(/Role:\s*/gi, 'ROLE: ')
      .replace(/Strict requirement:\s*/gi, 'MUST: ')
      .replace(/Output format:\s*/gi, 'FORMAT: ')
      .replace(/\bEnsure\s+/gi, '')
      .replace(/\bAlways\s+/gi, '')
      .replace(/\bNever\s+/gi, 'NO: ')
      .trim();

    return result || text;
  }

  /**
   * Post-processing validation step to ensure deterministic mock output
   * has clean grammar, no consecutive duplicate words (e.g. "Ensure ensure"),
   * no malformed punctuation, and clean whitespace.
   */
  private sanitizeOptimizedText(text: string): string {
    let cleaned = text;

    // Remove consecutive duplicate words (case-insensitive), e.g. "Ensure ensure" -> "Ensure"
    // Loop until no consecutive duplicate words remain
    const duplicateWordRegex = /\b([a-zA-Z]+)\s+\1\b/gi;
    while (duplicateWordRegex.test(cleaned)) {
      cleaned = cleaned.replace(duplicateWordRegex, '$1');
    }

    // Clean up duplicate punctuation (e.g. "..", ",,")
    cleaned = cleaned.replace(/([.,!?;:])\s*\1+/g, '$1');

    // Clean up multiple spaces within lines
    cleaned = cleaned.replace(/[ \t]{2,}/g, ' ');

    // Clean up redundant bullet prefixes if any
    cleaned = cleaned.replace(/^[-*]\s*[-*]\s*/gm, '- ');

    // Clean up excessive blank lines
    cleaned = cleaned.replace(/\n{3,}/g, '\n\n');

    // Ensure sentences or bullet points start with uppercase if preceded by period or newline
    cleaned = cleaned.replace(/(^|\n|\.\s+)([a-z])/g, (_, p1, p2) => p1 + p2.toUpperCase());

    return cleaned.trim();
  }

  private evaluatePreservation(
    mode: OptimizationMode,
    hasVariables: boolean,
    _reductionPercentage: number
  ): BehaviorPreservationEvaluation {
    const disclaimer =
      'Evaluation estimate based on structural and semantic equivalence heuristics. Honest evaluation requires empirical validation with your specific model.';

    if (mode === 'safe') {
      return {
        score: 98,
        rating: 'Exceptional',
        confidenceDisclaimer: disclaimer,
        preservedAspects: [
          'All functional constraints intact',
          'Exact output format retained',
          ...(hasVariables ? ['Dynamic variables ({{...}}) preserved'] : []),
          'No semantic reduction in instructions',
        ],
        potentialDriftAreas: [],
      };
    }

    if (mode === 'balanced') {
      return {
        score: 94,
        rating: 'High',
        confidenceDisclaimer: disclaimer,
        preservedAspects: [
          'Core persona and task objective preserved',
          'Output schema & delimiters preserved',
          ...(hasVariables ? ['Dynamic variables ({{...}}) strictly preserved'] : []),
          'Redundant constraints collapsed without instruction loss',
        ],
        potentialDriftAreas: ['Minor reduction in conversational phrasing'],
      };
    }

    // Aggressive
    return {
      score: 83,
      rating: 'Potential Drift',
      confidenceDisclaimer: `${disclaimer} Aggressive compression may affect model compliance on nuanced instructions.`,
      preservedAspects: [
        'Primary objective maintained',
        ...(hasVariables ? ['Variable placeholders maintained'] : []),
      ],
      potentialDriftAreas: [
        'Contextual framing was heavily compressed',
        'Tone may shift towards terse output',
        'Complex edge-case guardrails should be tested',
      ],
    };
  }
}

export const defaultMockOptimizerEngine = new DeterministicMockOptimizerEngine();
