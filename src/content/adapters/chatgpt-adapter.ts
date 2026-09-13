import { BaseAdapter } from './base-adapter';
import { SupportedSiteId } from '../types';
import { detectSite } from '../detection/site-detector';

export class ChatGPTAdapter extends BaseAdapter {
  readonly id: SupportedSiteId = 'chatgpt';
  readonly name = 'ChatGPT';

  readonly selectors: string[] = [
    // Standard ChatGPT main prompt textarea
    '#prompt-textarea',
    // Root composer textarea attribute
    'textarea[data-id="root"]',
    // Contenteditable variant used in recent ChatGPT web updates
    'div[contenteditable="true"]#prompt-textarea',
    'div[contenteditable="true"][data-placeholder*="Ask" i]',
    'div[contenteditable="true"][data-placeholder*="Message" i]',
    // Safe form/main fallbacks
    'form textarea[tabindex="0"]',
    'main form textarea',
    'div[role="textbox"][contenteditable="true"]',
    'textarea',
  ];

  matches(url: string): boolean {
    return detectSite(url) === 'chatgpt';
  }
}

export const defaultChatGPTAdapter = new ChatGPTAdapter();
