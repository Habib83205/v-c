import fs from 'node:fs/promises';
import path from 'node:path';
import type { QuizQuestion } from '../../../shared/types.js';
import { computeTextSimilarity } from './deduplicator.js';
import { isQuestionTextClean } from '../ai/bengaliGuard.js';

interface PersistedStore {
  recentQuestions: string[];
  cachedAiQuestions: QuizQuestion[];
}

const MAX_RECENT_HISTORY = 240;
const MAX_CACHED_QUESTIONS = 80;

export class HistoryStore {
  private readonly filePath: string;
  private loaded = false;
  private state: PersistedStore = {
    recentQuestions: [],
    cachedAiQuestions: [],
  };

  constructor(dataDir: string) {
    this.filePath = path.join(dataDir, 'question-store.json');
  }

  private async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const raw = await fs.readFile(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedStore>;
      if (Array.isArray(parsed.recentQuestions)) {
        this.state.recentQuestions = parsed.recentQuestions.filter(
          (q): q is string => typeof q === 'string'
        );
      }
      if (Array.isArray(parsed.cachedAiQuestions)) {
        // Automatically purge any legacy cached questions that fail our strict Bengali Unicode check
        this.state.cachedAiQuestions = parsed.cachedAiQuestions.filter((q) =>
          isQuestionTextClean(q)
        );
      }
    } catch {
      // File doesn't exist yet or couldn't be read — start clean
    }
  }

  private async persist(): Promise<void> {
    try {
      await fs.mkdir(path.dirname(this.filePath), { recursive: true });
      const tempPath = `${this.filePath}.tmp`;
      await fs.writeFile(tempPath, JSON.stringify(this.state, null, 2), 'utf-8');
      await fs.rename(tempPath, this.filePath);
    } catch {
      // Non-fatal: keep operating in-memory if filesystem is read-only
    }
  }

  public async getRecentQuestionTexts(): Promise<string[]> {
    await this.ensureLoaded();
    return [...this.state.recentQuestions];
  }

  public async recordGeneratedQuestions(questions: QuizQuestion[], saveToAiCache: boolean): Promise<void> {
    await this.ensureLoaded();

    const newTexts = questions.map((q) => q.question);
    this.state.recentQuestions = [...newTexts, ...this.state.recentQuestions].slice(
      0,
      MAX_RECENT_HISTORY
    );

    if (saveToAiCache) {
      const existing = this.state.cachedAiQuestions;
      const additions = questions.filter(
        (q) => !existing.some((e) => computeTextSimilarity(e.question, q.question) >= 0.72)
      );
      this.state.cachedAiQuestions = [...additions, ...existing].slice(0, MAX_CACHED_QUESTIONS);
    }

    await this.persist();
  }

  public async getCachedAiQuestions(
    count: number,
    excludeTexts: string[]
  ): Promise<QuizQuestion[]> {
    await this.ensureLoaded();
    if (this.state.cachedAiQuestions.length < count) {
      return [];
    }

    const unseen = this.state.cachedAiQuestions.filter(
      (q) => !excludeTexts.some((prev) => computeTextSimilarity(prev, q.question) >= 0.65)
    );

    if (unseen.length < count) {
      return [];
    }

    // Shuffle unseen cached questions
    const copy = [...unseen];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, count);
  }
}
