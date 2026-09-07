import { Router, Request, Response, NextFunction } from 'express';
import { validateOptimizeRequest } from '../validation.js';
import { optimizePromptWithGemini } from '../gemini-client.js';
import { OptimizeResponse } from '../types.js';

export const optimizeRouter = Router();

optimizeRouter.post(
  '/api/optimize',
  async (req: Request, res: Response<OptimizeResponse>, next: NextFunction) => {
    try {
      // 1. Validate request body (originalPrompt, mode)
      const validated = validateOptimizeRequest(req.body);

      // 2. Perform optimization with Gemini
      const optimizedPayload = await optimizePromptWithGemini(
        validated.originalPrompt,
        validated.mode
      );

      // 3. Return sanitized structured payload
      res.status(200).json({
        success: true,
        data: optimizedPayload,
      });
    } catch (err) {
      next(err);
    }
  }
);
