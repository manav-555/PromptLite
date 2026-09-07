import { describe, it, expect } from 'vitest';
import { estimateTokens } from '../../src/core/tokenizer/index.js';
import { defaultPricingEngine } from '../../src/core/pricing/sample-pricing.js';
import fs from 'fs';
import path from 'path';

describe('Phase 1 Calculation Invariance & Frontend Contract', () => {
  it('preserves Phase 1 local token estimation accuracy', () => {
    const emptyEst = estimateTokens('');
    expect(emptyEst.tokens).toBe(0);
    expect(emptyEst.isEstimate).toBe(true);

    const testText = 'Please review this code for performance bottlenecks.';
    const est = estimateTokens(testText);
    expect(est.tokens).toBeGreaterThan(5);
    expect(est.tokens).toBeLessThan(25);
    expect(est.characters).toBe(testText.length);
    expect(est.words).toBe(7);
  });

  it('preserves Phase 1 cost calculation formulas', () => {
    // 165 tokens to 112 tokens on GPT-4o sample ($2.50 / 1M tokens)
    const cost = defaultPricingEngine.calculateCostEstimate('gpt-4o-sample', 165, 112);

    expect(cost.savingsPerRun).toBeCloseTo(0.0001325, 6);
    expect(cost.savingsPer1kRuns).toBeCloseTo(0.1325, 4);
    expect(cost.isEstimateNotice).toContain('Estimated demo reference');
  });

  it('confirms the frontend never contains or imports GEMINI_API_KEY', () => {
    const srcDir = path.resolve(__dirname, '../../src');

    function searchDir(dir: string): string[] {
      let results: string[] = [];
      const list = fs.readdirSync(dir);
      for (const file of list) {
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);
        if (stat && stat.isDirectory()) {
          results = results.concat(searchDir(fullPath));
        } else if (file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.html')) {
          results.push(fullPath);
        }
      }
      return results;
    }

    const frontendFiles = searchDir(srcDir);
    expect(frontendFiles.length).toBeGreaterThan(0);

    for (const filePath of frontendFiles) {
      const content = fs.readFileSync(filePath, 'utf-8');
      expect(content).not.toContain('GEMINI_API_KEY');
      expect(content).not.toContain('process.env');
    }
  });

  it('confirms frontend optimizer engine payload sends ONLY originalPrompt and mode', () => {
    const geminiEnginePath = path.resolve(__dirname, '../../src/core/optimizer/gemini-engine.ts');
    const content = fs.readFileSync(geminiEnginePath, 'utf-8');

    // Verify it sends originalPrompt and mode
    expect(content).toContain('originalPrompt: trimmed');
    expect(content).toContain('mode');

    // Verify it does NOT send model
    expect(content).not.toContain('model:');
    expect(content).not.toContain('targetModelId');
  });
});
