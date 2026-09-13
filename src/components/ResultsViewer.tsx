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
  Coins,
} from 'lucide-react';
import { formatCurrency, formatTokens } from '../core/pricing/formatters';

interface ResultsViewerProps {
  result: OptimizationResult;
  onCopy: () => void;
  isCopied: boolean;
  onReplaceInChat?: () => void;
  canReplaceInChat?: boolean;
  isReplacingInChat?: boolean;
  replacedInChat?: boolean;
  targetSiteName?: string;
}

type TabType = 'output' | 'compare' | 'analysis';

export const ResultsViewer: React.FC<ResultsViewerProps> = ({
  result,
  onCopy,
  isCopied,
  onReplaceInChat,
  canReplaceInChat = false,
  isReplacingInChat = false,
  replacedInChat = false,
  targetSiteName,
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
            className={`copy-btn ${replacedInChat ? 'copied' : ''}`}
            style={{
              opacity: canReplaceInChat ? 1 : 0.6,
              cursor: canReplaceInChat && !isReplacingInChat ? 'pointer' : 'not-allowed',
            }}
            disabled={!canReplaceInChat || isReplacingInChat}
            onClick={onReplaceInChat}
            title={
              canReplaceInChat
                ? `Replace active prompt in ${targetSiteName || 'chat composer'} without auto-sending`
                : 'Open ChatGPT, Claude, or Gemini to enable direct replacement'
            }
            aria-label="Replace in Chat"
          >
            {isReplacingInChat ? (
              <>
                <div className="spinner" style={{ width: 10, height: 10, borderWidth: 1.5 }} />
                <span>Replacing...</span>
              </>
            ) : replacedInChat ? (
              <>
                <Check size={11} />
                <span>Replaced in {targetSiteName || 'Chat'}!</span>
              </>
            ) : (
              <>
                <ExternalLink size={11} />
                <span>Replace in {targetSiteName || 'Chat'}</span>
              </>
            )}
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

            {/* Cost Intelligence Section */}
            {result.costAnalysis && (
              <div className="cost-intel-card">
                <div className="cost-intel-header">
                  <div className="cost-intel-title-row">
                    <Coins size={13} />
                    <span>Cost Intelligence</span>
                  </div>
                  <span className="cost-intel-model-badge">
                    {result.costAnalysis.model.displayName} ({result.costAnalysis.model.provider})
                  </span>
                </div>

                <div className="cost-intel-stats-grid">
                  <div className="cost-stat-box">
                    <span className="cost-stat-label">Original Input Cost</span>
                    <span className="cost-stat-val">
                      {formatCurrency(result.costAnalysis.originalCostPerRun)}
                    </span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                      {formatTokens(result.costAnalysis.originalTokens)} tokens
                    </span>
                  </div>
                  <div className="cost-stat-box">
                    <span className="cost-stat-label">Optimized Input Cost</span>
                    <span
                      className="cost-stat-val"
                      style={{
                        color: result.costAnalysis.isNegativeSavings
                          ? 'var(--status-warning)'
                          : 'var(--status-success)',
                      }}
                    >
                      {formatCurrency(result.costAnalysis.optimizedCostPerRun)}
                    </span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                      {formatTokens(result.costAnalysis.optimizedTokens)} tokens (
                      {result.costAnalysis.isNegativeSavings
                        ? `+${Math.abs(result.metrics.reductionPercentage)}%`
                        : `-${result.metrics.reductionPercentage}%`}
                      )
                    </span>
                  </div>
                </div>

                <div>
                  <div
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      marginBottom: 4,
                    }}
                  >
                    Projected Scale Savings (Prompt Input Only)
                  </div>
                  <table className="cost-projections-table">
                    <thead>
                      <tr>
                        <th>Scale</th>
                        <th>Original</th>
                        <th>Optimized</th>
                        <th>
                          {result.costAnalysis.isNegativeSavings ? 'Cost Increase' : 'Net Savings'}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>100 runs</td>
                        <td>{formatCurrency(result.costAnalysis.originalCostPerRun * 100)}</td>
                        <td>{formatCurrency(result.costAnalysis.optimizedCostPerRun * 100)}</td>
                        <td
                          className={
                            result.costAnalysis.isNegativeSavings
                              ? 'highlight-warning'
                              : 'highlight-savings'
                          }
                        >
                          {result.costAnalysis.isNegativeSavings
                            ? `+${formatCurrency(Math.abs(result.costAnalysis.savingsFor100Runs))}`
                            : formatCurrency(result.costAnalysis.savingsFor100Runs)}
                        </td>
                      </tr>
                      <tr>
                        <td>1,000 runs</td>
                        <td>{formatCurrency(result.costAnalysis.originalCostPerRun * 1000)}</td>
                        <td>{formatCurrency(result.costAnalysis.optimizedCostPerRun * 1000)}</td>
                        <td
                          className={
                            result.costAnalysis.isNegativeSavings
                              ? 'highlight-warning'
                              : 'highlight-savings'
                          }
                        >
                          {result.costAnalysis.isNegativeSavings
                            ? `+${formatCurrency(Math.abs(result.costAnalysis.savingsFor1000Runs))}`
                            : formatCurrency(result.costAnalysis.savingsFor1000Runs)}
                        </td>
                      </tr>
                      <tr>
                        <td>10,000 runs</td>
                        <td>{formatCurrency(result.costAnalysis.originalCostPerRun * 10000)}</td>
                        <td>{formatCurrency(result.costAnalysis.optimizedCostPerRun * 10000)}</td>
                        <td
                          className={
                            result.costAnalysis.isNegativeSavings
                              ? 'highlight-warning'
                              : 'highlight-savings'
                          }
                        >
                          {result.costAnalysis.isNegativeSavings
                            ? `+${formatCurrency(Math.abs(result.costAnalysis.savingsFor10000Runs))}`
                            : formatCurrency(result.costAnalysis.savingsFor10000Runs)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="cost-intel-disclaimer">
                  * Rate: ${result.costAnalysis.model.inputPricePerMillionTokens.toFixed(2)}/1M input
                  tokens. {result.costAnalysis.model.notes || ''} PromptLite computes savings strictly
                  on prompt input tokens. Output tokens and dynamic cache hits are not modeled.
                </div>
              </div>
            )}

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
