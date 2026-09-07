import { OptimizationMode } from './prompt';

export interface UserPreferences {
  defaultMode: OptimizationMode;
  defaultModelId: string;
  autoAnalyze: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  defaultMode: 'balanced',
  defaultModelId: 'gpt-4o-sample',
  autoAnalyze: true,
};
