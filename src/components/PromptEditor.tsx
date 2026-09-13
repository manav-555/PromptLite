import React, { useRef, useEffect } from 'react';
import { TokenEstimateResult } from '../types/tokenizer';
import { SAMPLE_PROMPTS, SamplePrompt } from '../data/sample-prompts';
import { Terminal, Trash2, Sparkles } from 'lucide-react';

interface PromptEditorProps {
  prompt: string;
  onChange: (val: string) => void;
  tokenEstimate: TokenEstimateResult;
  onOptimize: () => void;
  isLoading: boolean;
  disabled?: boolean;
  detectedPrompt?: string | null;
  detectedSiteName?: string | null;
  onImportPrompt?: () => void;
}

export const PromptEditor: React.FC<PromptEditorProps> = ({
  prompt,
  onChange,
  tokenEstimate,
  onOptimize,
  isLoading,
  disabled,
  detectedPrompt,
  detectedSiteName,
  onImportPrompt,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-focus on load
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!isLoading && prompt.trim().length > 0) {
        onOptimize();
      }
    }
  };

  const handleLoadSample = (sample: SamplePrompt) => {
    onChange(sample.content);
  };

  return (
    <div className="editor-section">
      <div className="editor-header">
        <span className="editor-title">
          <Terminal size={12} />
          <span>PROMPT INPUT</span>
        </span>
        {prompt.length > 0 && !disabled && (
          <button
            className="clear-btn"
            onClick={() => onChange('')}
            title="Clear prompt text"
            aria-label="Clear prompt"
          >
            <Trash2 size={11} />
          </button>
        )}
      </div>

      {detectedPrompt && prompt.length === 0 && (
        <div className="import-prompt-banner">
          <span>
            Draft prompt detected in <strong>{detectedSiteName || 'page'}</strong> ({detectedPrompt.length} chars)
          </span>
          <button
            className="import-prompt-btn"
            onClick={onImportPrompt}
            title="Import current prompt from website composer"
          >
            Import Prompt
          </button>
        </div>
      )}

      <textarea
        ref={textareaRef}
        className="prompt-textarea"
        placeholder="Paste or write your prompt here... (e.g. system instructions, role, constraints, few-shot examples)"
        value={prompt}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled || isLoading}
        rows={6}
        spellCheck={false}
      />

      <div className="editor-footer">
        <div className="token-pill" title={tokenEstimate.notes}>
          <span>~{tokenEstimate.tokens} tokens</span>
          <span style={{ color: 'var(--text-muted)' }}>•</span>
          <span>{tokenEstimate.characters} chars</span>
          <span style={{ color: 'var(--text-muted)' }}>•</span>
          <span>{tokenEstimate.words} words</span>
          <span className="token-est-badge">ESTIMATE</span>
        </div>

        <span className="editor-hint">
          {navigator.platform.toUpperCase().indexOf('MAC') >= 0 ? '⌘' : 'Ctrl'} + Enter
        </span>
      </div>

      {prompt.length === 0 && (
        <div className="sample-chips-row">
          <span className="sample-chip-label">
            <Sparkles size={10} style={{ display: 'inline', marginRight: 3 }} />
            Load Sample:
          </span>
          {SAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample.id}
              className="sample-chip"
              onClick={() => handleLoadSample(sample)}
              title={sample.description}
            >
              {sample.title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
