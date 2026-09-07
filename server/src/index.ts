import { createApp } from './app.js';
import { config, isApiKeyConfigured } from './config.js';

const app = createApp();

app.listen(config.PORT, () => {
  console.log(`[PromptLite Server] Running on http://localhost:${config.PORT}`);
  console.log(`[PromptLite Server] Target Model: ${config.GEMINI_MODEL}`);
  console.log(`[PromptLite Server] API Key Configured: ${isApiKeyConfigured() ? 'Yes (Valid)' : 'No (Requires server/.env)'}`);
});
