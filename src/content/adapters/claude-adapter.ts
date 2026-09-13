import { BaseAdapter } from './base-adapter';
import { SupportedSiteId } from '../types';
import { detectSite } from '../detection/site-detector';

export class ClaudeAdapter extends BaseAdapter {
  readonly id: SupportedSiteId = 'claude';
  readonly name = 'Claude';

  readonly selectors: string[] = [
    // ProseMirror rich-text editor used by Claude.ai
    'div[contenteditable="true"].ProseMirror',
    'fieldset div[contenteditable="true"]',
    'div[contenteditable="true"][data-placeholder*="Reply" i]',
    'div[contenteditable="true"][data-placeholder*="How can Claude" i]',
    'div[contenteditable="true"][data-placeholder*="Claude" i]',
    'div[role="textbox"][contenteditable="true"]',
    'div.ProseMirror',
    'fieldset textarea',
    'textarea',
  ];

  matches(url: string): boolean {
    return detectSite(url) === 'claude';
  }
}

export const defaultClaudeAdapter = new ClaudeAdapter();
