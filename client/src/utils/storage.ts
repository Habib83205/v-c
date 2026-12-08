import type { PlayerProfile, QuizSession } from '../../../shared/types';
import { TOTAL_SIGNUP_GRANT, computeLevelInfo } from './progression';

const RECENT_QUESTIONS_KEY = 'vnc_recent_questions_v1';
const CACHED_SESSION_KEY = 'vnc_last_session_v1';
const PLAYER_PROFILE_KEY = 'vnc_player_account_v2';
const LEGACY_PROFILE_KEY = 'vnc_player_profile_v1';
const MINIGAME_STATS_KEY = 'vnc_minigame_stats_v1';
const MAX_LOCAL_HISTORY = 80;

export type MiniGameId =
  | 'roast_quiz'
  | 'cha_fling'
  | 'chair_drift'
  | 'boss_radar'
  | 'flappy_file'
  | 'singara_tower'
  | 'popup_bhoot'
  | 'cable_shap'
  | 'revision_smash'
  | 'ghum_balance'
  | 'bonus_claw'
  | 'keyboard_dhol'
  | 'jadu_pentool';

export interface MiniGameStatEntry {
  plays: number;
  bestScore: number;
}

export type MiniGameStatsMap = Partial<Record<MiniGameId, MiniGameStatEntry>>;

export function loadMiniGameStats(): MiniGameStatsMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(MINIGAME_STATS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as MiniGameStatsMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function recordMiniGamePlay(gameId: MiniGameId, score: number): MiniGameStatsMap {
  const current = loadMiniGameStats();
  const prev = current[gameId] ?? { plays: 0, bestScore: 0 };
  const updated: MiniGameStatsMap = {
    ...current,
    [gameId]: {
      plays: prev.plays + 1,
      bestScore: Math.max(prev.bestScore, Math.round(score)),
    },
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MINIGAME_STATS_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  }
  return updated;
}

export const DEFAULT_PLAYER_PROFILE: PlayerProfile = {
  name: '',
  bio: 'Portfolio ready, opportunity still pending.',
  avatarId: 'pen_ninja',
  designerAvatarIndex: 0,
  customAvatarDataUrl: null,
  themeId: 'studio_cream',
  frameId: 'classic_ink',
  designation: 'Junior Designer',
  copingStyle: 'প্রতি ২ সেকেন্ডে Ctrl+S',
  onboarded: false,
  progress: {
    totalXp: 0,
    level: 1,
    points: 0,
    signupGrantsClaimed: false,
    closeMatchTotal: 0,
    sessionsCompleted: 0,
    questionsAnswered: 0,
    corporateApprovedTotal: 0,
    bestSyncPercent: 0,
    equippedBadgeLevel: null,
  },
};

export function normalizePlayerProfile(parsed: Partial<PlayerProfile>): PlayerProfile {
  const rawProg = parsed.progress;
  const totalXp = typeof rawProg?.totalXp === 'number' ? Math.max(0, rawProg.totalXp) : 0;
  const levelInfo = computeLevelInfo(totalXp);

  const customPhoto =
    typeof parsed.customAvatarDataUrl === 'string' &&
    parsed.customAvatarDataUrl.startsWith('data:image/')
      ? parsed.customAvatarDataUrl
      : null;

  const onboarded = Boolean(
    parsed.onboarded && typeof parsed.name === 'string' && parsed.name.trim()
  );
  const hadClaimedGrants = Boolean(rawProg?.signupGrantsClaimed);
  // Existing onboarded players upgrading from older saves receive the 750 PTS signup grant once
  const signupGrantsClaimed = hadClaimedGrants || onboarded;
  const rawPoints = typeof rawProg?.points === 'number' ? Math.round(rawProg.points) : 0;
  const points =
    !hadClaimedGrants && onboarded ? rawPoints + TOTAL_SIGNUP_GRANT : rawPoints;

  const designerAvatarIndex =
    typeof parsed.designerAvatarIndex === 'number' &&
    Number.isInteger(parsed.designerAvatarIndex) &&
    parsed.designerAvatarIndex >= 0 &&
    parsed.designerAvatarIndex < 4
      ? parsed.designerAvatarIndex
      : Math.floor(Math.random() * 4);

  return {
    name: typeof parsed.name === 'string' ? parsed.name : '',
    bio: typeof parsed.bio === 'string' ? parsed.bio : DEFAULT_PLAYER_PROFILE.bio,
    avatarId: parsed.avatarId ?? 'pen_ninja',
    designerAvatarIndex,
    customAvatarDataUrl: customPhoto,
    themeId: parsed.themeId ?? 'studio_cream',
    frameId: parsed.frameId ?? 'classic_ink',
    designation: typeof parsed.designation === 'string' ? parsed.designation : 'Junior Designer',
    copingStyle:
      typeof parsed.copingStyle === 'string' ? parsed.copingStyle : 'প্রতি ২ সেকেন্ডে Ctrl+S',
    onboarded,
    progress: {
      totalXp,
      level: levelInfo.level,
      points,
      signupGrantsClaimed,
      closeMatchTotal: typeof rawProg?.closeMatchTotal === 'number' ? rawProg.closeMatchTotal : 0,
      sessionsCompleted: rawProg?.sessionsCompleted ?? 0,
      questionsAnswered: rawProg?.questionsAnswered ?? 0,
      corporateApprovedTotal: rawProg?.corporateApprovedTotal ?? 0,
      bestSyncPercent: rawProg?.bestSyncPercent ?? 0,
      equippedBadgeLevel:
        typeof rawProg?.equippedBadgeLevel === 'number' &&
        rawProg.equippedBadgeLevel <= levelInfo.level
          ? rawProg.equippedBadgeLevel
          : null,
    },
  };
}

function cloneDefaultProfile(): PlayerProfile {
  return {
    ...DEFAULT_PLAYER_PROFILE,
    designerAvatarIndex: Math.floor(Math.random() * 4),
    progress: { ...DEFAULT_PLAYER_PROFILE.progress },
  };
}

export function loadPlayerProfile(): PlayerProfile {
  if (typeof window === 'undefined') return cloneDefaultProfile();
  try {
    const raw =
      window.localStorage.getItem(PLAYER_PROFILE_KEY) ??
      window.localStorage.getItem(LEGACY_PROFILE_KEY);
    if (!raw) return cloneDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return normalizePlayerProfile(parsed);
  } catch {
    return cloneDefaultProfile();
  }
}

export function savePlayerProfile(profile: PlayerProfile): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const payload = JSON.stringify(profile);
    window.localStorage.setItem(PLAYER_PROFILE_KEY, payload);
    return true;
  } catch {
    // If quota exceeded due to large photo, retry cleanly without custom photo
    try {
      const lighter = { ...profile, customAvatarDataUrl: null };
      window.localStorage.setItem(PLAYER_PROFILE_KEY, JSON.stringify(lighter));
      return false;
    } catch {
      return false;
    }
  }
}

export function exportAccountJson(profile: PlayerProfile): string {
  return JSON.stringify(
    {
      app: 'V&C.exe',
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      profile,
    },
    null,
    2
  );
}

export function parseImportedAccountJson(raw: string): PlayerProfile {
  const parsed = JSON.parse(raw) as { profile?: Partial<PlayerProfile> } & Partial<PlayerProfile>;
  const source = parsed.profile ?? parsed;
  if (!source || typeof source !== 'object') {
    throw new Error('Invalid V&C.exe account backup file.');
  }
  return normalizePlayerProfile(source);
}

export function getLocalRecentQuestions(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_QUESTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === 'string');
    }
    return [];
  } catch {
    return [];
  }
}

export function saveLocalRecentQuestions(questions: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = getLocalRecentQuestions();
    const merged = Array.from(new Set([...questions, ...existing])).slice(0, MAX_LOCAL_HISTORY);
    window.localStorage.setItem(RECENT_QUESTIONS_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota issues
  }
}

export function saveCachedSession(session: QuizSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CACHED_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadCachedSession(): QuizSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CACHED_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as QuizSession;
    if (parsed && Array.isArray(parsed.questions) && parsed.questions.length >= 5) {
      return {
        ...parsed,
        sessionId: `local-cache-${Date.now().toString(36)}`,
        source: 'fallback',
        modelLabel: 'Local Browser Cache',
        notice: 'সার্ভারের সাথে কানেক্ট করা যায়নি — ব্রাউজার ক্যাশ থেকে গেম চালু হয়েছে।',
      };
    }
    return null;
  } catch {
    return null;
  }
}
