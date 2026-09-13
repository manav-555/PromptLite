import { SupportedSiteId, SiteInfo } from '../types';

export const SUPPORTED_SITES: Record<SupportedSiteId, SiteInfo> = {
  chatgpt: {
    id: 'chatgpt',
    name: 'ChatGPT',
    domains: ['chatgpt.com', 'chat.openai.com'],
  },
  claude: {
    id: 'claude',
    name: 'Claude',
    domains: ['claude.ai'],
  },
  gemini: {
    id: 'gemini',
    name: 'Gemini',
    domains: ['gemini.google.com'],
  },
};

/**
 * Detects whether a URL belongs to a supported AI platform.
 * Accepts an explicit URL string or defaults to the current browser location.
 */
export function detectSite(url?: string): SupportedSiteId | null {
  const targetUrl = url !== undefined ? url : typeof window !== 'undefined' ? window.location.href : '';
  if (!targetUrl || typeof targetUrl !== 'string' || !targetUrl.trim()) return null;

  try {
    const parsed = new URL(targetUrl);
    const hostname = parsed.hostname.toLowerCase();

    if (hostname === 'chatgpt.com' || hostname.endsWith('.chatgpt.com') ||
        hostname === 'chat.openai.com' || hostname.endsWith('.openai.com')) {
      return 'chatgpt';
    }

    if (hostname === 'claude.ai' || hostname.endsWith('.claude.ai')) {
      return 'claude';
    }

    if (hostname === 'gemini.google.com') {
      return 'gemini';
    }

    return null;
  } catch {
    // If URL parsing fails, perform fallback string matching
    const lower = targetUrl.toLowerCase();
    if (lower.includes('chatgpt.com') || lower.includes('chat.openai.com')) return 'chatgpt';
    if (lower.includes('claude.ai')) return 'claude';
    if (lower.includes('gemini.google.com')) return 'gemini';
    return null;
  }
}
