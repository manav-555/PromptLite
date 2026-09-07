import React, { useState } from 'react';
import { OptimizationResult } from '../types/prompt';
import {
  Copy,
  Check,
  ExternalLink,
  Info,
  Layers,
  FileCode,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

interface ResultsViewerProps {
  result: OptimizationResult;
  onCopy: () => void;
  isCopied: boolean;
}

type TabType = 'output' | 'compare' | 'analysis';

export const ResultsViewer: React.FC<ResultsViewerProps> = ({
  result,
  onCopy,
  isCopied,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('output');

  return (
    <div className="results-card">
      <div className="results-nav">
        <div className="results-tabs" role="tablist">
          <button
            className={`tab-btn ${activeTab === 'output' ? 'active' : ''}`}
            onClick={() => setActiveTab('output')}
            role="tab"
            aria-selected={activeTab === 'output'}
          >
            <FileCode size={11} style={{ display: 'inline', marginRight: 4 }} />
            Optimized Output
          </button>
          <button
            className={`tab-btn ${activeTab === 'compare' ? 'active' : ''}`}
            onClick={() => setActiveTab('compare')}
            role="tab"
            aria-selected={activeTab === 'compare'}
          >
            <Layers size={11} style={{ display: 'inline', marginRight: 4 }} />
            Side-by-Side Comparison
          </button>
          <button
            className={`tab-btn ${activeTab === 'analysis' ? 'active' : ''}`}
            onClick={() => setActiveTab('analysis')}
            role="tab"
            aria-selected={activeTab === 'analysis'}
          >
            <Info size={11} style={{ display: 'inline', marginRight: 4 }} />
            Analysis ({result.analysisItems.length})
          </button>
        </div>

        <div className="results-actions">
          <button
            className={`copy-btn ${isCopied ? 'copied' : ''}`}
            onClick={onCopy}
            title="Copy optimized prompt to clipboard"
            aria-label="Copy optimized prompt"
          >
            {isCopied ? <Check size={11} /> : <Copy size={11} />}
            <span>{isCopied ? 'Copied' : 'Copy Prompt'}</span>
          </button>

          <button
            className="copy-btn"
            style={{ opacity: 0.6, cursor: 'not-allowed' }}
            disabled
            title="Direct replacement in ChatGPT/Claude/Gemini available in Phase 4"
          >
            <ExternalLink size={11} />
            <span>Replace in Chat (Phase 4)</span>
          </button>
        </div>
      </div>

      <div className="results-content-pane">
        {activeTab === 'output' && (
          <div className="optimized-prompt-text">
            {result.optimizedPrompt}
          </div>
        )}

        {activeTab === 'compare' && (
          <div className="diff-grid">
            <div className="diff-column">
              <div className="diff-col-header">
                <span>Original Prompt</span>
                <span>~{result.metrics.originalTokens} tokens</span>
              </div>
              <div className="diff-text">{result.originalPrompt}</div>
            </div>

            <div className="diff-column" style={{ borderColor: 'var(--border-medium)' }}>
              <div className="diff-col-header" style={{ color: '#60a5fa' }}>
                <span>Optimized Prompt</span>
                <span style={{ color: 'var(--status-success)' }}>
                  ~{result.metrics.optimizedTokens} tokens (-{result.metrics.reductionPercentage}%)
                </span>
              </div>
              <div className="diff-text">{result.optimizedPrompt}</div>
            </div>
          </div>
        )}

        {activeTab === 'analysis' && (
          <div className="analysis-list">
            <div className="analysis-item" style={{ background: '#111927' }}>
              <ShieldCheck size={14} style={{ color: '#60a5fa', marginTop: 2, flexShrink: 0 }} />
              <div className="analysis-body">
                <span className="analysis-title">Optimization Strategy: {result.mode.toUpperCase()}</span>
                <span className="analysis-desc">{result.summaryExplanation}</span>
              </div>
            </div>

            {result.geminiConfidence !== undefined && (
              <div className="analysis-item">
                <Info size={13} style={{ color: '#60a5fa', marginTop: 2, flexShrink: 0 }} />
                <div className="analysis-body">
                  <span className="analysis-title" style={{ fontSize: 11 }}>Gemini Model Confidence</span>
                  <span className="analysis-desc">{result.geminiConfidence}% self-assessed preservation certainty</span>
                </div>
              </div>
            )}

            {result.behaviorPreservation.preservedAspects.map((aspect, idx) => (
              <div key={`pres-${idx}`} className="analysis-item">
                <Check size={13} style={{ color: 'var(--status-success)', marginTop: 2, flexShrink: 0 }} />
                <div className="analysis-body">
                  <span className="analysis-title" style={{ fontSize: 11 }}>Behavior Preserved</span>
                  <span className="analysis-desc">{aspect}</span>
                </div>
              </div>
            ))}

            {result.behaviorPreservation.potentialDriftAreas.map((drift, idx) => (
              <div key={`drift-${idx}`} className="analysis-item" style={{ borderColor: 'var(--status-warning-border)' }}>
                <AlertCircle size={13} style={{ color: 'var(--status-warning)', marginTop: 2, flexShrink: 0 }} />
                <div className="analysis-body">
                  <span className="analysis-title" style={{ color: 'var(--status-warning)' }}>Potential Drift Caution</span>
                  <span className="analysis-desc">{drift}</span>
                </div>
              </div>
            ))}

            {result.analysisItems.map((item, idx) => (
              <div key={`item-${idx}`} className="analysis-item">
                <div className="analysis-body">
                  <span className="analysis-title">{item.title}</span>
                  <span className="analysis-desc">{item.description}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="behavior-disclaimer">
        <Info size={13} className="disclaimer-icon" />
        <div>
          <strong>Behavior Preservation {result.behaviorPreservation.score}/100: </strong>
          {result.behaviorPreservation.confidenceDisclaimer}
        </div>
      </div>
    </div>
  );
};
