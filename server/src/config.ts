import path from 'path';
import dotenv from 'dotenv';

// Attempt to load server/.env first, then root .env as fallback
const serverEnvPath = path.resolve(process.cwd(), 'server/.env');
dotenv.config({ path: serverEnvPath });
dotenv.config(); // fallback to current working directory .env

export interface ServerConfig {
  PORT: number;
  GEMINI_API_KEY: string | undefined;
  GEMINI_MODEL: string;
  MAX_PROMPT_CHARS: number;
  REQUEST_TIMEOUT_MS: number;
}

const rawApiKey = process.env.GEMINI_API_KEY?.trim();
const isPlaceholderKey =
  !rawApiKey ||
  rawApiKey === 'your_gemini_api_key_here' ||
  rawApiKey.includes('PLACEHOLDER');

export const config: ServerConfig = {
  PORT: parseInt(process.env.PORT || '3001', 10),
  GEMINI_API_KEY: isPlaceholderKey ? undefined : rawApiKey,
  GEMINI_MODEL: process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash',
  MAX_PROMPT_CHARS: 50_000,
  REQUEST_TIMEOUT_MS: 30_000,
};

export function isApiKeyConfigured(): boolean {
  return Boolean(config.GEMINI_API_KEY && config.GEMINI_API_KEY.length > 5);
}
