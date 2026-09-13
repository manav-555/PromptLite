import React from 'react';
import {
  OptimizationMetrics,
  BehaviorPreservationEvaluation,
  OptimizationCostEstimate,
} from '../types/prompt';
import { CostAnalysisResult } from '../types/pricing';
import { Hash, TrendingDown, Shield, DollarSign, AlertTriangle } from 'lucide-react';
import { formatCurrency } from '../core/pricing/formatters';

interface MetricsBarProps {
  metrics: OptimizationMetrics;
  preservation: BehaviorPreservationEvaluation;
  costEstimate: OptimizationCostEstimate;
  costAnalysis?: CostAnalysisResult;
}

export const MetricsBar: React.FC<MetricsBarProps> = ({
  metrics,
  preservation,
  costEstimate,
  costAnalysis,
}) => {
  const isNegative = costAnalysis?.isNegativeSavings ?? false;
  const savings1k = costAnalysis
    ? costAnalysis.savingsFor1000Runs
    : costEstimate.savingsPer1kRuns;

  const modelName =
    costAnalysis?.model.displayName || costEstimate.modelName || 'Gemini 3.8 Flash';
  const notice = costAnalysis?.isEstimateNotice || costEstimate.isEstimateNotice;

  return (
    <div className="metrics-hud" aria-label="Optimization Metrics">
      {/* 1. Tokens Before / After */}
      <div className="metric-card">
        <div className="metric-label">
          <Hash size={11} />
          <span>Tokens</span>
        </div>
        <div className="metric-value-row">
          <span className="metric-value">{metrics.optimizedTokens}</span>
          <span className="metric-sub" style={{ textDecoration: 'line-through' }}>
            {metrics.originalTokens}
          </span>
        </div>
        <div
          className="metric-sub"
          style={{
            color: isNegative ? 'var(--status-warning)' : 'var(--status-success)',
            fontWeight: 600,
          }}
        >
          {metrics.tokensSaved >= 0
            ? `-${metrics.tokensSaved} tokens`
            : `+${Math.abs(metrics.tokensSaved)} tokens`}
        </div>
      </div>

      {/* 2. Reduction % */}
      <div className="metric-card">
        <div className="metric-label">
          <TrendingDown size={11} />
          <span>Reduction</span>
        </div>
        <div className="metric-value-row">
          <span className={`metric-value ${isNegative ? 'warning' : 'success'}`}>
            {metrics.reductionPercentage}%
          </span>
        </div>
        <div className="metric-sub">
          {metrics.optimizedCharacters} / {metrics.originalCharacters} chars
        </div>
      </div>

      {/* 3. Behavior Preservation */}
      <div className="metric-card">
        <div className="metric-label">
          <Shield size={11} />
          <span>Preservation</span>
        </div>
        <div className="metric-value-row">
          <span className={`metric-value ${preservation.score >= 90 ? 'highlight' : ''}`}>
            {preservation.score}
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 400 }}>/100</span>
          </span>
        </div>
        <div
          className="metric-sub"
          style={{
            color: preservation.score >= 90 ? '#60a5fa' : 'var(--status-warning)',
          }}
        >
          {preservation.rating}
        </div>
      </div>

      {/* 4. Cost Savings / Impact (Cost Intelligence) */}
      <div className="metric-card" title={notice}>
        <div className="metric-label">
          {isNegative ? (
            <AlertTriangle size={11} style={{ color: 'var(--status-warning)' }} />
          ) : (
            <DollarSign size={11} />
          )}
          <span>{isNegative ? 'Cost Impact' : 'Cost Savings'}</span>
        </div>
        <div className="metric-value-row">
          <span className={`metric-value ${isNegative ? 'warning' : 'success'}`}>
            {isNegative
              ? `+${formatCurrency(Math.abs(savings1k))}`
              : formatCurrency(savings1k)}
          </span>
        </div>
        <div className="metric-sub" title={`${modelName} input token pricing`}>
          {isNegative ? 'increase / 1k runs' : 'saved / 1k runs'}
        </div>
      </div>
    </div>
  );
};

