import crypto from 'node:crypto';
import type {
  AchievementRequest,
  AchievementResult,
  QuizQuestion,
  QuizSession,
} from '../../../shared/types.js';
import type { AppConfig } from '../config.js';
import {
  ACHIEVEMENT_JSON_SCHEMA,
  GeneratedAchievementSchema,
  QUESTION_BATCH_JSON_SCHEMA,
  QuizQuestionSchema,
  isOffTopicTrivia,
} from '../ai/schema.js';
import {
  ACHIEVEMENT_SYSTEM_PROMPT,
  VNC_SYSTEM_PROMPT,
  buildAchievementUserPrompt,
  buildQuestionGenerationUserPrompt,
} from '../ai/prompts.js';
import { AIProviderError, LLMProviderClient } from '../ai/providerClient.js';
import {
  computeTextSimilarity,
  filterUniqueQuestions,
  shuffleQuestionOptions,
} from './deduplicator.js';
import { HistoryStore } from './historyStore.js';
import {
  OFFLINE_FALLBACK_QUESTIONS,
  pickOfflineAchievement,
} from '../data/fallbackQuestions.js';

export interface CreateSessionOptions {
  recentQuestions?: string[];
  count?: number;
  forceFallback?: boolean;
  playerName?: string;
  playerDesignation?: string;
}

export class GameService {
  private readonly config: AppConfig;
  private readonly llm: LLMProviderClient;
  private readonly history: HistoryStore;

  constructor(config: AppConfig, llm?: LLMProviderClient, history?: HistoryStore) {
    this.config = config;
    this.llm = llm ?? new LLMProviderClient(config);
    this.history = history ?? new HistoryStore(config.dataDir);
  }

  public async createSession(opts: CreateSessionOptions = {}): Promise<QuizSession> {
    const targetCount = Math.max(
      5,
      Math.min(15, opts.count ?? this.config.questionsPerSession)
    );
    const sessionId = `vnc-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;

    const serverRecent = await this.history.getRecentQuestionTexts();
    const clientRecent = Array.isArray(opts.recentQuestions)
      ? opts.recentQuestions.filter((q): q is string => typeof q === 'string').slice(0, 60)
      : [];
    const combinedRecent = Array.from(new Set([...clientRecent, ...serverRecent])).slice(0, 140);

    // 1. Attempt live AI generation if configured and not forced to fallback
    if (!opts.forceFallback && this.llm.isAvailable()) {
      try {
        // For models with tight per-minute output caps (e.g. Qwen 3.8's 1,000 OTPM free tier),
        // generate a crisp 3-question live AI batch cleanly within budget and blend with unseen
        // validated AI cache + curated gold-standard Dhaka Banglish comedy questions!
        const isTightOtpmModel = this.config.aiModel.toLowerCase().includes('qwen3.8');
        const liveTarget = isTightOtpmModel ? Math.min(targetCount, 2) : targetCount;

        const aiQuestions = await this.generateUniqueAiQuestions(
          liveTarget,
          combinedRecent,
          opts.playerName,
          opts.playerDesignation
        );

        if (aiQuestions.length >= 1) {
          let finalQuestions = aiQuestions.slice(0, targetCount);

          // Blend remaining slots with unseen validated AI cache first, then gold-standard Dhaka bank
          if (finalQuestions.length < targetCount) {
            const need = targetCount - finalQuestions.length;
            const excludeNow = [
              ...combinedRecent,
              ...finalQuestions.map((q) => q.question),
            ];
            const cachedExtra = await this.history.getCachedAiQuestions(need, excludeNow);
            finalQuestions = [...finalQuestions, ...cachedExtra];
          }

          if (finalQuestions.length < targetCount) {
            const topUp = this.pickFallbackQuestions(targetCount - finalQuestions.length, [
              ...combinedRecent,
              ...finalQuestions.map((q) => q.question),
            ]);
            finalQuestions = [...finalQuestions, ...topUp];
          }

          // Shuffle combined deck so fresh live AI questions appear naturally throughout the session
          for (let i = finalQuestions.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [finalQuestions[i], finalQuestions[j]] = [finalQuestions[j], finalQuestions[i]];
          }

          const prepared = this.prepareQuestions(sessionId, finalQuestions);
          await this.history.recordGeneratedQuestions(aiQuestions, true);

          return {
            sessionId,
            source: 'ai',
            modelLabel: this.llm.getPublicModelLabel(),
            createdAt: new Date().toISOString(),
            questions: prepared,
          };
        }
      } catch (err) {
        // Log safely server-side without ever leaking keys or raw errors to players
        const reason =
          err instanceof AIProviderError
            ? `${err.name} (status=${err.statusCode ?? 'n/a'}, rateLimit=${err.isRateLimit})`
            : 'Unexpected AI generation error';
        console.warn(`[V&C.exe] Falling back from live AI: ${reason}`);
      }
    }

    // 2. Try local AI cache (previously AI-generated unseen questions) if available and not forced offline
    if (!opts.forceFallback) {
      const cached = await this.history.getCachedAiQuestions(targetCount, combinedRecent);
      if (cached.length >= targetCount) {
        const prepared = this.prepareQuestions(sessionId, cached);
        await this.history.recordGeneratedQuestions(prepared, false);
        return {
          sessionId,
          source: 'cache',
          modelLabel: 'Cached AI Batch',
          notice: 'AI সার্ভার আপাতত ব্যস্ত — ফ্রেশ ক্যাশড AI প্রশ্ন দিয়ে গেম চালু হলো!',
          createdAt: new Date().toISOString(),
          questions: prepared,
        };
      }
    }

    // 3. Offline Satire Question Bank fallback
    const fallbackQuestions = this.pickFallbackQuestions(targetCount, combinedRecent);
    const prepared = this.prepareQuestions(sessionId, fallbackQuestions);
    await this.history.recordGeneratedQuestions(prepared, false);

    let notice = 'Offline Satire Bank মোডে চলছে — কিউরেটেড অফিস কমেডি প্রশ্ন লোড হয়েছে।';
    if (!this.config.aiFreeTierAllowed && this.config.aiFreeOnly) {
      notice =
        'Offline Satire Bank মোডে চলছে — AI_FREE_ONLY চালু থাকায় নন-ফ্রি মডেল ব্লক করা হয়েছে।';
    } else if (this.llm.isAvailable() && !opts.forceFallback) {
      notice =
        'AI সার্ভার আপাতত চা-বিরতিতে আছে — তাই Offline Satire Bank থেকে ফ্রেশ প্রশ্ন দেওয়া হলো!';
    }

    return {
      sessionId,
      source: 'fallback',
      modelLabel: 'Offline Satire Bank',
      notice,
      createdAt: new Date().toISOString(),
      questions: prepared,
    };
  }

  private async generateUniqueAiQuestions(
    targetCount: number,
    recentHistory: string[],
    playerName?: string,
    playerDesignation?: string
  ): Promise<QuizQuestion[]> {
    const firstBatch = await this.requestValidatedBatch(
      targetCount,
      recentHistory,
      playerName,
      playerDesignation
    );
    const dedup1 = filterUniqueQuestions(firstBatch, recentHistory);
    let accepted = dedup1.accepted;

    // If duplicates or off-topic items caused a shortfall, regenerate just the missing questions once
    const shortfall = targetCount - accepted.length;
    if (shortfall > 0 && shortfall <= Math.ceil(targetCount * 0.6)) {
      const avoidNow = [...recentHistory, ...accepted.map((q) => q.question)];
      try {
        const topUpBatch = await this.requestValidatedBatch(
          shortfall,
          avoidNow,
          playerName,
          playerDesignation
        );
        const dedup2 = filterUniqueQuestions(topUpBatch, avoidNow);
        accepted = [...accepted, ...dedup2.accepted];
      } catch {
        // Non-fatal: proceed with what we already validated
      }
    }

    return accepted;
  }

  private async requestValidatedBatch(
    count: number,
    recentHistory: string[],
    playerName?: string,
    playerDesignation?: string
  ): Promise<QuizQuestion[]> {
    const raw = await this.llm.completeJson<unknown>({
      messages: [
        { role: 'system', content: VNC_SYSTEM_PROMPT },
        {
          role: 'user',
          content: buildQuestionGenerationUserPrompt({
            count,
            recentQuestions: recentHistory,
            playerName,
            playerDesignation,
          }),
        },
      ],
      jsonSchema: QUESTION_BATCH_JSON_SCHEMA as unknown as {
        name: string;
        strict: boolean;
        schema: Record<string, unknown>;
      },
      temperature: 0.6,
      // Respect Qwen 3.8 free-tier 1,000 OTPM budget (2 crisp questions = ~620 output tokens)
      maxTokens: this.config.aiModel.toLowerCase().includes('qwen3.8')
        ? Math.min(860, Math.max(480, count * 420))
        : Math.min(8000, Math.max(2400, count * 650)),
    });

    const rawQuestions =
      raw && typeof raw === 'object' && Array.isArray((raw as { questions?: unknown }).questions)
        ? (raw as { questions: unknown[] }).questions
        : null;

    if (!rawQuestions || rawQuestions.length === 0) {
      throw new AIProviderError('AI response did not contain a questions array.', {
        retryable: true,
      });
    }

    // Validate each question individually so a single malformed item doesn't discard a full batch
    const validQuestions: QuizQuestion[] = [];
    for (const item of rawQuestions) {
      const parsed = QuizQuestionSchema.safeParse(item);
      if (parsed.success && !isOffTopicTrivia(parsed.data.question)) {
        validQuestions.push(parsed.data);
      }
    }

    if (validQuestions.length === 0) {
      throw new AIProviderError('AI response failed strict JSON schema validation.', {
        retryable: true,
      });
    }

    return validQuestions;
  }

  private pickFallbackQuestions(count: number, excludeTexts: string[]): QuizQuestion[] {
    const unseen = OFFLINE_FALLBACK_QUESTIONS.filter(
      (q) => !excludeTexts.some((prev) => computeTextSimilarity(prev, q.question) >= 0.72)
    );

    const shuffle = <T,>(arr: T[]): T[] => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    // Weight 70% toward Project Assignment, Project Tasks & Favoritism (+30% boost!)
    const projectFocusCategories = new Set([
      'project_allocation',
      'workplace_favoritism',
      'creative_opportunity',
    ]);
    const projectPool = shuffle(unseen.filter((q) => projectFocusCategories.has(q.category)));
    const varietyPool = shuffle(unseen.filter((q) => !projectFocusCategories.has(q.category)));

    const projectTarget = Math.min(projectPool.length, Math.ceil(count * 0.7));
    const selected: QuizQuestion[] = [
      ...projectPool.slice(0, projectTarget),
      ...varietyPool.slice(0, count - projectTarget),
    ];

    if (selected.length < count) {
      const selectedIds = new Set(selected.map((q) => q.id));
      const moreUnseen = shuffle(unseen.filter((q) => !selectedIds.has(q.id)));
      selected.push(...moreUnseen.slice(0, count - selected.length));
    }

    // Wrap around cleanly if user played through the entire 64-question bank
    if (selected.length < count) {
      const selectedIds = new Set(selected.map((q) => q.id));
      const remainder = shuffle(
        OFFLINE_FALLBACK_QUESTIONS.filter((q) => !selectedIds.has(q.id))
      );
      selected.push(...remainder.slice(0, count - selected.length));
    }

    return shuffle(selected);
  }

  private prepareQuestions(sessionId: string, questions: QuizQuestion[]): QuizQuestion[] {
    return questions.map((q, index) => {
      const shuffled = shuffleQuestionOptions(q);
      return {
        ...shuffled,
        id: `${sessionId}-q${String(index + 1).padStart(2, '0')}`,
      };
    });
  }

  public async generateAchievement(req: AchievementRequest): Promise<AchievementResult> {
    const corporateSyncPercent =
      req.totalQuestions > 0 ? Math.round((req.approvedCount / req.totalQuestions) * 100) : 0;

    if (this.llm.isAvailable()) {
      try {
        const raw = await this.llm.completeJson<unknown>({
          messages: [
            { role: 'system', content: ACHIEVEMENT_SYSTEM_PROMPT },
            { role: 'user', content: buildAchievementUserPrompt(req) },
          ],
          jsonSchema: ACHIEVEMENT_JSON_SCHEMA as unknown as {
            name: string;
            strict: boolean;
            schema: Record<string, unknown>;
          },
          temperature: 0.65,
          maxTokens: 700,
        });

        const parsed = GeneratedAchievementSchema.safeParse(raw);
        if (parsed.success) {
          return {
            ...parsed.data,
            approvedCount: req.approvedCount,
            totalQuestions: req.totalQuestions,
            corporateSyncPercent,
            source: 'ai',
          };
        }
      } catch (err) {
        console.warn(
          `[V&C.exe] Falling back to offline achievement: ${
            err instanceof Error ? err.name : 'Unknown'
          }`
        );
      }
    }

    return pickOfflineAchievement(req.approvedCount, req.totalQuestions);
  }
}
