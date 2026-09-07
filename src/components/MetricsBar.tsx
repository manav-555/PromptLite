import React from 'react';
import { OptimizationMetrics, BehaviorPreservationEvaluation, OptimizationCostEstimate } from '../types/prompt';
import { Hash, TrendingDown, Shield, DollarSign } from 'lucide-react';

interface MetricsBarProps {
  metrics: OptimizationMetrics;
  preservation: BehaviorPreservationEvaluation;
  costEstimate: OptimizationCostEstimate;
}

export const MetricsBar: React.FC<MetricsBarProps> = ({
  metrics,
  preservation,
  costEstimate,
}) => {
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
        <div className="metric-sub" style={{ color: 'var(--status-success)', fontWeight: 600 }}>
          -{metrics.tokensSaved} tokens
        </div>
      </div>

      {/* 2. Reduction % */}
      <div className="metric-card">
        <div className="metric-label">
          <TrendingDown size={11} />
          <span>Reduction</span>
        </div>
        <div className="metric-value-row">
          <span className="metric-value success">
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
        <div className="metric-sub" style={{ color: preservation.score >= 90 ? '#60a5fa' : 'var(--status-warning)' }}>
          {preservation.rating}
        </div>
      </div>

      {/* 4. Cost Savings (Demo Estimate) */}
      <div className="metric-card">
        <div className="metric-label" title={costEstimate.isEstimateNotice}>
          <DollarSign size={11} />
          <span>Cost Savings</span>
        </div>
        <div className="metric-value-row">
          <span className="metric-value success">
            ${costEstimate.savingsPer1kRuns.toFixed(4)}
          </span>
        </div>
        <div className="metric-sub" title="Estimated savings per 1,000 requests based on demo model baseline">
          saved / 1k runs (est)
        </div>
      </div>
    </div>
  );
};
