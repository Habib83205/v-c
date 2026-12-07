import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  OPTION_IDS,
  QUESTION_CATEGORIES,
  type HealthStatus,
} from '../../../shared/types.js';
import type { AppConfig } from '../config.js';
import type { GameService } from '../services/gameService.js';

const CreateSessionBodySchema = z.object({
  recentQuestions: z.array(z.string().max(300)).max(80).optional(),
  count: z.number().int().min(5).max(15).optional(),
  forceFallback: z.boolean().optional(),
  playerName: z.string().trim().max(40).optional(),
  playerDesignation: z.string().trim().max(60).optional(),
});

const AchievementBodySchema = z.object({
  sessionId: z.string().min(1).max(100),
  totalQuestions: z.number().int().min(1).max(30),
  approvedCount: z.number().int().min(0).max(30),
  playerName: z.string().trim().max(40).optional(),
  playerDesignation: z.string().trim().max(60).optional(),
  playerCopingStyle: z.string().trim().max(80).optional(),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1).max(100),
        category: z.enum(QUESTION_CATEGORIES),
        selectedOptionId: z.enum(OPTION_IDS),
        corporateApprovedOptionId: z.enum(OPTION_IDS),
        isCorporateApproved: z.boolean(),
        characterId: z.string().min(1).max(60),
      })
    )
    .max(30),
});

export function createGameRouter(config: AppConfig, gameService: GameService): Router {
  const router = Router();

  // Protect AI generation endpoints from abuse / free-tier quota exhaustion
  const sessionRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 18,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'অনেক দ্রুত রিকোয়েস্ট আসছে! কয়েক সেকেন্ড পর আবার চেষ্টা করুন।',
    },
  });

  router.get('/health', (_req, res) => {
    const payload: HealthStatus = {
      status: 'ok',
      aiConfigured: config.aiConfigured,
      provider: config.aiProvider,
      freeOnly: config.aiFreeOnly,
      questionsPerSession: config.questionsPerSession,
    };
    res.json(payload);
  });

  router.post('/session/new', sessionRateLimiter, async (req, res) => {
    const parsed = CreateSessionBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid session request payload.',
      });
      return;
    }

    try {
      const session = await gameService.createSession(parsed.data);
      res.json(session);
    } catch {
      res.status(500).json({
        error: 'গেম সেশন লোড করতে সাময়িক সমস্যা হয়েছে। আবার চেষ্টা করুন।',
      });
    }
  });

  router.post('/session/achievement', sessionRateLimiter, async (req, res) => {
    const parsed = AchievementBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid achievement request payload.',
      });
      return;
    }

    try {
      const result = await gameService.generateAchievement(parsed.data);
      res.json(result);
    } catch {
      res.status(500).json({
        error: 'অ্যাচিভমেন্ট তৈরি করতে সাময়িক সমস্যা হয়েছে।',
      });
    }
  });

  return router;
}
