import type { OptionId, PlayerProgress } from '../../../shared/types';

export const MAX_LEVEL = 999;

// Agency Points Economy Constants
export const BORO_SAHEB_GRANT = 500;
export const CHOTO_SAHEB_GRANT = 250;
export const TOTAL_SIGNUP_GRANT = BORO_SAHEB_GRANT + CHOTO_SAHEB_GRANT; // 750 PTS
export const BASE_QUESTION_POINTS = 50;
export const WIN_EARN_MULTIPLIER = 3; // 3x earn rate (+150 PTS)
export const CLOSE_MATCH_MULTIPLIER = 1.2; // 1.2x on 70-90% close match (+60 PTS)
export const WRONG_ANSWER_PENALTY = -45; // Negative points on wrong answers
export const CLOSE_MATCH_MIN_PERCENT = 70;
export const CLOSE_MATCH_MAX_PERCENT = 90;

export type QuestionPointOutcome = 'win' | 'close_match' | 'wrong';

export interface LevelInfo {
  level: number;
  currentLevelXp: number;
  xpForNextLevel: number;
  progressPercent: number;
  isMaxLevel: boolean;
  nextBadgeLevel: number | null;
}

export interface MilestoneBadge {
  level: number;
  serial: string;
  title: string;
  banglaSubtitle: string;
  tierName: string;
  tierIndex: number;
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  emblemType:
    | 'shield'
    | 'star'
    | 'hex'
    | 'diamond'
    | 'crown'
    | 'seal'
    | 'bolt'
    | 'prism'
    | 'laurel'
    | 'mythic';
}

export interface XpAwardSummary {
  xpEarned: number;
  pointsDelta: number;
  newPoints: number;
  outcomeType: QuestionPointOutcome;
  closenessPercent: number;
  multiplierLabel: string;
  previousLevel: number;
  newLevel: number;
  leveledUp: boolean;
  newlyUnlockedBadges: MilestoneBadge[];
  updatedProgress: PlayerProgress;
}

export function xpRequiredToAdvance(level: number): number {
  if (level >= MAX_LEVEL) return 0;
  return Math.min(3500, 80 + (level - 1) * 18);
}

export function computeLevelInfo(totalXp: number): LevelInfo {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;

  while (level < MAX_LEVEL) {
    const needed = xpRequiredToAdvance(level);
    if (remaining < needed) {
      return {
        level,
        currentLevelXp: remaining,
        xpForNextLevel: needed,
        progressPercent: Math.min(100, Math.round((remaining / needed) * 100)),
        isMaxLevel: false,
        nextBadgeLevel: getNextMilestoneLevel(level),
      };
    }
    remaining -= needed;
    level++;
  }

  return {
    level: MAX_LEVEL,
    currentLevelXp: 0,
    xpForNextLevel: 0,
    progressPercent: 100,
    isMaxLevel: true,
    nextBadgeLevel: null,
  };
}

export const MILESTONE_LEVELS: number[] = [
  ...Array.from({ length: 99 }, (_, i) => (i + 1) * 10),
  999,
];

export function getNextMilestoneLevel(currentLevel: number): number | null {
  for (const lvl of MILESTONE_LEVELS) {
    if (lvl > currentLevel) return lvl;
  }
  return null;
}

interface PrestigeTier {
  name: string;
  primary: string;
  secondary: string;
  text: string;
  emblem: MilestoneBadge['emblemType'];
  roastPrefix: string;
}

const PRESTIGE_TIERS: PrestigeTier[] = [
  { name: 'Boli-r Patha', primary: '#FF5A36', secondary: '#FFF1EC', text: '#18181B', emblem: 'shield', roastPrefix: 'Unpaid' },
  { name: 'Resize Mazdoor', primary: '#2EC4B6', secondary: '#ECFEFB', text: '#18181B', emblem: 'hex', roastPrefix: 'Sleep-Deprived' },
  { name: 'Revision Victim', primary: '#FFC93C', secondary: '#FFF9E5', text: '#18181B', emblem: 'star', roastPrefix: 'Ctrl+Z Addicted' },
  { name: 'Swapnobaj Creative', primary: '#3B82F6', secondary: '#EFF6FF', text: '#18181B', emblem: 'diamond', roastPrefix: 'Overconfident' },
  { name: 'Cha-Chakra Regular', primary: '#8B5CF6', secondary: '#F3E8FF', text: '#18181B', emblem: 'seal', roastPrefix: 'Cha-Fuelled' },
  { name: 'Final_v99 Ghost', primary: '#EC4899', secondary: '#FCE7F3', text: '#18181B', emblem: 'bolt', roastPrefix: 'Revision-Proof' },
  { name: 'Freepik Royalty', primary: '#F59E0B', secondary: '#FEF3C7', text: '#18181B', emblem: 'prism', roastPrefix: 'Client-Traumatized' },
  { name: 'Agency Shohid', primary: '#10B981', secondary: '#D1FAE5', text: '#18181B', emblem: 'laurel', roastPrefix: 'Overtime-Immortal' },
  { name: 'Roast-Proof Boss', primary: '#E11D48', secondary: '#FFE4E6', text: '#18181B', emblem: 'crown', roastPrefix: 'No-Increment' },
  { name: 'Supreme Legend', primary: '#18181B', secondary: '#FEF08A', text: '#18181B', emblem: 'mythic', roastPrefix: 'God-Tier' },
];

/**
 * First 10 iconic meme/roast milestone badges (Lv. 10 -> Lv. 100)
 */
const FIRST_TEN_BADGES: Record<number, { title: string; bangla: string }> = {
  10: {
    title: 'Free-te Kaj Kora Baccha',
    bangla: 'লেভেল ১০! বড় সাহেব এখন তোকে "খুব ভালো ছেলে" বলে ফ্রি ওভারটাইম করাবে!',
  },
  20: {
    title: '32-Size Resize Mazdoor',
    bangla: 'Facebook, Story, LinkedIn—সব সাইজ কাটতে কাটতেই তোর যৌবন শেষ!',
  },
  30: {
    title: 'Portfolio.exe Not Found',
    bangla: 'Behance-এ আগুন ডিজাইন, কিন্তু এজেন্সিতে পাচ্ছিস শুধু ঈদ মোবারক পোস্ট!',
  },
  40: {
    title: 'Final_v99_LAST Victim',
    bangla: '৯৯টা রিভিশনের পর ক্লায়েন্ট বলল—"ভাই, প্রথম ড্রাফটটাই তো ভালো ছিল!"',
  },
  50: {
    title: 'Logo 200% Boro Ustad',
    bangla: 'ডিজাইন বাদ, লোগো ২০০% বড় করেই ক্লায়েন্ট আর মেজো সাহেবকে জিতেছিস!',
  },
  60: {
    title: '6:55 PM-er Boli-r Patha',
    bangla: 'ব্যাগ গোছানোর ঠিক আগে "মাত্র ৫ মিনিটের কাজ" খেয়েও এখনো জিন্দা আছিস!',
  },
  70: {
    title: 'Canva Hater, Freepik Lover',
    bangla: 'ক্লায়েন্টের Canva নিয়ে হাসিস, অথচ নিজে Freepik ছাড়া আর্টবোর্ড খুলিস না!',
  },
  80: {
    title: 'Singara Increment Winner',
    bangla: 'বেতন বাড়েনি, কিন্তু বিকেলে দুইটা সিঙ্গাড়া আর আধ-কাপ চা একদম ফ্রি!',
  },
  90: {
    title: 'Seen-Kore Palano Ninja',
    bangla: 'রাত ১০টার গ্রুপ মেসেজ নোটিফিকেশন থেকেই পড়ে ফ্লাইট মোড অন করার ওস্তাদ!',
  },
  100: {
    title: '100-Level Agency Shohid',
    bangla: '১০০ লেভেল রোস্ট খেয়েও এখনো রিজাইন করিসনি—তুই সত্যিকারের এজেন্সি শহীদ!',
  },
};

const MEME_ROAST_ROLES = [
  { title: 'Layer-999 Pagol', bangla: 'একটা লেয়ারেরও নাম দিস না, তবু নিজেকে অর্গানাইজড ভাবিস!' },
  { title: 'Pen Tool-er Dashi', bangla: 'ক্লায়েন্টের ১২0px লোগো ট্রেস করতে করতে আঙুল বাঁকা হয়ে গেছে!' },
  { title: 'Make-It-Pop Baba', bangla: 'ড্রপ-শ্যাডো আর গোল্ডেন গ্রেডিয়েন্টই তোর জীবনের একমাত্র ভরসা!' },
  { title: 'Next-Quarter Bekar', bangla: '৪টা কোয়ার্টার ধরে বড় প্রজেক্টের ওয়েটিং লিস্টে VIP মেম্বার!' },
  { title: 'Font Chor Legend', bangla: 'ক্লায়েন্টের স্ক্রিনশট দেখেই ক্র্যাক করা ফন্ট নামিয়ে ফেলিস!' },
  { title: 'Voice-Note Victim', bangla: 'ছোট সাহেবের ৭ মিনিটের ভয়েস নোট শুনেও কাজ নামিয়ে দিস!' },
  { title: 'Behance-er Bhoot', bangla: 'পোর্টফোলিওতে V1 আপলোড করিস, আর লাইভে যায় V28!' },
  { title: 'Friday Call Refugee', bangla: 'শুক্রবার সকালেও "ভাই ওপেন ফাইল কই?" কল রিসিভ করিস!' },
  { title: 'Approval Dreamer', bangla: 'এখনো ভাবিস একদিন তোর উত্তর সত্যি সত্যি অ্যাপ্রুভ হবে!' },
  { title: '4-Saheb Roast Tank', bangla: 'বড়, ছোট, মেজো আর কচি—চার সাহেবের রোস্ট একা হজম করিস!' },
];

export function getMilestoneBadge(level: number): MilestoneBadge {
  const idx = MILESTONE_LEVELS.indexOf(level);
  const serialNum = idx >= 0 ? idx + 1 : Math.max(1, Math.floor(level / 10));
  const serial = `#${String(serialNum).padStart(3, '0')}`;

  if (level === MAX_LEVEL) {
    const mythic = PRESTIGE_TIERS[9];
    return {
      level: 999,
      serial: '#100',
      title: 'Ultimate Agency Roast King',
      banglaSubtitle: 'লেভেল ৯৯৯!! এত রোস্ট হজম করে তুই নিজেই এখন বড় সাহেবেরও বড় সাহেব!',
      tierName: 'MAX LEVEL · MYTHIC ROASTEE',
      tierIndex: 9,
      primaryColor: mythic.primary,
      secondaryColor: mythic.secondary,
      textColor: mythic.text,
      emblemType: 'mythic',
    };
  }

  const tierIndex = Math.min(9, Math.floor((level - 1) / 100));
  const tier = PRESTIGE_TIERS[tierIndex];

  if (FIRST_TEN_BADGES[level]) {
    const special = FIRST_TEN_BADGES[level];
    return {
      level,
      serial,
      title: special.title,
      banglaSubtitle: special.bangla,
      tierName: tier.name,
      tierIndex,
      primaryColor: tier.primary,
      secondaryColor: tier.secondary,
      textColor: tier.text,
      emblemType: tier.emblem,
    };
  }

  const subIndex = Math.floor(((level - 10) % 100) / 10);
  const role = MEME_ROAST_ROLES[subIndex % MEME_ROAST_ROLES.length];

  return {
    level,
    serial,
    title: `${tier.roastPrefix} ${role.title}`,
    banglaSubtitle: `লেভেল ${level}: ${role.bangla}`,
    tierName: tier.name,
    tierIndex,
    primaryColor: tier.primary,
    secondaryColor: tier.secondary,
    textColor: tier.text,
    emblemType: tier.emblem,
  };
}

export const ALL_MILESTONE_BADGES: MilestoneBadge[] = MILESTONE_LEVELS.map((lvl) =>
  getMilestoneBadge(lvl)
);

export function getUnlockedBadges(level: number): MilestoneBadge[] {
  return ALL_MILESTONE_BADGES.filter((b) => b.level <= level);
}

/**
 * Deterministic proximity score (0-100%) comparing the chosen option against the real answer:
 * - Full win: 100%
 * - Real/closest answer selected: 72%..90% (qualifies for 1.2x close-enough points!)
 * - Wrong answer: 18%..58% (triggers negative points!)
 */
export function computeAnswerCloseness(
  selectedOptionId: OptionId,
  approvedOptionId: OptionId,
  isWin: boolean,
  questionId = 'q'
): number {
  if (isWin) return 100;
  let hash = 0;
  const seed = `${questionId}:${selectedOptionId}:${approvedOptionId}`;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  if (selectedOptionId === approvedOptionId) {
    // 72% to 90% (solidly inside the 70-90% close-enough bracket)
    return 72 + (hash % 19);
  }
  // 18% to 58% (wrong answer -> negative points)
  return 18 + (hash % 41);
}

/**
 * Grants the one-time first-signup agency bonus:
 * +500 PTS (বড় সাহেবের Grant) + 250 PTS (ছোট সাহেবের Grant) = 750 PTS total.
 */
export function claimSignupGrants(progress: PlayerProgress): {
  granted: boolean;
  boroGrant: number;
  chotoGrant: number;
  totalGranted: number;
  updatedProgress: PlayerProgress;
} {
  if (progress.signupGrantsClaimed) {
    return {
      granted: false,
      boroGrant: 0,
      chotoGrant: 0,
      totalGranted: 0,
      updatedProgress: progress,
    };
  }
  return {
    granted: true,
    boroGrant: BORO_SAHEB_GRANT,
    chotoGrant: CHOTO_SAHEB_GRANT,
    totalGranted: TOTAL_SIGNUP_GRANT,
    updatedProgress: {
      ...progress,
      points: (progress.points ?? 0) + TOTAL_SIGNUP_GRANT,
      signupGrantsClaimed: true,
    },
  };
}

/**
 * Awards XP + Points after answering a single question:
 * - Full Win: +500 XP & 3x Earn Rate (+150 PTS)
 * - Close Enough (70-90% match to real answer): +65 XP & 1.2x Points (+60 PTS)
 * - Wrong Answer: +40 XP & Negative Points (-45 PTS)
 */
export function awardQuestionXp(
  progress: PlayerProgress,
  isMiracleRight: boolean,
  selectedOptionId?: OptionId,
  approvedOptionId?: OptionId,
  questionId?: string
): XpAwardSummary {
  const closenessPercent =
    selectedOptionId && approvedOptionId
      ? computeAnswerCloseness(selectedOptionId, approvedOptionId, isMiracleRight, questionId)
      : isMiracleRight
        ? 100
        : 32;

  const isCloseEnough =
    !isMiracleRight &&
    closenessPercent >= CLOSE_MATCH_MIN_PERCENT &&
    closenessPercent <= CLOSE_MATCH_MAX_PERCENT;

  const outcomeType: QuestionPointOutcome = isMiracleRight
    ? 'win'
    : isCloseEnough
      ? 'close_match'
      : 'wrong';

  const xpEarned = isMiracleRight ? 500 : isCloseEnough ? 65 : 40;
  const pointsDelta = isMiracleRight
    ? Math.round(BASE_QUESTION_POINTS * WIN_EARN_MULTIPLIER)
    : isCloseEnough
      ? Math.round(BASE_QUESTION_POINTS * CLOSE_MATCH_MULTIPLIER)
      : WRONG_ANSWER_PENALTY;
  const multiplierLabel = isMiracleRight
    ? '3x EARN'
    : isCloseEnough
      ? `1.2x (${closenessPercent}% CLOSE)`
      : 'PENALTY';

  return applyXpDelta(progress, xpEarned, {
    pointsDelta,
    outcomeType,
    closenessPercent,
    multiplierLabel,
    questionsDelta: 1,
    approvedDelta: isMiracleRight ? 1 : 0,
    closeMatchDelta: isCloseEnough ? 1 : 0,
  });
}

/**
 * Awards +200 XP Agency Session Survival Bonus upon completing a full session.
 */
export function awardSessionCompletionXp(
  progress: PlayerProgress,
  syncPercent: number
): XpAwardSummary {
  const xpEarned = 200;
  return applyXpDelta(progress, xpEarned, {
    pointsDelta: 0,
    outcomeType: 'close_match',
    closenessPercent: 0,
    multiplierLabel: 'SESSION',
    sessionsDelta: 1,
    syncPercent,
  });
}

/**
 * Awards XP & Agency Points upon completing any V&C.exe arcade mini-game,
 * automatically leveling up and unlocking milestone badges & profile frames!
 */
export function awardMiniGameXp(
  progress: PlayerProgress,
  xpEarned: number,
  pointsDelta: number
): XpAwardSummary {
  return applyXpDelta(progress, Math.max(0, Math.round(xpEarned)), {
    pointsDelta: Math.round(pointsDelta),
    outcomeType: pointsDelta >= 0 ? 'win' : 'wrong',
    closenessPercent: 100,
    multiplierLabel: 'ARCADE',
    sessionsDelta: 1,
  });
}

function applyXpDelta(
  progress: PlayerProgress,
  xpEarned: number,
  stats: {
    pointsDelta: number;
    outcomeType: QuestionPointOutcome;
    closenessPercent: number;
    multiplierLabel: string;
    questionsDelta?: number;
    approvedDelta?: number;
    closeMatchDelta?: number;
    sessionsDelta?: number;
    syncPercent?: number;
  }
): XpAwardSummary {
  const prevInfo = computeLevelInfo(progress.totalXp);
  const newTotalXp = progress.totalXp + xpEarned;
  const newInfo = computeLevelInfo(newTotalXp);
  const newPoints = (progress.points ?? 0) + stats.pointsDelta;

  const newlyUnlockedBadges = ALL_MILESTONE_BADGES.filter(
    (b) => b.level > prevInfo.level && b.level <= newInfo.level
  );

  const equippedBadgeLevel =
    progress.equippedBadgeLevel !== null
      ? progress.equippedBadgeLevel
      : newlyUnlockedBadges.length > 0
        ? newlyUnlockedBadges[newlyUnlockedBadges.length - 1].level
        : null;

  const updatedProgress: PlayerProgress = {
    totalXp: newTotalXp,
    level: newInfo.level,
    points: newPoints,
    signupGrantsClaimed: Boolean(progress.signupGrantsClaimed),
    closeMatchTotal: (progress.closeMatchTotal ?? 0) + (stats.closeMatchDelta ?? 0),
    sessionsCompleted: progress.sessionsCompleted + (stats.sessionsDelta ?? 0),
    questionsAnswered: progress.questionsAnswered + (stats.questionsDelta ?? 0),
    corporateApprovedTotal: progress.corporateApprovedTotal + (stats.approvedDelta ?? 0),
    bestSyncPercent: Math.max(progress.bestSyncPercent, stats.syncPercent ?? 0),
    equippedBadgeLevel,
  };

  return {
    xpEarned,
    pointsDelta: stats.pointsDelta,
    newPoints,
    outcomeType: stats.outcomeType,
    closenessPercent: stats.closenessPercent,
    multiplierLabel: stats.multiplierLabel,
    previousLevel: prevInfo.level,
    newLevel: newInfo.level,
    leveledUp: newInfo.level > prevInfo.level,
    newlyUnlockedBadges,
    updatedProgress,
  };
}
