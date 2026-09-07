/**
 * PromptLite Service Worker (Manifest V3)
 * Handles extension lifecycle and acts as the messaging coordinator.
 */

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === chrome.runtime.OnInstalledReason.INSTALL) {
    console.log('[PromptLite] Extension installed successfully. Welcome to PromptLite.');
  } else if (details.reason === chrome.runtime.OnInstalledReason.UPDATE) {
    console.log('[PromptLite] Extension updated to version:', chrome.runtime.getManifest().version);
  }
});
