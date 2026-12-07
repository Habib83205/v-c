import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import http from 'node:http';

import { loadConfig } from '../src/config.js';
import {
  QuizQuestionSchema,
  isOffTopicTrivia,
  normalizeExpression,
} from '../src/ai/schema.js';
import { hasBrokenBengaliText } from '../src/ai/bengaliGuard.js';
import {
  ALL_MILESTONE_BADGES,
  BORO_SAHEB_GRANT,
  CHOTO_SAHEB_GRANT,
  CLOSE_MATCH_MAX_PERCENT,
  CLOSE_MATCH_MIN_PERCENT,
  MAX_LEVEL,
  TOTAL_SIGNUP_GRANT,
  WRONG_ANSWER_PENALTY,
  awardQuestionXp,
  claimSignupGrants,
  computeLevelInfo,
} from '../../client/src/utils/progression.js';
import {
  computeTextSimilarity,
  filterUniqueQuestions,
  shuffleQuestionOptions,
} from '../src/services/deduplicator.js';
import { OFFLINE_FALLBACK_QUESTIONS } from '../src/data/fallbackQuestions.js';
import { AIProviderError, LLMProviderClient } from '../src/ai/providerClient.js';
import { GameService } from '../src/services/gameService.js';
import { HistoryStore } from '../src/services/historyStore.js';
import { createApp } from '../src/index.js';
import { EXPRESSION_IDS } from '../../shared/types.js';
import {
  AGENCY_RIGHT_CHANCE,
  CHARACTERS,
  pickRandomCharacter,
} from '../../client/src/data/characters.js';

async function makeTempDir(): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), 'vnc-exe-test-'));
}

test('Config enforces AI_FREE_ONLY policy and ignores placeholder keys', () => {
  const placeholderCfg = loadConfig({
    AI_PROVIDER: 'groq',
    AI_MODEL: 'openai/gpt-oss-120b',
    GROQ_API_KEY: 'YOUR_API_KEY_HERE',
    AI_FREE_ONLY: 'true',
  });
  assert.equal(placeholderCfg.aiConfigured, false);
  assert.equal(placeholderCfg.aiApiKey, '');

  const validFreeGroq = loadConfig({
    AI_PROVIDER: 'groq',
    AI_MODEL: 'openai/gpt-oss-120b',
    GROQ_API_KEY: 'gsk_test_fake_key_123456',
    AI_FREE_ONLY: 'true',
  });
  assert.equal(validFreeGroq.aiConfigured, true);
  assert.equal(validFreeGroq.aiFreeTierAllowed, true);

  const blockedPaidModel = loadConfig({
    AI_PROVIDER: 'groq',
    AI_MODEL: 'some-paid-only-model',
    GROQ_API_KEY: 'gsk_test_fake_key_123456',
    AI_FREE_ONLY: 'true',
  });
  assert.equal(blockedPaidModel.aiFreeTierAllowed, false);
  assert.equal(blockedPaidModel.aiConfigured, false);

  const blockedXaiWhenFreeOnly = loadConfig({
    AI_PROVIDER: 'xai',
    AI_MODEL: 'grok-3',
    XAI_API_KEY: 'xai_test_fake_key',
    AI_FREE_ONLY: 'true',
  });
  assert.equal(blockedXaiWhenFreeOnly.aiFreeTierAllowed, false);
  assert.equal(blockedXaiWhenFreeOnly.aiConfigured, false);

  const openRouterFree = loadConfig({
    AI_PROVIDER: 'openrouter',
    AI_MODEL: 'meta-llama/llama-3.3-70b-instruct:free',
    OPENROUTER_API_KEY: 'sk-or-fake-key',
    AI_FREE_ONLY: 'true',
  });
  assert.equal(openRouterFree.aiFreeTierAllowed, true);
  assert.equal(openRouterFree.aiConfigured, true);
});

test('All offline fallback questions pass strict schema, Bengali guard, and project-task weighting', () => {
  assert.ok(OFFLINE_FALLBACK_QUESTIONS.length >= 64);
  const projectFocusedCount = OFFLINE_FALLBACK_QUESTIONS.filter((q) =>
    ['project_allocation', 'workplace_favoritism', 'creative_opportunity'].includes(q.category)
  ).length;
  assert.ok(
    projectFocusedCount / OFFLINE_FALLBACK_QUESTIONS.length >= 0.5,
    'Project assignment & task questions should be >= 50% of bank'
  );
  const usedExpressions = new Set<string>();

  for (const q of OFFLINE_FALLBACK_QUESTIONS) {
    const parsed = QuizQuestionSchema.safeParse(q);
    assert.equal(parsed.success, true, `Fallback question ${q.id} failed schema`);
    assert.equal(isOffTopicTrivia(q.question), false);
    for (const opt of q.options) {
      assert.ok(EXPRESSION_IDS.includes(opt.reaction.expression));
      usedExpressions.add(opt.reaction.expression);
    }
  }

  // Ensure all 12 supported expressions/poses are represented
  assert.equal(usedExpressions.size, 12);
  assert.equal(normalizeExpression('Exaggerated Laughing'), 'laughing');
  assert.equal(normalizeExpression('confused'), 'thinking');
  assert.equal(normalizeExpression('slow_clap'), 'clapping_sarcastic');
  assert.equal(normalizeExpression('sunglasses'), 'mic_drop_cool');
  assert.equal(isOffTopicTrivia('What is the difference between RGB vs CMYK?'), true);
});

test('Deduplicator detects Banglish duplicates and shuffles corporateApprovedOptionId', () => {
  const simSame = computeTextSimilarity(
    'নতুন একটা ব্র্যান্ডিং প্রজেক্ট এসেছে। কাজটা কাকে দেওয়া উচিত?',
    'নতুন একটা ব্র্যান্ডিং প্রজেক্ট এসেছে, কাজটা কাকে দেওয়া উচিত!'
  );
  assert.ok(simSame > 0.85, `Expected high similarity, got ${simSame}`);

  const sample = OFFLINE_FALLBACK_QUESTIONS[0];
  const dup = { ...sample, id: 'dup-01' };
  const result = filterUniqueQuestions([sample, dup, OFFLINE_FALLBACK_QUESTIONS[1]], []);
  assert.equal(result.accepted.length, 2);
  assert.equal(result.rejectedCount, 1);

  // Verify option shuffling distributes corporateApprovedOptionId across A/B/C/D
  const seenApprovedIds = new Set<string>();
  const originalApprovedText = sample.options.find(
    (o) => o.id === sample.corporateApprovedOptionId
  )!.text;

  for (let i = 0; i < 60; i++) {
    const shuffled = shuffleQuestionOptions(sample);
    seenApprovedIds.add(shuffled.corporateApprovedOptionId);
    const matched = shuffled.options.find(
      (o) => o.id === shuffled.corporateApprovedOptionId
    );
    assert.equal(matched?.text, originalApprovedText);
  }
  assert.equal(seenApprovedIds.size, 4, 'Approved option should shuffle across all 4 slots');
});

test('Character randomizer covers all 4 roles with zero consecutive repeats', () => {
  let prev: string | null = null;
  const counts: Record<string, number> = {};

  for (let i = 0; i < 400; i++) {
    const picked = pickRandomCharacter(prev);
    assert.notEqual(picked.id, prev, 'Consecutive character repeat detected');
    counts[picked.id] = (counts[picked.id] || 0) + 1;
    prev = picked.id;
  }

  assert.equal(Object.keys(counts).length, CHARACTERS.length);
  assert.deepEqual(
    CHARACTERS.map((c) => c.satireName),
    ['বড় সাহেব', 'ছোট সাহেব', 'মেজো সাহেব', 'কচি সাহেব']
  );
});

test('Bengali Unicode guard catches broken matras and Level 1-999 badge progression works', () => {
  // Must catch broken matra / dotted-circle artifacts from screenshots
  assert.equal(hasBrokenBengaliText('ম্যাংেজার জানালেন'), true);
  assert.equal(hasBrokenBengaliText('ইন্টার্নকে রেফারেস্ত্র দাও'), true);
  assert.equal(hasBrokenBengaliText('নতুন ফ্ল্যাগশিপ ক্যাম্পেইনের কী ভিবস?'), true);
  assert.equal(hasBrokenBengaliText('ভাল ◌ কাজ'), true);

  // Must pass clean Dhaka Banglish
  assert.equal(
    hasBrokenBengaliText('Portfolio? ভাই, কাজটা তো Brief আসার আগেই assign হয়ে গেছে!'),
    false
  );
  assert.equal(
    hasBrokenBengaliText('বড় সাহেব, ছোট সাহেব, মেজো সাহেব আর কচি সাহেব'),
    false
  );

  // Verify Level 1..999 XP & 100 unique milestone badges (every 10 levels + Lv. 999)
  assert.equal(MAX_LEVEL, 999);
  assert.equal(ALL_MILESTONE_BADGES.length, 100);
  assert.equal(new Set(ALL_MILESTONE_BADGES.map((b) => b.title)).size, 100);
  assert.equal(ALL_MILESTONE_BADGES[0].level, 10);
  assert.equal(ALL_MILESTONE_BADGES[99].level, 999);

  // Verify exact 0.0009% right-answer odds
  assert.equal(AGENCY_RIGHT_CHANCE, 0.000009);

  // Crossing Level 10 via normal +40 XP roast unlocks the Level 10 meme badge & applies negative points on wrong answer
  let xpForLv9End = 0;
  for (let l = 1; l < 10; l++) xpForLv9End += 80 + (l - 1) * 18;
  const baseProgress = {
    totalXp: xpForLv9End - 10,
    level: 9,
    points: 0,
    signupGrantsClaimed: false,
    closeMatchTotal: 0,
    sessionsCompleted: 1,
    questionsAnswered: 9,
    corporateApprovedTotal: 0,
    bestSyncPercent: 0,
    equippedBadgeLevel: null,
  };

  // Verify First Signup Bonus Grants: 500 (Boro Saheb) + 250 (Choto Saheb) = 750 PTS (one-time only!)
  assert.equal(BORO_SAHEB_GRANT, 500);
  assert.equal(CHOTO_SAHEB_GRANT, 250);
  assert.equal(TOTAL_SIGNUP_GRANT, 750);
  const firstGrant = claimSignupGrants(baseProgress);
  assert.equal(firstGrant.granted, true);
  assert.equal(firstGrant.totalGranted, 750);
  assert.equal(firstGrant.updatedProgress.points, 750);
  const duplicateGrant = claimSignupGrants(firstGrant.updatedProgress);
  assert.equal(duplicateGrant.granted, false);
  assert.equal(duplicateGrant.updatedProgress.points, 750);

  // Wrong answer -> +40 XP, negative points (-45 PTS), and Level 10 badge unlock
  const wrongAward = awardQuestionXp(firstGrant.updatedProgress, false, 'A', 'D', 'q-test-1');
  assert.equal(wrongAward.xpEarned, 40);
  assert.equal(wrongAward.outcomeType, 'wrong');
  assert.equal(wrongAward.pointsDelta, WRONG_ANSWER_PENALTY);
  assert.equal(wrongAward.newPoints, 750 + WRONG_ANSWER_PENALTY);
  assert.equal(wrongAward.newLevel, 10);
  assert.equal(wrongAward.newlyUnlockedBadges.length, 1);
  assert.equal(wrongAward.newlyUnlockedBadges[0].level, 10);
  assert.equal(wrongAward.newlyUnlockedBadges[0].title, 'Free-te Kaj Kora Baccha');

  // Close-enough answer (70-90% proximity to real answer) -> 1.2x points (+60 PTS) + 65 XP
  const closeAward = awardQuestionXp(wrongAward.updatedProgress, false, 'D', 'D', 'q-test-2');
  assert.equal(closeAward.outcomeType, 'close_match');
  assert.ok(
    closeAward.closenessPercent >= CLOSE_MATCH_MIN_PERCENT &&
      closeAward.closenessPercent <= CLOSE_MATCH_MAX_PERCENT
  );
  assert.equal(closeAward.pointsDelta, 60);
  assert.equal(closeAward.xpEarned, 65);
  assert.equal(closeAward.updatedProgress.closeMatchTotal, 1);

  // Full Win -> 3x Earn Rate (+150 PTS) + 500 XP jackpot
  const miracleAward = awardQuestionXp(closeAward.updatedProgress, true, 'D', 'D', 'q-test-3');
  assert.equal(miracleAward.outcomeType, 'win');
  assert.equal(miracleAward.pointsDelta, 150);
  assert.equal(miracleAward.xpEarned, 500);
  assert.equal(computeLevelInfo(999_999_999).level, 999);
});

test('GameService handles live AI generation, duplicate regeneration, and graceful API failure fallback', async () => {
  const tmpDir = await makeTempDir();
  const cfg = loadConfig({
    AI_PROVIDER: 'groq',
    AI_MODEL: 'openai/gpt-oss-120b',
    GROQ_API_KEY: 'gsk_test_key_never_leaked',
    AI_FREE_ONLY: 'true',
    QUESTIONS_PER_SESSION: '6',
  });

  let callCount = 0;
  const mockLlm = {
    isAvailable: () => true,
    getPublicModelLabel: () => 'GroqCloud · openai/gpt-oss-120b',
    completeJson: async () => {
      callCount++;
      if (callCount === 1) {
        // Return 5 unique + 1 duplicate to exercise targeted regeneration
        return {
          questions: [
            OFFLINE_FALLBACK_QUESTIONS[0],
            OFFLINE_FALLBACK_QUESTIONS[0], // duplicate!
            OFFLINE_FALLBACK_QUESTIONS[1],
            OFFLINE_FALLBACK_QUESTIONS[2],
            OFFLINE_FALLBACK_QUESTIONS[3],
            OFFLINE_FALLBACK_QUESTIONS[4],
          ],
        };
      }
      // Targeted top-up regeneration for 1 missing question
      return {
        questions: [OFFLINE_FALLBACK_QUESTIONS[5]],
      };
    },
  } as unknown as LLMProviderClient;

  const history = new HistoryStore(tmpDir);
  const service = new GameService(cfg, mockLlm, history);
  const aiSession = await service.createSession({ count: 6 });

  assert.equal(aiSession.source, 'ai');
  assert.equal(aiSession.questions.length, 6);
  assert.equal(callCount, 2, 'Expected targeted regeneration call for rejected duplicate');

  // Now simulate 429 rate-limit API failure -> must gracefully degrade without leaking errors
  const failingLlm = {
    isAvailable: () => true,
    getPublicModelLabel: () => 'GroqCloud · openai/gpt-oss-120b',
    completeJson: async () => {
      throw new AIProviderError('Rate limit exceeded with key gsk_test_key_never_leaked', {
        statusCode: 429,
        retryable: true,
        isRateLimit: true,
      });
    },
  } as unknown as LLMProviderClient;

  const fallbackService = new GameService(cfg, failingLlm, history);
  const fallbackSession = await fallbackService.createSession({
    count: 6,
    recentQuestions: aiSession.questions.map((q) => q.question),
  });

  assert.equal(fallbackSession.source, 'fallback');
  assert.equal(fallbackSession.questions.length, 6);
  assert.ok(fallbackSession.notice && !fallbackSession.notice.includes('gsk_test'));
  assert.ok(!fallbackSession.notice.includes('429'));

  // Test achievement fallback when API fails
  const achievement = await fallbackService.generateAchievement({
    sessionId: fallbackSession.sessionId,
    totalQuestions: 6,
    approvedCount: 4,
    answers: [],
  });
  assert.equal(achievement.source, 'fallback');
  assert.equal(achievement.corporateSyncPercent, 67);
  assert.ok(achievement.title.length > 3);

  await fs.rm(tmpDir, { recursive: true, force: true });
});

test('Express API serves health, session, and achievement without exposing API keys', async () => {
  const tmpDir = await makeTempDir();
  const cfg = {
    ...loadConfig({
      AI_PROVIDER: 'groq',
      AI_MODEL: 'openai/gpt-oss-120b',
      GROQ_API_KEY: 'YOUR_API_KEY_HERE',
      AI_FREE_ONLY: 'true',
      QUESTIONS_PER_SESSION: '10',
    }),
    dataDir: tmpDir,
  };

  const app = createApp(cfg);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as Record<string, unknown>;
    assert.equal(health.status, 'ok');
    assert.equal('aiApiKey' in health, false);

    const sessionRes = await fetch(`${baseUrl}/api/session/new`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(sessionRes.status, 200);
    const session = (await sessionRes.json()) as {
      sessionId: string;
      source: string;
      questions: Array<{ id: string; options: Array<{ id: string }> }>;
    };
    assert.equal(session.source, 'fallback');
    assert.equal(session.questions.length, 10);
    for (const q of session.questions) {
      assert.equal(q.options.length, 4);
    }

    const achRes = await fetch(`${baseUrl}/api/session/achievement`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: session.sessionId,
        totalQuestions: 10,
        approvedCount: 8,
        answers: [],
      }),
    });
    assert.equal(achRes.status, 200);
    const ach = (await achRes.json()) as { title: string; corporateSyncPercent: number };
    assert.equal(ach.corporateSyncPercent, 80);
    assert.ok(ach.title.length > 0);

    // Verify replay session produces fresh non-overlapping questions
    const replayRes = await fetch(`${baseUrl}/api/session/new`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recentQuestions: (
          session.questions as unknown as Array<{ question: string }>
        ).map((q) => q.question),
      }),
    });
    assert.equal(replayRes.status, 200);
    const replaySession = (await replayRes.json()) as {
      sessionId: string;
      questions: Array<{ question: string }>;
    };
    assert.notEqual(replaySession.sessionId, session.sessionId);
    const firstSet = new Set(
      (session.questions as unknown as Array<{ question: string }>).map((q) => q.question)
    );
    const overlap = replaySession.questions.filter((q) => firstSet.has(q.question));
    assert.equal(overlap.length, 0, 'Replay session should serve fresh non-repeating questions');

    // Verify production static frontend + all 24 character expression PNGs are served cleanly
    const indexRes = await fetch(`${baseUrl}/`);
    assert.equal(indexRes.status, 200);
    const html = await indexRes.text();
    assert.ok(html.includes('V&amp;C.exe'));

    for (const char of CHARACTERS) {
      for (const expr of EXPRESSION_IDS) {
        const assetRes = await fetch(`${baseUrl}${char.expressions[expr]}`);
        assert.equal(
          assetRes.status,
          200,
          `Expected 200 for character asset ${char.expressions[expr]}`
        );
        const contentType = assetRes.headers.get('content-type') ?? '';
        assert.ok(contentType.includes('image/png'));
        await assetRes.body?.cancel();
      }
    }

    // Verify all 20 real comedy SFX MP3 assets are served cleanly by production Express
    const sfxFiles = [
      'haha',
      'giggle',
      'evil_laugh',
      'vine_boom',
      'oh_no_sting',
      'comic_yelp',
      'aye_shout',
      'ga_pa_da',
      'sad_drama',
      'sad_fail',
      'crickets',
      'tiptoe_rush',
      'boing',
      'quack_huh',
      'slap',
      'yay_cheer',
      'ding',
      'pop_click',
      'bubble_pop',
      'whistle_zing',
    ];
    for (const sfx of sfxFiles) {
      const sfxRes = await fetch(`${baseUrl}/assets/sfx/${sfx}.mp3?v3`);
      assert.equal(sfxRes.status, 200, `Expected 200 for SFX /assets/sfx/${sfx}.mp3`);
      const len = Number(sfxRes.headers.get('content-length') ?? '0');
      assert.ok(len > 1000, `Expected non-empty MP3 for ${sfx}`);
      await sfxRes.body?.cancel();
    }

    // Verify hero banner image and all 4 unique chibi designer avatar PNGs are served cleanly
    const heroRes = await fetch(`${baseUrl}/assets/hero-banner.jpg?v=1`);
    assert.equal(heroRes.status, 200, 'Expected 200 for /assets/hero-banner.jpg');
    assert.ok((heroRes.headers.get('content-type') ?? '').includes('image/jpeg'));
    await heroRes.body?.cancel();

    for (let i = 1; i <= 4; i++) {
      const avRes = await fetch(`${baseUrl}/assets/avatars/designer_${i}.png?v=1`);
      assert.equal(avRes.status, 200, `Expected 200 for /assets/avatars/designer_${i}.png`);
      assert.ok((avRes.headers.get('content-type') ?? '').includes('image/png'));
      await avRes.body?.cancel();
    }

    // Missing /assets/* must return 404 (NEVER silently return index.html!)
    const missingAssetRes = await fetch(`${baseUrl}/assets/characters/does_not_exist.png`);
    assert.equal(missingAssetRes.status, 404);
    await missingAssetRes.body?.cancel();
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
