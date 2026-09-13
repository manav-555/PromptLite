import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { detectSite } from '../../src/content/detection/site-detector.js';
import { defaultAdapterRegistry, AdapterRegistry } from '../../src/content/adapters/registry.js';
import { ChatGPTAdapter } from '../../src/content/adapters/chatgpt-adapter.js';
import { ClaudeAdapter } from '../../src/content/adapters/claude-adapter.js';
import { GeminiAdapter } from '../../src/content/adapters/gemini-adapter.js';
import {
  extractElementText,
  isEditableElement,
  setElementValue,
} from '../../src/content/dom/element-utils.js';
import { InputController } from '../../src/content/dom/input-controller.js';
import fs from 'fs';
import path from 'path';

// Minimal Node-compatible DOM mocks for testing browser DOM utilities
class MockDOMElement {
  value: string = '';
  innerText: string = '';
  textContent: string = '';
  innerHTML: string = '';
  disabled: boolean = false;
  readOnly: boolean = false;
  isContentEditable: boolean = false;
  isConnected: boolean = true;
  id: string = '';
  tagName: string = 'DIV';
  attributes: Record<string, string> = {};
  children: MockDOMElement[] = [];
  eventListeners: Record<string, ((ev: any) => void)[]> = {};

  getAttribute(name: string): string | null {
    return this.attributes[name] || null;
  }

  setAttribute(name: string, val: string): void {
    this.attributes[name] = val;
    if (name === 'contenteditable' && val === 'true') {
      this.isContentEditable = true;
    }
  }

  addEventListener(type: string, fn: (ev: any) => void): void {
    this.eventListeners[type] = this.eventListeners[type] || [];
    this.eventListeners[type].push(fn);
  }

  dispatchEvent(event: any): boolean {
    const handlers = this.eventListeners[event?.type] || [];
    handlers.forEach((fn) => fn(event));
    return true;
  }

  focus(): void {}

  getBoundingClientRect(): any {
    return { width: 500, height: 100, top: 0, left: 0, bottom: 100, right: 500, x: 0, y: 0 };
  }

  querySelectorAll(_selector: string): any[] {
    return [];
  }

  cloneNode(_deep?: boolean): MockDOMElement {
    const copy = new MockDOMElement();
    copy.value = this.value;
    copy.innerText = this.innerText;
    copy.textContent = this.textContent;
    copy.innerHTML = this.innerHTML;
    copy.isContentEditable = this.isContentEditable;
    copy.attributes = { ...this.attributes };
    return copy;
  }

  appendChild(child: any): any {
    this.children.push(child);
    this.textContent = (this.textContent || '') + (child.textContent || '');
    return child;
  }

  removeChild(child: any): void {
    this.children = this.children.filter((c) => c !== child);
  }
}

class MockHTMLTextAreaElement extends MockDOMElement {
  constructor() {
    super();
    this.tagName = 'TEXTAREA';
  }
}

class MockHTMLInputElement extends MockDOMElement {
  constructor() {
    super();
    this.tagName = 'INPUT';
  }
}

describe('Phase 4 Browser Integration Architecture', () => {
  beforeAll(() => {
    // Install mock browser environment into global scope for Node test runner
    (globalThis as any).HTMLElement = MockDOMElement;
    (globalThis as any).HTMLTextAreaElement = MockHTMLTextAreaElement;
    (globalThis as any).HTMLInputElement = MockHTMLInputElement;
    (globalThis as any).InputEvent = class {
      constructor(public type: string, public init?: any) {}
    };
    (globalThis as any).KeyboardEvent = class {
      constructor(public type: string, public init?: any) {}
    };
    (globalThis as any).Event = class {
      constructor(public type: string, public init?: any) {}
    };
    (globalThis as any).document = {
      createElement: (tag: string) => {
        const lower = tag.toLowerCase();
        if (lower === 'textarea') return new MockHTMLTextAreaElement();
        if (lower === 'input') return new MockHTMLInputElement();
        const el = new MockDOMElement();
        el.tagName = tag.toUpperCase();
        return el;
      },
      body: new MockDOMElement(),
      querySelectorAll: (_sel: string) => [],
      createRange: () => ({ selectNodeContents: () => {} }),
      execCommand: () => false,
    };
    (globalThis as any).window = {
      location: { href: 'https://chatgpt.com/' },
      getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' }),
      getSelection: () => ({ removeAllRanges: () => {}, addRange: () => {} }),
      HTMLTextAreaElement: MockHTMLTextAreaElement,
      HTMLInputElement: MockHTMLInputElement,
    };
  });

  afterAll(() => {
    delete (globalThis as any).HTMLElement;
    delete (globalThis as any).HTMLTextAreaElement;
    delete (globalThis as any).HTMLInputElement;
    delete (globalThis as any).document;
    delete (globalThis as any).window;
  });

  describe('1. Site Detection', () => {
    it('accurately detects ChatGPT domains and subpaths', () => {
      expect(detectSite('https://chatgpt.com/')).toBe('chatgpt');
      expect(detectSite('https://chatgpt.com/c/6789-abcd-ef01')).toBe('chatgpt');
      expect(detectSite('https://chat.openai.com/')).toBe('chatgpt');
      expect(detectSite('https://chat.openai.com/g/g-abc123-custom-gpt')).toBe('chatgpt');
    });

    it('accurately detects Claude domains and subpaths', () => {
      expect(detectSite('https://claude.ai/')).toBe('claude');
      expect(detectSite('https://claude.ai/chat/12345-67890')).toBe('claude');
      expect(detectSite('https://claude.ai/new')).toBe('claude');
    });

    it('accurately detects Gemini domains and subpaths', () => {
      expect(detectSite('https://gemini.google.com/')).toBe('gemini');
      expect(detectSite('https://gemini.google.com/app/1a2b3c4d')).toBe('gemini');
      expect(detectSite('https://gemini.google.com/prompt')).toBe('gemini');
    });

    it('rejects unsupported domains and returns null gracefully', () => {
      expect(detectSite('https://www.google.com/search?q=prompt')).toBeNull();
      expect(detectSite('https://github.com/manav-555/PromptLite')).toBeNull();
      expect(detectSite('http://localhost:3001/api/optimize')).toBeNull();
      expect(detectSite('chrome://extensions/')).toBeNull();
      expect(detectSite('')).toBeNull();
    });
  });

  describe('2. Adapter Registry & Resolution', () => {
    const registry = new AdapterRegistry();

    it('resolves correct adapter instance for each supported platform', () => {
      const chatgpt = registry.getAdapterForUrl('https://chatgpt.com/c/test');
      expect(chatgpt).toBeInstanceOf(ChatGPTAdapter);
      expect(chatgpt?.id).toBe('chatgpt');
      expect(chatgpt?.name).toBe('ChatGPT');

      const claude = registry.getAdapterForUrl('https://claude.ai/chat/new');
      expect(claude).toBeInstanceOf(ClaudeAdapter);
      expect(claude?.id).toBe('claude');
      expect(claude?.name).toBe('Claude');

      const gemini = registry.getAdapterForUrl('https://gemini.google.com/app');
      expect(gemini).toBeInstanceOf(GeminiAdapter);
      expect(gemini?.id).toBe('gemini');
      expect(gemini?.name).toBe('Gemini');
    });

    it('returns null for unsupported URLs', () => {
      expect(registry.getAdapterForUrl('https://bing.com/chat')).toBeNull();
      expect(registry.getAdapterForUrl('https://example.com')).toBeNull();
    });

    it('registers all 3 core adapters by default', () => {
      const adapters = registry.getAllAdapters();
      expect(adapters.length).toBe(3);
      expect(adapters.map((a) => a.id)).toEqual(['chatgpt', 'claude', 'gemini']);
    });
  });

  describe('3. Selector Definition & Multi-Tier Fallbacks', () => {
    it('verifies ChatGPT adapter maintains multiple prioritized fallback selectors', () => {
      const adapter = new ChatGPTAdapter();
      expect(adapter.selectors.length).toBeGreaterThan(3);
      expect(adapter.selectors).toContain('#prompt-textarea');
      expect(adapter.selectors.some((s) => s.includes('contenteditable'))).toBe(true);
    });

    it('verifies Claude adapter maintains ProseMirror and fallback selectors', () => {
      const adapter = new ClaudeAdapter();
      expect(adapter.selectors.length).toBeGreaterThan(3);
      expect(adapter.selectors.some((s) => s.includes('ProseMirror'))).toBe(true);
      expect(adapter.selectors.some((s) => s.includes('contenteditable'))).toBe(true);
    });

    it('verifies Gemini adapter maintains rich-textarea and Quill selectors', () => {
      const adapter = new GeminiAdapter();
      expect(adapter.selectors.length).toBeGreaterThan(3);
      expect(adapter.selectors.some((s) => s.includes('ql-editor') || s.includes('rich-textarea'))).toBe(true);
    });
  });

  describe('4. DOM Reading, Extraction & Replacement Logic', () => {
    it('identifies editable elements accurately', () => {
      const textarea = document.createElement('textarea');
      expect(isEditableElement(textarea)).toBe(true);

      const disabledTextarea = document.createElement('textarea') as any;
      disabledTextarea.disabled = true;
      expect(isEditableElement(disabledTextarea)).toBe(false);

      const contenteditableDiv = document.createElement('div');
      contenteditableDiv.setAttribute('contenteditable', 'true');
      expect(isEditableElement(contenteditableDiv)).toBe(true);

      const standardDiv = document.createElement('div');
      expect(isEditableElement(standardDiv)).toBe(false);

      const nullEl = null;
      expect(isEditableElement(nullEl)).toBe(false);
    });

    it('extracts prompt text cleanly from standard textarea', () => {
      const textarea = document.createElement('textarea') as any;
      textarea.value = 'Write a Python script to parse CSV files.\nHandle edge cases safely.';
      const extracted = extractElementText(textarea);
      expect(extracted).toBe('Write a Python script to parse CSV files.\nHandle edge cases safely.');
    });

    it('extracts prompt text from contenteditable element', () => {
      const div = document.createElement('div');
      div.setAttribute('contenteditable', 'true');
      div.innerText = 'First line of instructions.\nSecond line with constraints.';

      const extracted = extractElementText(div);
      expect(extracted).toContain('First line of instructions.');
      expect(extracted).toContain('Second line with constraints.');
    });

    it('replaces textarea value and dispatches input/change events without auto-send', () => {
      const textarea = document.createElement('textarea') as any;
      textarea.value = 'Old draft prompt';

      let inputFired = false;
      let changeFired = false;
      textarea.addEventListener('input', () => { inputFired = true; });
      textarea.addEventListener('change', () => { changeFired = true; });

      const success = setElementValue(textarea, 'Optimized professional prompt');
      expect(success).toBe(true);
      expect(textarea.value).toBe('Optimized professional prompt');
      expect(inputFired).toBe(true);
      expect(changeFired).toBe(true);
    });

    it('replaces contenteditable value cleanly without throwing', () => {
      const div = document.createElement('div');
      div.setAttribute('contenteditable', 'true');
      div.innerText = 'Draft prompt';

      let inputFired = false;
      div.addEventListener('input', () => { inputFired = true; });

      const success = setElementValue(div, 'Optimized clean prompt');
      expect(success).toBe(true);
      expect(inputFired).toBe(true);
      expect(div.textContent).toContain('Optimized clean prompt');
    });
  });

  describe('5. InputController Candidate Discovery', () => {
    const controller = new InputController();

    it('discovers matching editable element from selector list', () => {
      const textarea = document.createElement('textarea') as any;
      textarea.id = 'prompt-textarea';

      // Mock querySelectorAll on document
      (document as any).querySelectorAll = (sel: string) => {
        if (sel === '#prompt-textarea' || sel === 'textarea') return [textarea];
        return [];
      };

      const found = controller.findCandidate(['#prompt-textarea', 'textarea']);
      expect(found).toBe(textarea);
    });

    it('returns null when no candidate elements match or are visible', () => {
      (document as any).querySelectorAll = () => [];
      const found = controller.findCandidate(['#nonexistent-composer-id-12345']);
      expect(found).toBeNull();
    });
  });

  describe('6. Security & Isolation Audit', () => {
    it('confirms GEMINI_API_KEY is never imported or referenced in src/content', () => {
      const contentDir = path.resolve(__dirname, '../../src/content');

      function scanDir(dir: string): string[] {
        let files: string[] = [];
        const entries = fs.readdirSync(dir);
        for (const entry of entries) {
          const fullPath = path.join(dir, entry);
          const stat = fs.statSync(fullPath);
          if (stat.isDirectory()) {
            files = files.concat(scanDir(fullPath));
          } else if (entry.endsWith('.ts') || entry.endsWith('.tsx') || entry.endsWith('.js')) {
            files.push(fullPath);
          }
        }
        return files;
      }

      const contentFiles = scanDir(contentDir);
      expect(contentFiles.length).toBeGreaterThan(0);

      for (const file of contentFiles) {
        const content = fs.readFileSync(file, 'utf-8');
        expect(content).not.toContain('GEMINI_API_KEY');
        expect(content).not.toContain('process.env');
        expect(content).not.toContain('apiKey');
      }
    });

    it('confirms manifest.json does not leak API keys and requests minimal permissions', () => {
      const manifestPath = path.resolve(__dirname, '../../public/manifest.json');
      const manifestContent = fs.readFileSync(manifestPath, 'utf-8');
      const manifest = JSON.parse(manifestContent);

      expect(manifestContent).not.toContain('GEMINI_API_KEY');
      expect(manifest.permissions).toContain('activeTab');
      expect(manifest.permissions).toContain('storage');
      expect(manifest.permissions).not.toContain('<all_urls>');
      expect(manifest.content_scripts.length).toBeGreaterThan(0);
      expect(manifest.content_scripts[0].matches).toContain('https://chatgpt.com/*');
      expect(manifest.content_scripts[0].matches).toContain('https://claude.ai/*');
      expect(manifest.content_scripts[0].matches).toContain('https://gemini.google.com/*');
    });
  });
});
