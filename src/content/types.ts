/**
 * PromptLite Browser Integration Types
 * Strongly typed contracts for adapters, site status, and content script messaging.
 * The browser layer is strictly isolated from Gemini API and pricing logic.
 */

export type SupportedSiteId = 'chatgpt' | 'claude' | 'gemini';

export interface SiteInfo {
  readonly id: SupportedSiteId;
  readonly name: string;
  readonly domains: string[];
}

export interface SiteStatus {
  isSupported: boolean;
  siteId?: SupportedSiteId;
  siteName?: string;
  hasComposer: boolean;
  hasPrompt: boolean;
  promptPreview?: string;
  promptLength: number;
}

export interface BrowserAdapter {
  readonly id: SupportedSiteId;
  readonly name: string;
  matches(url: string): boolean;
  findPromptInput(): HTMLElement | null;
  readPrompt(): string;
  replacePrompt(newPrompt: string): boolean;
  isReady(): boolean;
}

export type ContentScriptMessage =
  | { type: 'GET_SITE_STATUS' }
  | { type: 'GET_CURRENT_PROMPT' }
  | { type: 'REPLACE_PROMPT'; payload: { prompt: string } };

export type ContentScriptResponse<T = unknown> =
  | { success: true; data: T }
  | { success: false; error: string };
