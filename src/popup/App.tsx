import React, { useState, useEffect, useMemo } from 'react';
import { OptimizationMode, OptimizationResult } from '../types/prompt';
import { estimateTokens } from '../core/tokenizer';
import { getOptimizerEngine } from '../core/optimizer';
import { loadPreferences, savePreferences } from '../core/storage/chrome-storage';
import { Header } from '../components/Header';
import { PromptEditor } from '../components/PromptEditor';
import { ModeSelector } from '../components/ModeSelector';
import { MetricsBar } from '../components/MetricsBar';
import { ResultsViewer } from '../components/ResultsViewer';
import { defaultTabService } from '../core/browser/tab-service';
import { SiteStatus } from '../content/types';
import { Sparkles, Check, AlertCircle } from 'lucide-react';

export const App: React.FC = () => {
  const [prompt, setPrompt] = useState<string>('');
  const [mode, setMode] = useState<OptimizationMode>('balanced');
  const [isOptimizing, setIsOptimizing] = useState<boolean>(false);
  const [result, setResult] = useState<OptimizationResult | null>(null);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Phase 4 Browser Integration State
  const [siteStatus, setSiteStatus] = useState<SiteStatus | null>(null);
  const [detectedPrompt, setDetectedPrompt] = useState<string | null>(null);
  const [isReplacingInChat, setIsReplacingInChat] = useState<boolean>(false);
  const [replacedInChat, setReplacedInChat] = useState<boolean>(false);

  // Load user preferences and detect active tab site on mount
  useEffect(() => {
    loadPreferences().then((prefs) => {
      if (prefs.defaultMode) setMode(prefs.defaultMode);
    });

    defaultTabService.getSiteStatus().then((status) => {
      setSiteStatus(status);
      if (status.isSupported && status.hasPrompt) {
        defaultTabService.getCurrentPrompt().then((res) => {
          if (res.success && res.prompt.trim()) {
            setDetectedPrompt(res.prompt);
          }
        });
      }
    });
  }, []);

  // Compute live token estimation whenever prompt text changes
  const tokenEstimate = useMemo(() => {
    return estimateTokens(prompt);
  }, [prompt]);

  // Handle Mode Change
  const handleModeChange = (newMode: OptimizationMode) => {
    setMode(newMode);
    savePreferences({ defaultMode: newMode });
  };

  // Run Optimization
  const handleOptimize = async () => {
    const trimmed = prompt.trim();
    if (!trimmed) {
      setErrorMessage('Please enter or paste a prompt to optimize.');
      return;
    }

    setErrorMessage(null);
    setIsOptimizing(true);

    try {
      const engine = getOptimizerEngine();
      // Frontend sends ONLY prompt and mode (model is managed exclusively by backend)
      const optResult = await engine.optimize({
        prompt: trimmed,
        mode,
      });
      setResult(optResult);
      showToast('Optimization complete');
    } catch (err: unknown) {
      console.error('[PromptLite] Optimization failed:', err);
      const msg = err instanceof Error ? err.message : 'Optimization encountered an error. Please try again.';
      setErrorMessage(msg);
    } finally {
      setIsOptimizing(false);
    }
  };

  // Handle Copy
  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.optimizedPrompt);
      setIsCopied(true);
      showToast('Optimized prompt copied to clipboard');
      setTimeout(() => setIsCopied(false), 2200);
    } catch (err) {
      console.error('[PromptLite] Clipboard copy failed:', err);
      showToast('Failed to copy to clipboard');
    }
  };

  // Toast Helper
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2400);
  };

  // Phase 4 Browser Integration: Import prompt from website composer
  const handleImportPrompt = () => {
    if (detectedPrompt) {
      setPrompt(detectedPrompt);
      showToast(`Imported prompt from ${siteStatus?.siteName || 'page'}`);
    }
  };

  // Phase 4 Browser Integration: Replace prompt in active website composer
  const handleReplaceInChat = async () => {
    if (!result || !siteStatus?.isSupported) return;
    setIsReplacingInChat(true);
    setErrorMessage(null);

    try {
      const res = await defaultTabService.replacePromptInChat(result.optimizedPrompt);
      if (res.success) {
        setReplacedInChat(true);
        showToast(`Prompt replaced in ${siteStatus.siteName}!`);
        setTimeout(() => setReplacedInChat(false), 3000);
      } else {
        setErrorMessage(res.error || 'Failed to replace prompt in website composer.');
      }
    } catch (err) {
      setErrorMessage('Connection error while replacing prompt in page.');
    } finally {
      setIsReplacingInChat(false);
    }
  };

  // Reset
  const handleReset = () => {
    setPrompt('');
    setResult(null);
    setErrorMessage(null);
  };

  return (
    <div className="app-container">
      {/* 1. Header with Phase 4 status & server model indicator */}
      <Header
        onReset={handleReset}
        canReset={prompt.length > 0 || result !== null}
        siteStatus={siteStatus}
      />

      {/* 2. Prompt Editor with Live Token Estimation & Draft Import */}
      <PromptEditor
        prompt={prompt}
        onChange={(val) => {
          setPrompt(val);
          if (errorMessage) setErrorMessage(null);
        }}
        tokenEstimate={tokenEstimate}
        onOptimize={handleOptimize}
        isLoading={isOptimizing}
        detectedPrompt={detectedPrompt}
        detectedSiteName={siteStatus?.siteName}
        onImportPrompt={handleImportPrompt}
      />

      {/* Error Notice if any */}
      {errorMessage && (
        <div className="mode-guidance-banner warning">
          <AlertCircle size={13} style={{ flexShrink: 0 }} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 3. Optimization Mode Selector */}
      <ModeSelector
        selectedMode={mode}
        onSelectMode={handleModeChange}
        disabled={isOptimizing}
      />

      {/* 4. Action Trigger Button */}
      <div className="action-bar">
        <button
          className="btn-primary"
          onClick={handleOptimize}
          disabled={isOptimizing || prompt.trim().length === 0}
          aria-label="Optimize Prompt"
        >
          {isOptimizing ? (
            <>
              <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
              <span>Analyzing & Optimizing...</span>
            </>
          ) : (
            <>
              <Sparkles size={13} />
              <span>Optimize Prompt ({mode.toUpperCase()})</span>
            </>
          )}
        </button>
      </div>

      {/* 5. Loading State Indicator */}
      {isOptimizing && (
        <div className="loading-state">
          <div className="spinner" />
          <span className="loading-text">
            Analyzing structure, calculating token reduction, and evaluating behavior preservation...
          </span>
        </div>
      )}

      {/* 6. Results Panel */}
      {result && !isOptimizing && (
        <div className="results-container">
          {/* Metrics HUD */}
          <MetricsBar
            metrics={result.metrics}
            preservation={result.behaviorPreservation}
            costEstimate={result.costEstimate}
            costAnalysis={result.costAnalysis}
          />

          {/* Results Viewer with Tabs, Copy & Replace in Chat */}
          <ResultsViewer
            result={result}
            onCopy={handleCopy}
            isCopied={isCopied}
            canReplaceInChat={Boolean(siteStatus?.isSupported && siteStatus?.hasComposer)}
            isReplacingInChat={isReplacingInChat}
            replacedInChat={replacedInChat}
            targetSiteName={siteStatus?.siteName}
            onReplaceInChat={handleReplaceInChat}
          />
        </div>
      )}

      {/* Toast Notice */}
      {toastMessage && (
        <div className="toast-notice">
          <Check size={12} style={{ color: 'var(--status-success)' }} />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
