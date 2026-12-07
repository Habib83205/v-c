import type {
  AchievementRequest,
  AchievementResult,
  HealthStatus,
  QuizQuestion,
  QuizSession,
} from '../../../shared/types';
import {
  getLocalRecentQuestions,
  loadCachedSession,
  saveCachedSession,
  saveLocalRecentQuestions,
} from '../utils/storage';

const EMERGENCY_LOCAL_QUESTIONS: QuizQuestion[] = [
  {
    id: 'emg-01',
    category: 'project_allocation',
    question: 'নতুন একটা ব্র্যান্ডিং প্রজেক্ট এসেছে। অফিসের অলিখিত নিয়ম অনুযায়ী কাজটা কাকে দেওয়া উচিত?',
    corporateApprovedOptionId: 'B',
    options: [
      {
        id: 'A',
        text: 'যার পোর্টফোলিও সবচেয়ে ভালো',
        reaction: {
          dialogue: 'পোর্টফোলিও? ভাই, কাজটা তো অলরেডি অ্যাসাইন হয়ে গেছে!',
          expression: 'sarcastic_smirk',
        },
      },
      {
        id: 'B',
        text: 'বরাবর যে পায়, তাকেই',
        reaction: {
          dialogue: 'বাহ! অফিসের সিস্টেমটা দারুণ বুঝতে শিখেছো।',
          expression: 'laughing',
        },
      },
      {
        id: 'C',
        text: 'যার হাতে এখন কোনো কাজ নেই',
        reaction: {
          dialogue: 'খালি আছো? তাহলে একটু রেফারেন্স খুঁজে দাও।',
          expression: 'thinking',
        },
      },
      {
        id: 'D',
        text: 'যার সবচেয়ে বেশি অভিজ্ঞতা আছে',
        reaction: {
          dialogue: 'Good answer! তবে একটু দেরি হয়ে গেছে।',
          expression: 'facepalm',
        },
      },
    ],
  },
  {
    id: 'emg-02',
    category: 'experience_paradox',
    question: 'একজন ডিজাইনারের নতুন বড় প্রজেক্টের অভিজ্ঞতা অর্জনের জন্য কী প্রয়োজন?',
    corporateApprovedOptionId: 'C',
    options: [
      {
        id: 'A',
        text: 'নতুন প্রজেক্টের সুযোগ',
        reaction: {
          dialogue: 'Exactly! আর প্রজেক্ট পেতে লাগে এক্সপেরিয়েন্স। Best of luck!',
          expression: 'laughing',
        },
      },
      {
        id: 'B',
        text: 'আউট-অব-দ্য-বক্স ক্রিয়েটিভিটি',
        reaction: {
          dialogue: 'Creative answer. খুবই creative! সুযোগটা আপাতত পেন্ডিং।',
          expression: 'sarcastic_smirk',
        },
      },
      {
        id: 'C',
        text: 'অসীম ধৈর্য',
        reaction: {
          dialogue: 'Congratulations! তুমি ক্রিয়েটিভ এজেন্সি লাইফ পুরোটা বুঝে গেছো!',
          expression: 'sarcastic_smirk',
        },
      },
      {
        id: 'D',
        text: 'নিয়মিত প্র্যাকটিস',
        reaction: {
          dialogue: 'প্র্যাকটিস চালিয়ে যাও। একদিন সুযোগ আসবে... হয়তো।',
          expression: 'thinking',
        },
      },
    ],
  },
  {
    id: 'emg-03',
    category: 'project_allocation',
    question: 'অফিস গ্রুপে নতুন প্রজেক্টের নোটিফিকেশন এলে প্রথম কাজ কী?',
    corporateApprovedOptionId: 'A',
    options: [
      {
        id: 'A',
        text: 'অন্যদের অভিনন্দন জানাতে রেডি থাকা',
        reaction: {
          dialogue: 'Perfect! খুবই প্র্যাকটিক্যাল আর টিম-ফ্রেন্ডলি মাইন্ডসেট।',
          expression: 'laughing',
        },
      },
      {
        id: 'B',
        text: 'সঙ্গে সঙ্গে রিপ্লাই দেওয়া',
        reaction: {
          dialogue: 'Internet fast, কিন্তু assignment আরও fast!',
          expression: 'shocked',
        },
      },
      {
        id: 'C',
        text: 'নিজের পোর্টফোলিও রেডি করা',
        reaction: {
          dialogue: 'Portfolio.exe is ready. Opportunity.exe not found.',
          expression: 'sarcastic_smirk',
        },
      },
      {
        id: 'D',
        text: 'ব্রিফটা ভালোভাবে পড়া',
        reaction: {
          dialogue: 'ব্রিফটা পড়ো। কাজ না পেলেও জ্ঞান অর্জন করা ভালো।',
          expression: 'thinking',
        },
      },
    ],
  },
  {
    id: 'emg-04',
    category: 'design_feedback',
    question: 'ক্লায়েন্ট বলল "ডিজাইনটা মিনিমাল রাখো, তবে দেখতে যেন একটু ভরাট আর প্রিমিয়াম লাগে।" কী করবে?',
    corporateApprovedOptionId: 'D',
    options: [
      {
        id: 'A',
        text: 'মিনিমালিজমের রুলস বুঝিয়ে মেইল লেখা',
        reaction: {
          dialogue: 'ক্লায়েন্টকে লেকচার দেবে? পরের মেইলে দেখবে ব্রিফটাই বদলে গেছে!',
          expression: 'shocked',
        },
      },
      {
        id: 'B',
        text: 'হোয়াইট স্পেস আরও বাড়িয়ে দেওয়া',
        reaction: {
          dialogue: 'খালি জায়গা দেখলেই ওরা ওখানে আরও তিনটা অফার ব্যাজ বসাতে বলবে!',
          expression: 'funny_angry',
        },
      },
      {
        id: 'C',
        text: 'পুরো ডিজাইন শুরু থেকে আবার বানানো',
        reaction: {
          dialogue: 'সব পাল্টে ফেলবে? শেষে কিন্তু তোমার V1-টাই অ্যাপ্রুভ হবে!',
          expression: 'facepalm',
        },
      },
      {
        id: 'D',
        text: 'হালকা ড্রপ-শ্যাডো আর গোল্ডেন টাচ দিয়ে Updated_V2 পাঠানো',
        reaction: {
          dialogue: 'বুম! গোল্ডেন টাচ দেখলেই সবাই বলবে—হ্যাঁ, এখন প্রিমিয়াম লাগছে!',
          expression: 'sarcastic_smirk',
        },
      },
    ],
  },
  {
    id: 'emg-05',
    category: 'workplace_favoritism',
    question: 'নতুন ড্রিম প্রজেক্ট পাওয়ার জন্য অফিসে সবচেয়ে বড় ফ্যাক্টর কোনটা?',
    corporateApprovedOptionId: 'B',
    options: [
      {
        id: 'A',
        text: 'Strong portfolio',
        reaction: {
          dialogue: 'পোর্টফোলিওটা ZIP করে রাখো। ভবিষ্যতে কাজে লাগবে।',
          expression: 'sarcastic_smirk',
        },
      },
      {
        id: 'B',
        text: 'আগের জন্মের পুণ্য',
        reaction: {
          dialogue: 'অভিনন্দন! তুমি Corporate Spirituality বুঝতে পেরেছো।',
          expression: 'laughing',
        },
      },
      {
        id: 'C',
        text: 'Creative thinking',
        reaction: {
          dialogue: 'Creativity detected. Opportunity not detected.',
          expression: 'thinking',
        },
      },
      {
        id: 'D',
        text: 'Relevant experience',
        reaction: {
          dialogue: 'Experience চাই, কিন্তু experience নেওয়ার সুযোগ আপাতত বন্ধ।',
          expression: 'facepalm',
        },
      },
    ],
  },
];

export async function fetchHealth(): Promise<HealthStatus | null> {
  try {
    const res = await fetch('/api/health', {
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    return (await res.json()) as HealthStatus;
  } catch {
    return null;
  }
}

export async function requestNewSession(opts?: {
  forceFallback?: boolean;
  playerName?: string;
  playerDesignation?: string;
}): Promise<QuizSession> {
  const recentQuestions = getLocalRecentQuestions();

  try {
    const res = await fetch('/api/session/new', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recentQuestions,
        forceFallback: opts?.forceFallback ?? false,
        playerName: opts?.playerName || undefined,
        playerDesignation: opts?.playerDesignation || undefined,
      }),
      signal: AbortSignal.timeout(34000),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const session = (await res.json()) as QuizSession;
    if (!session || !Array.isArray(session.questions) || session.questions.length === 0) {
      throw new Error('Empty session payload');
    }

    saveLocalRecentQuestions(session.questions.map((q) => q.question));
    saveCachedSession(session);
    return session;
  } catch {
    // Graceful offline degradation even if backend server is unreachable
    const cached = loadCachedSession();
    if (cached) return cached;

    return {
      sessionId: `offline-${Date.now().toString(36)}`,
      source: 'fallback',
      modelLabel: 'Offline Backup',
      notice: 'সার্ভার অফলাইন থাকায় লোকাল ব্যাকআপ প্রশ্ন দিয়ে গেম চালু হলো।',
      createdAt: new Date().toISOString(),
      questions: EMERGENCY_LOCAL_QUESTIONS,
    };
  }
}

export async function requestAchievement(req: AchievementRequest): Promise<AchievementResult> {
  try {
    const res = await fetch('/api/session/achievement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    return (await res.json()) as AchievementResult;
  } catch {
    const percent =
      req.totalQuestions > 0 ? Math.round((req.approvedCount / req.totalQuestions) * 100) : 0;

    return {
      title:
        req.approvedCount > 0
          ? 'Legendary Agency Glitch Survivor'
          : '10/10 Roasted Agency Shohid',
      rankTag:
        req.approvedCount > 0 ? 'RANK SSS · IMPOSSIBLE' : 'RANK ROAST · CERTIFIED AGENCY SHOHID',
      description:
        req.approvedCount > 0
          ? 'অবিশ্বাস্য!! তুই সত্যিই এজেন্সি অ্যাপ্রুভাল জিতে নিয়েছিস! বড় সাহেব এখন সিসিটিভি চেক করছে!'
          : 'একটা উত্তরও অ্যাপ্রুভ হয়নি—তোর এই নিষ্পাপ লজিক দেখে চার সাহেব হাসতে হাসতে গড়াগড়ি খাচ্ছে! যা, এখন চা খেয়ে রিসাইজ করতে বস!',
      statusLine: 'Roasted: 100% | Increment.exe: Not Found',
      approvedCount: req.approvedCount,
      totalQuestions: req.totalQuestions,
      corporateSyncPercent: percent,
      recommendedExpression: req.approvedCount > 0 ? 'celebrating_hype' : 'laughing',
      source: 'fallback',
    };
  }
}
