import { ContentScriptMessage, ContentScriptResponse, SiteStatus } from '../../content/types';

/**
 * TabService coordinates communication between the PromptLite Popup UI
 * and the active browser tab's content script.
 */
export class TabService {
  /**
   * Retrieves the currently active browser tab in the current window.
   */
  async getActiveTab(): Promise<chrome.tabs.Tab | null> {
    if (typeof chrome === 'undefined' || !chrome.tabs?.query) {
      return null;
    }

    try {
      const tabs = await new Promise<chrome.tabs.Tab[]>((resolve) => {
        chrome.tabs.query({ active: true, currentWindow: true }, (result) => {
          resolve(result || []);
        });
      });

      return tabs[0] || null;
    } catch (err) {
      console.warn('[PromptLite] Failed to query active tab:', err);
      return null;
    }
  }

  /**
   * Queries the active tab to check if it is a supported AI site and whether
   * a composer with prompt text is present.
   */
  async getSiteStatus(): Promise<SiteStatus> {
    const tab = await this.getActiveTab();
    if (!tab?.id) {
      return { isSupported: false, hasComposer: false, hasPrompt: false, promptLength: 0 };
    }

    try {
      const response = await this.sendMessageToTab<SiteStatus>(tab.id, {
        type: 'GET_SITE_STATUS',
      });

      if (response && response.success) {
        return response.data;
      }
    } catch {
      // Content script not present on this tab (e.g. standard web page or extension settings)
    }

    return { isSupported: false, hasComposer: false, hasPrompt: false, promptLength: 0 };
  }

  /**
   * Fetches the draft prompt currently written in the website composer.
   */
  async getCurrentPrompt(): Promise<{ success: boolean; prompt: string; error?: string }> {
    const tab = await this.getActiveTab();
    if (!tab?.id) {
      return { success: false, prompt: '', error: 'No active tab found.' };
    }

    try {
      const response = await this.sendMessageToTab<{ prompt: string }>(tab.id, {
        type: 'GET_CURRENT_PROMPT',
      });

      if (response.success && response.data) {
        return { success: true, prompt: response.data.prompt };
      }
      return {
        success: false,
        prompt: '',
        error: response.success ? 'No prompt found.' : (response as any).error || 'Failed to read prompt.',
      };
    } catch (err) {
      return {
        success: false,
        prompt: '',
        error: 'PromptLite is not connected to this tab.',
      };
    }
  }

  /**
   * Replaces the prompt in the active website composer with the optimized prompt.
   * Never triggers send or clicks buttons automatically.
   */
  async replacePromptInChat(
    optimizedPrompt: string
  ): Promise<{ success: boolean; error?: string }> {
    const tab = await this.getActiveTab();
    if (!tab?.id) {
      return { success: false, error: 'No active tab found.' };
    }

    try {
      const response = await this.sendMessageToTab<{ replaced: boolean }>(tab.id, {
        type: 'REPLACE_PROMPT',
        payload: { prompt: optimizedPrompt },
      });

      if (response.success) {
        return { success: true };
      }
      return {
        success: false,
        error: (response as any).error || 'Could not replace prompt in composer.',
      };
    } catch (err) {
      return {
        success: false,
        error: 'Connection to website lost. Please refresh the page and try again.',
      };
    }
  }

  private sendMessageToTab<T>(
    tabId: number,
    message: ContentScriptMessage
  ): Promise<ContentScriptResponse<T>> {
    return new Promise((resolve) => {
      chrome.tabs.sendMessage(tabId, message, (response) => {
        if (chrome.runtime.lastError) {
          resolve({
            success: false,
            error: chrome.runtime.lastError.message || 'Content script connection error.',
          });
        } else {
          resolve(response);
        }
      });
    });
  }
}

export const defaultTabService = new TabService();
