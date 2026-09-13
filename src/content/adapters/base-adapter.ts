import { BrowserAdapter, SupportedSiteId } from '../types';
import { defaultInputController, InputController } from '../dom/input-controller';

/**
 * Abstract Base Adapter implementing the core BrowserAdapter contract.
 * Subclasses provide site-specific selectors, domain matchers, and custom normalization.
 */
export abstract class BaseAdapter implements BrowserAdapter {
  abstract readonly id: SupportedSiteId;
  abstract readonly name: string;
  abstract readonly selectors: string[];

  constructor(protected controller: InputController = defaultInputController) {}

  abstract matches(url: string): boolean;

  /**
   * Discovers the current prompt input candidate in the DOM.
   */
  findPromptInput(): HTMLElement | null {
    return this.controller.findCandidate(this.selectors);
  }

  /**
   * Reads and extracts the prompt from the active composer.
   */
  readPrompt(): string {
    const input = this.findPromptInput();
    return this.controller.read(input);
  }

  /**
   * Replaces the composer content with the optimized prompt.
   * Never clicks send or submits automatically.
   */
  replacePrompt(newPrompt: string): boolean {
    const input = this.findPromptInput();
    if (!input) {
      console.warn(`[PromptLite] Cannot replace prompt: No composer found for ${this.name}.`);
      return false;
    }
    return this.controller.replace(input, newPrompt);
  }

  /**
   * Returns true if the composer is currently present and editable in the page.
   */
  isReady(): boolean {
    return this.findPromptInput() !== null;
  }
}
