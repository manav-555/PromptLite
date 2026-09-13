/**
 * Mutation and SPA Navigation Manager
 * Safely watches for dynamic DOM changes and route updates with debouncing.
 * Prevents memory leaks and uncontrolled observer loops.
 */

export class MutationManager {
  private observer: MutationObserver | null = null;
  private debounceTimer: number | null = null;
  private lastUrl: string = '';
  private listeners: Set<() => void> = new Set();
  private isObserving = false;

  constructor(private debounceMs: number = 200) {
    if (typeof window !== 'undefined') {
      this.lastUrl = window.location.href;
    }
  }

  /**
   * Starts observing body mutations and SPA route changes.
   */
  start(): void {
    if (this.isObserving || typeof window === 'undefined' || !document.body) return;

    this.observer = new MutationObserver((mutations) => {
      // Fast check: verify if mutations include added nodes
      let hasRelevantAdditions = false;
      for (const mut of mutations) {
        if (mut.addedNodes.length > 0 || mut.type === 'attributes') {
          hasRelevantAdditions = true;
          break;
        }
      }

      if (hasRelevantAdditions) {
        this.scheduleNotify();
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: false,
    });

    // Listen for SPA navigation events
    window.addEventListener('popstate', this.handleUrlChange);
    this.patchHistoryEvents();

    this.isObserving = true;
  }

  /**
   * Stops observing and cleans up event listeners.
   */
  stop(): void {
    if (!this.isObserving) return;

    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    if (this.debounceTimer !== null) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    if (typeof window !== 'undefined') {
      window.removeEventListener('popstate', this.handleUrlChange);
    }

    this.isObserving = false;
  }

  /**
   * Subscribes a callback to receive debounced DOM or navigation change notifications.
   */
  subscribe(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  private scheduleNotify(): void {
    if (this.debounceTimer !== null) {
      clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null;
      this.notifyAll();
    }, this.debounceMs);
  }

  private notifyAll(): void {
    this.listeners.forEach((callback) => {
      try {
        callback();
      } catch (err) {
        console.warn('[PromptLite] Mutation subscriber error:', err);
      }
    });
  }

  private handleUrlChange = (): void => {
    if (typeof window === 'undefined') return;
    if (window.location.href !== this.lastUrl) {
      this.lastUrl = window.location.href;
      this.scheduleNotify();
    }
  };

  private patchHistoryEvents(): void {
    if (typeof window === 'undefined' || !window.history) return;

    const originalPushState = window.history.pushState;
    if (originalPushState && !(originalPushState as any).__promptlite_patched) {
      window.history.pushState = (...args) => {
        const result = originalPushState.apply(window.history, args);
        this.handleUrlChange();
        return result;
      };
      (window.history.pushState as any).__promptlite_patched = true;
    }

    const originalReplaceState = window.history.replaceState;
    if (originalReplaceState && !(originalReplaceState as any).__promptlite_patched) {
      window.history.replaceState = (...args) => {
        const result = originalReplaceState.apply(window.history, args);
        this.handleUrlChange();
        return result;
      };
      (window.history.replaceState as any).__promptlite_patched = true;
    }
  }
}
