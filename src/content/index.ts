/**
 * PromptLite Content Script Entry Point (Manifest V3)
 * Runs on ChatGPT, Claude, and Gemini tabs.
 * Coordinates DOM detection, prompt extraction, and safe replacement.
 * API keys and server logic are NEVER present in this layer.
 */

import { defaultAdapterRegistry } from './adapters/registry';
import { MutationManager } from './dom/mutation-manager';
import { ContentScriptMessage, ContentScriptResponse, SiteStatus } from './types';

// Prevent duplicate initialization if script is injected multiple times
if (!(window as any).__promptlite_content_script_loaded) {
  (window as any).__promptlite_content_script_loaded = true;

  const registry = defaultAdapterRegistry;
  const adapter = registry.getActiveAdapter();

  if (adapter) {
    console.debug(`[PromptLite] Active adapter attached: ${adapter.name}`);

    // Safe mutation observer for SPA navigation and dynamic DOM mounting
    const mutationManager = new MutationManager();
    mutationManager.start();

    // Listen for messages from popup or background coordinator
    chrome.runtime.onMessage.addListener(
      (
        message: ContentScriptMessage,
        _sender: chrome.runtime.MessageSender,
        sendResponse: (response: ContentScriptResponse<any>) => void
      ) => {
        try {
          if (!message || typeof message !== 'object' || !message.type) {
            sendResponse({ success: false, error: 'Malformed message received.' });
            return false;
          }

          if (message.type === 'GET_SITE_STATUS') {
            const currentPrompt = adapter.readPrompt();
            const hasComposer = adapter.isReady();

            const status: SiteStatus = {
              isSupported: true,
              siteId: adapter.id,
              siteName: adapter.name,
              hasComposer,
              hasPrompt: currentPrompt.length > 0,
              promptPreview: currentPrompt.slice(0, 80),
              promptLength: currentPrompt.length,
            };

            sendResponse({ success: true, data: status });
            return false;
          }

          if (message.type === 'GET_CURRENT_PROMPT') {
            const prompt = adapter.readPrompt();
            sendResponse({
              success: true,
              data: { prompt },
            });
            return false;
          }

          if (message.type === 'REPLACE_PROMPT') {
            const newPrompt = message.payload?.prompt;
            if (typeof newPrompt !== 'string') {
              sendResponse({
                success: false,
                error: 'Invalid prompt payload provided.',
              });
              return false;
            }

            const success = adapter.replacePrompt(newPrompt);
            if (success) {
              sendResponse({ success: true, data: { replaced: true } });
            } else {
              sendResponse({
                success: false,
                error: 'Failed to insert prompt into composer. Please ensure input is active.',
              });
            }
            return false;
          }

          sendResponse({ success: false, error: `Unknown message type: ${(message as any).type}` });
          return false;
        } catch (err) {
          console.error('[PromptLite] Content script message handler error:', err);
          sendResponse({
            success: false,
            error: 'An unexpected error occurred while interacting with the page.',
          });
          return false;
        }
      }
    );
  }
}

export {};
