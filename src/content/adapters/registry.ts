import { BrowserAdapter } from '../types';
import { defaultChatGPTAdapter } from './chatgpt-adapter';
import { defaultClaudeAdapter } from './claude-adapter';
import { defaultGeminiAdapter } from './gemini-adapter';

export class AdapterRegistry {
  private adapters: BrowserAdapter[] = [];

  constructor() {
    this.register(defaultChatGPTAdapter);
    this.register(defaultClaudeAdapter);
    this.register(defaultGeminiAdapter);
  }

  register(adapter: BrowserAdapter): void {
    const existingIndex = this.adapters.findIndex((a) => a.id === adapter.id);
    if (existingIndex >= 0) {
      this.adapters[existingIndex] = adapter;
    } else {
      this.adapters.push(adapter);
    }
  }

  getAdapterForUrl(url: string): BrowserAdapter | null {
    if (!url) return null;
    return this.adapters.find((adapter) => adapter.matches(url)) || null;
  }

  getActiveAdapter(): BrowserAdapter | null {
    if (typeof window === 'undefined') return null;
    return this.getAdapterForUrl(window.location.href);
  }

  getAllAdapters(): BrowserAdapter[] {
    return [...this.adapters];
  }
}

export const defaultAdapterRegistry = new AdapterRegistry();
