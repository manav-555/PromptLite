/**
 * DOM and Element Utilities for PromptLite Browser Integration.
 * Provides resilient text extraction and framework-aware value replacement.
 */

export function isEditableElement(el: Element | null): el is HTMLElement {
  if (!el || !(el instanceof HTMLElement)) return false;

  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    return !el.disabled && !el.readOnly;
  }

  const isContentEditable =
    el.isContentEditable ||
    el.getAttribute('contenteditable') === 'true' ||
    el.getAttribute('contenteditable') === '';

  const role = el.getAttribute('role');
  return isContentEditable || role === 'textbox';
}

/**
 * Extracts prompt text cleanly from textarea or contenteditable containers,
 * preserving multiline structure.
 */
export function extractElementText(el: HTMLElement | null): string {
  if (!el) return '';

  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    return el.value || '';
  }

  // Handle contenteditable elements (ProseMirror, Quill, Draft.js, custom)
  if (el.isContentEditable || el.getAttribute('contenteditable') === 'true') {
    // Clone node to safely inspect and transform structure without altering page DOM
    const clone = el.cloneNode(true) as HTMLElement;

    // Replace linebreaks with newline indicators
    const breaks = clone.querySelectorAll('br');
    breaks.forEach((br) => br.replaceWith('\n'));

    // Replace block elements (div, p) with newline suffixes
    const blocks = clone.querySelectorAll('p, div');
    blocks.forEach((block) => {
      block.after('\n');
    });

    const text = clone.innerText || clone.textContent || '';
    // Normalize consecutive newlines (> 2 into 2)
    return text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n');
  }

  return el.innerText || el.textContent || '';
}

/**
 * Replaces value of an input or contenteditable element, triggering
 * native property setters and synthetic InputEvents so frameworks (React, ProseMirror, Quill)
 * accept the new text without corrupting state.
 */
export function setElementValue(el: HTMLElement, newText: string): boolean {
  if (!el) return false;

  try {
    el.focus();

    if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
      // 1. Textarea / Input with native setter bypass
      const proto =
        el instanceof HTMLTextAreaElement
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype;

      const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (nativeSetter) {
        nativeSetter.call(el, newText);
      } else {
        el.value = newText;
      }

      dispatchInputEvents(el, newText);
      return true;
    }

    // 2. Contenteditable Element
    if (el.isContentEditable || el.getAttribute('contenteditable') === 'true') {
      // Attempt standard selection + execCommand first (most compatible with ProseMirror/Quill)
      let execSucceeded = false;
      try {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(el);
        selection?.removeAllRanges();
        selection?.addRange(range);

        execSucceeded = document.execCommand('insertText', false, newText);
      } catch {
        execSucceeded = false;
      }

      // If execCommand failed or didn't update inner text, apply structured DOM fallback
      if (!execSucceeded || extractElementText(el).trim() !== newText.trim()) {
        el.innerHTML = '';
        const lines = newText.split('\n');
        lines.forEach((line, index) => {
          const p = document.createElement('p');
          if (line.trim() === '') {
            p.appendChild(document.createElement('br'));
          } else {
            p.textContent = line;
          }
          el.appendChild(p);
          if (index < lines.length - 1 && lines.length === 1) {
            // single line fallback
          }
        });
      }

      dispatchInputEvents(el, newText);
      return true;
    }

    return false;
  } catch (err) {
    console.error('[PromptLite] Failed to set element value:', err);
    return false;
  }
}

/**
 * Dispatches standard InputEvent and Event instances mimicking real user typing.
 */
export function dispatchInputEvents(el: HTMLElement, value: string): void {
  try {
    // InputEvent with inputType insertReplacementText
    const inputEvent = new InputEvent('input', {
      bubbles: true,
      cancelable: true,
      composed: true,
      inputType: 'insertReplacementText',
      data: value,
    });
    el.dispatchEvent(inputEvent);

    // Change event
    const changeEvent = new Event('change', {
      bubbles: true,
      cancelable: true,
    });
    el.dispatchEvent(changeEvent);

    // Key events for frameworks listening to typing
    el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'End' }));
    el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: 'End' }));
  } catch (err) {
    console.warn('[PromptLite] Event dispatch warning:', err);
  }
}
