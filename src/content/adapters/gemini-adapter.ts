import { BaseAdapter } from './base-adapter';
import { SupportedSiteId } from '../types';
import { detectSite } from '../detection/site-detector';

export class GeminiAdapter extends BaseAdapter {
  readonly id: SupportedSiteId = 'gemini';
  readonly name = 'Gemini';

  readonly selectors: string[] = [
    // Quill editor and custom rich-textarea in Gemini web app
    'div.ql-editor[contenteditable="true"]',
    'rich-textarea div[contenteditable="true"]',
    'div[role="textbox"][contenteditable="true"]',
    'div[contenteditable="true"][aria-label*="prompt" i]',
    'div[contenteditable="true"][aria-label*="Ask Gemini" i]',
    'div[contenteditable="true"][data-placeholder*="Ask" i]',
    'rich-textarea textarea',
    'textarea[aria-label*="prompt" i]',
    'textarea',
  ];

  matches(url: string): boolean {
    return detectSite(url) === 'gemini';
  }
}

export const defaultGeminiAdapter = new GeminiAdapter();
