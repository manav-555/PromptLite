export type OptimizationMode = 'safe' | 'balanced' | 'aggressive';

export interface OptimizeRequestBody {
  originalPrompt: string;
  mode: OptimizationMode;
}

export interface GeminiOptimizationPayload {
  optimizedPrompt: string;
  changes: string[];
  preservedRequirements: string[];
  warnings: string[];
  confidence: number; // 0 - 100
}

export interface OptimizeSuccessResponse {
  success: true;
  data: GeminiOptimizationPayload;
}

export interface OptimizeErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export type OptimizeResponse = OptimizeSuccessResponse | OptimizeErrorResponse;

export interface HealthResponse {
  status: 'ok';
}
