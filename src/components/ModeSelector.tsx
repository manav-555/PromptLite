import React from 'react';
import { OptimizationMode, ModeInfo } from '../types/prompt';
import { ShieldCheck, Scale, Zap, AlertTriangle } from 'lucide-react';

interface ModeSelectorProps {
  selectedMode: OptimizationMode;
  onSelectMode: (mode: OptimizationMode) => void;
  disabled?: boolean;
}

const MODES: ModeInfo[] = [
  {
    id: 'safe',
    name: 'Safe',
    tagline: 'Conservative',
    description: 'Trims filler & conversational noise. 100% preserves instructions & structure.',
    riskLevel: 'low',
    expectedPreservation: '~98% Score',
  },
  {
    id: 'balanced',
    name: 'Balanced',
    tagline: 'Recommended',
    description: 'Consolidates redundant constraints & tightens formatting. High preservation.',
    riskLevel: 'moderate',
    expectedPreservation: '~94% Score',
  },
  {
    id: 'aggressive',
    name: 'Aggressive',
    tagline: 'Max Compression',
    description: 'Reduces to terse imperative rules. High token savings, test nuance.',
    riskLevel: 'high',
    expectedPreservation: '~83% Score',
  },
];

export const ModeSelector: React.FC<ModeSelectorProps> = ({
  selectedMode,
  onSelectMode,
  disabled,
}) => {

  return (
    <div className="mode-section">
      <div className="mode-selector" role="radiogroup" aria-label="Optimization Mode">
        {MODES.map((mode) => {
          const isSelected = selectedMode === mode.id;
          return (
            <div
              key={mode.id}
              className={`mode-card ${isSelected ? 'active' : ''}`}
              onClick={() => !disabled && onSelectMode(mode.id)}
              role="radio"
              aria-checked={isSelected}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  !disabled && onSelectMode(mode.id);
                }
              }}
            >
              <div className="mode-card-header">
                <span className="mode-name" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  {mode.id === 'safe' && <ShieldCheck size={12} style={{ color: 'var(--status-success)' }} />}
                  {mode.id === 'balanced' && <Scale size={12} style={{ color: '#60a5fa' }} />}
                  {mode.id === 'aggressive' && <Zap size={12} style={{ color: 'var(--status-warning)' }} />}
                  {mode.name}
                </span>

                {mode.id === 'balanced' ? (
                  <span className="default-pill">DEFAULT</span>
                ) : (
                  <span className={`risk-pill ${mode.riskLevel}`}>
                    {mode.riskLevel.toUpperCase()}
                  </span>
                )}
              </div>
              <div className="mode-desc">{mode.description}</div>
            </div>
          );
        })}
      </div>

      {selectedMode === 'aggressive' ? (
        <div className="mode-guidance-banner warning">
          <AlertTriangle size={13} style={{ flexShrink: 0 }} />
          <span>
            <strong>Aggressive Mode:</strong> Maximizes compression. Illustrative examples and background framing will be condensed.
          </span>
        </div>
      ) : (
        <div className="mode-guidance-banner">
          <span style={{ color: '#60a5fa', fontWeight: 600 }}>Objective:</span>
          <span>Minimize unnecessary tokens while strictly maximizing behavioral equivalence.</span>
        </div>
      )}
    </div>
  );
};
