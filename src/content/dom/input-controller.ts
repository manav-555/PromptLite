import { extractElementText, isEditableElement, setElementValue } from './element-utils';

/**
 * Controller providing robust discovery, extraction, and replacement of prompt inputs.
 */
export class InputController {
  /**
   * Evaluates a prioritized list of CSS selector candidates and returns
   * the first matching, currently editable element in the DOM.
   */
  findCandidate(selectors: string[]): HTMLElement | null {
    if (typeof document === 'undefined') return null;

    for (const selector of selectors) {
      try {
        const elements = document.querySelectorAll(selector);
        for (let i = 0; i < elements.length; i++) {
          const el = elements[i];
          if (isEditableElement(el) && this.isVisible(el)) {
            return el;
          }
        }
      } catch (err) {
        console.warn(`[PromptLite] Invalid selector '${selector}':`, err);
      }
    }

    return null;
  }

  /**
   * Reads the current text from the specified prompt element.
   */
  read(el: HTMLElement | null): string {
    if (!el) return '';
    return extractElementText(el).trim();
  }

  /**
   * Replaces the content of the prompt element with newText.
   * Returns true on success, false if the element could not be updated.
   */
  replace(el: HTMLElement | null, newText: string): boolean {
    if (!el) return false;
    return setElementValue(el, newText);
  }

  /**
   * Checks if an element is rendered and visible in the layout.
   */
  private isVisible(el: HTMLElement): boolean {
    if (!el.isConnected) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }
}

export const defaultInputController = new InputController();
