import { OptimizationRequest, OptimizationResult } from './prompt';

export interface IOptimizerEngine {
  readonly id: string;
  readonly isMock: boolean;
  optimize(request: OptimizationRequest): Promise<OptimizationResult>;
}
