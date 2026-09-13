import { CostAnalysisResult } from './pricing';

export type OptimizationMode = 'safe' | 'balanced' | 'aggressive';

export interface ModeInfo {
  id: OptimizationMode;
  name: string;
  tagline: string;
  description: string;
  riskLevel: 'low' | 'moderate' | 'high';
  expectedPreservation: string;
}

export interface PromptAnalysisItem {
  type: 'redundancy' | 'filler' | 'weak_instruction' | 'structural' | 'contradiction';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  description: string;
  originalSnippet?: string;
  improvedSnippet?: string;
}

export interface BehaviorPreservationEvaluation {
  score: number; // 0 - 100
  rating: 'Exceptional' | 'High' | 'Moderate' | 'Low Risk' | 'Potential Drift';
  confidenceDisclaimer: string;
  preservedAspects: string[];
  potentialDriftAreas: string[];
}

export interface OptimizationMetrics {
  originalTokens: number;
  optimizedTokens: number;
  tokensSaved: number;
  reductionPercentage: number;
  originalCharacters: number;
  optimizedCharacters: number;
}

export interface OptimizationCostEstimate {
  modelId: string;
  modelName: string;
  originalCostPerRun: number;
  optimizedCostPerRun: number;
  savingsPerRun: number;
  savingsPer1kRuns: number;
  isEstimateNotice: string;
}

export interface OptimizationResult {
  id: string;
  timestamp: number;
  mode: OptimizationMode;
  originalPrompt: string;
  optimizedPrompt: string;
  metrics: OptimizationMetrics;
  behaviorPreservation: BehaviorPreservationEvaluation;
  costEstimate: OptimizationCostEstimate;
  costAnalysis?: CostAnalysisResult;
  analysisItems: PromptAnalysisItem[];
  summaryExplanation: string;
  geminiConfidence?: number;
}

export interface OptimizationRequest {
  prompt: string;
  mode: OptimizationMode;
  targetModelId?: string;
}
