# PromptLite - Intelligent Prompt Optimization Platform

PromptLite is a developer-grade Chrome Extension (Manifest V3) and local backend engine built with TypeScript, React 18, Node.js, and Vite.

> **Write better prompts. Use fewer tokens. Preserve behavior.**

---

## Phase 2 Architecture: Real Gemini Optimization

```
┌─────────────────────────────────────────────────────────┐
│ Chrome Extension Popup (React 18 + TS + Manifest V3)     │
│ - Prompt Editor & Sample Prompts                         │
│ - Live Local Token Estimator (PromptLite Autonomy)       │
│ - Mode Selector (Safe / Balanced / Aggressive)          │
│ - Metrics HUD & Results Viewer                           │
└───────────────────────────┬─────────────────────────────┘
                            │ POST /api/optimize
                            │ { originalPrompt, mode }
                            ▼
┌─────────────────────────────────────────────────────────┐
│ Local PromptLite Backend Server (Node.js + Express)     │
│ - Port 3001 (Configured for local extension CORS)        │
│ - Reads GEMINI_API_KEY from server/.env exclusively     │
│ - Target Model: gemini-3.8-flash (Server Managed)       │
│ - Input validation (empty/oversized/mode check)         │
│ - Output schema enforcement & text sanitization         │
└───────────────────────────┬─────────────────────────────┘
                            │ Structured JSON Content Generation
                            ▼
┌─────────────────────────────────────────────────────────┐
│ Google Gemini API (gemini-3.8-flash)                    │
│ - Official @google/genai SDK                            │
│ - Mode-specific system instructions                     │
│ - Structured JSON schema enforcement                    │
└─────────────────────────────────────────────────────────┘
```

---

## Security & Architecture Principles

1. **Strict API Key Isolation**: The `GEMINI_API_KEY` is loaded **exclusively** on the server from `server/.env`. It **never** exists in the Chrome extension frontend bundle, manifest, content scripts, or client-side source code.
2. **Local Token & Cost Autonomy**: In strict adherence to PromptLite's core promise, Gemini does **not** calculate token counts, savings percentages, or cost estimates. PromptLite calculates all token counts locally using its built-in tokenizer, and calculates behavior preservation scores and cost savings using its pricing engine.
3. **Dedicated Contracts**: The frontend optimizer implements `IOptimizerEngine`, decoupling the UI from whether optimization runs against the local backend, mock engine, or a future production cloud service.

---

## Getting Started

### 1. Installation

```bash
npm install
```

### 2. Configure Backend Environment

Copy the server environment template to `server/.env`:

```bash
cp server/.env.example server/.env
```

Open `server/.env` and insert your Gemini API key:

```ini
PORT=3001
GEMINI_API_KEY=your_actual_gemini_api_key_here
GEMINI_MODEL=gemini-3.8-flash
```

> **Security Note:** `server/.env` is ignored by `.gitignore`. Never commit or expose your real API key in version control.

### 3. Run Automated Tests

Execute the comprehensive test suite (request validation, schema enforcement, duplicate word sanitization, error handling safety, calculation invariance, and zero-key leakage check):

```bash
npm test
```

### 4. Run TypeScript Type-Check & Builds

```bash
# Type check both frontend and backend
npm run type-check

# Build the backend server
npm run build:server

# Build the production Chrome Extension bundle into dist/
npm run build
```

### 5. Start the Backend Server

```bash
npm run server
```

Verify that the health check endpoint responds:

```bash
curl http://localhost:3001/health
# {"status":"ok"}
```

### 6. Load Extension into Google Chrome

1. Open Google Chrome and navigate to `chrome://extensions/`.
2. Toggle **Developer mode** in the top-right corner.
3. Click **Load unpacked**.
4. Select the `dist` directory:
   ```
   d:\PromptLite Extension\dist
   ```
5. Pin the **PromptLite** icon to your toolbar and open the popup IDE.
