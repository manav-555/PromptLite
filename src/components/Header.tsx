import React from 'react';
import { RefreshCw } from 'lucide-react';

interface HeaderProps {
  onReset: () => void;
  canReset: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onReset,
  canReset,
}) => {
  return (
    <header className="app-header">
      <div className="brand-wrapper">
        <div className="logo-mark">PL</div>
        <div>
          <span className="brand-text">PromptLite</span>
        </div>
        <span className="phase-pill" title="Phase 2: Real Gemini Optimization Pipeline">
          Phase 2
        </span>
      </div>

      <div className="header-controls">
        <div className="model-select-wrapper" title="Active Backend Optimization Model (Managed by Server)">
          <div
            className="model-select"
            style={{
              cursor: 'default',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              paddingRight: 8,
              userSelect: 'none',
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: 'var(--status-success)',
                display: 'inline-block',
              }}
            />
            <span>gemini-3.8-flash (Server)</span>
          </div>
        </div>

        {canReset && (
          <button
            className="header-btn"
            onClick={onReset}
            title="Reset to fresh editor"
            aria-label="Reset prompt"
          >
            <RefreshCw size={11} />
            <span>Reset</span>
          </button>
        )}
      </div>
    </header>
  );
};
