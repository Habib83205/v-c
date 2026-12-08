import type {
  AchievementResult,
  CharacterDefinition,
  PlayerProfile,
} from '../../../shared/types';
import { CHARACTERS } from '../data/characters';
import { computeLevelInfo } from './progression';

export type NewspaperLayoutId =
  | 'bangladesh_pending'
  | 'doinik_faak'
  | 'kajer_kontho'
  | 'creative_somachar'
  | 'banglar_bokbok';

export interface NewspaperTheme {
  layoutId: NewspaperLayoutId;
  paperBg: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  borderColor: string;
  quoteBg: string;
  badgeText: string;
  layoutLabel: string;
}

export interface NewspaperPromo {
  bg: string;
  section: string;
  page: string;
  headline: string;
  character: CharacterDefinition;
  expression: keyof CharacterDefinition['expressions'];
}

export interface NewspaperSideStory {
  section: string;
  headline: string;
  excerpt: string;
  page: string;
  character: CharacterDefinition;
  expression: keyof CharacterDefinition['expressions'];
}

export interface NewspaperEdition {
  editionNumber: number;
  layoutId: NewspaperLayoutId;
  theme: NewspaperTheme;
  mastheadName: string;
  mastheadLeft: string;
  mastheadRight: string;
  mastheadTagline: string;
  dateLineBn: string;
  priceLine: string;
  website: string;
  pagesLabel: string;
  topPromos: [NewspaperPromo, NewspaperPromo, NewspaperPromo];
  breakingTag: string;
  mainHeadline: string;
  mainSubhead: string;
  photoCaption: string;
  byline: string;
  leadParagraph: string;
  columnOneTitle: string;
  columnOneBody: string;
  columnTwoTitle: string;
  columnTwoBody: string;
  columnThreeQuote: string;
  columnThreeBody: string;
  sideStories: [NewspaperSideStory, NewspaperSideStory, NewspaperSideStory];
  bottomHeadline: string;
  bottomSection: string;
  bottomEditorialTitle: string;
  bottomEditorialBody: string;
  mascotCharacter: CharacterDefinition;
}

const EDITION_COUNTER_KEY = 'vnc_newspaper_edition_idx_v3';
const LAST_PAPER_KEY = 'vnc_newspaper_last_layout_v3';

interface MastheadSpec {
  layoutId: NewspaperLayoutId;
  left: string;
  right: string;
  tagline: string;
  website: string;
  pagesLabel: string;
  promoColors: [string, string, string];
  theme: NewspaperTheme;
}

/**
 * The 5 signature Bangladeshi satirical agency newspapers — each with its own distinct layout & palette.
 */
export const NEWSPAPER_SPECS: MastheadSpec[] = [
  {
    layoutId: 'bangladesh_pending',
    left: 'বাংলাদেশ',
    right: 'পেন্ডিং',
    tagline: 'ট্যালেন্ট ইনস্টলড, সুযোগ এখনো পেন্ডিং · ঢাকা সংস্করণ',
    website: 'www.bangladeshpending.news',
    pagesLabel: '২৪ পাতা · মূল সংস্করণ',
    promoColors: ['#4D7344', '#EA6654', '#268B9E'],
    theme: {
      layoutId: 'bangladesh_pending',
      paperBg: '#FCFAF4',
      primaryColor: '#C81E35',
      secondaryColor: '#18181B',
      accentColor: '#268B9E',
      borderColor: '#D4D0C4',
      quoteBg: '#FFF3CC',
      badgeText: 'ক্লাসিক ব্রডশিট',
      layoutLabel: 'Classic National Broadsheet',
    },
  },
  {
    layoutId: 'doinik_faak',
    left: 'দৈনিক',
    right: 'ফাঁক',
    tagline: 'বাজেট আর সময়ের মাঝখানের আসল খবর · ঢাকা',
    website: 'www.doinikfaak.news',
    pagesLabel: '১৬ পাতা · ট্যাবলয়েড স্পেশাল',
    promoColors: ['#B91C1C', '#1F2937', '#D97706'],
    theme: {
      layoutId: 'doinik_faak',
      paperBg: '#FAF6EC',
      primaryColor: '#B91C1C',
      secondaryColor: '#111827',
      accentColor: '#FFC93C',
      borderColor: '#D6CFC0',
      quoteBg: '#FEE2E2',
      badgeText: 'ট্যাবলয়েড এক্সক্লুসিভ',
      layoutLabel: 'Bold Red-Top Tabloid',
    },
  },
  {
    layoutId: 'kajer_kontho',
    left: 'কাজের',
    right: 'কণ্ঠ',
    tagline: 'ডিজাইনারদের অব্যক্ত ব্যথা ও চা-ব্রেকের কণ্ঠস্বর',
    website: 'www.kajerkontho.news',
    pagesLabel: '২০ পাতা · ঐতিহ্যবাহী সংস্করণ',
    promoColors: ['#0F5132', '#B45309', '#1E3A5F'],
    theme: {
      layoutId: 'kajer_kontho',
      paperBg: '#FDFBF5',
      primaryColor: '#0F5132',
      secondaryColor: '#18181B',
      accentColor: '#B45309',
      borderColor: '#CFC8B8',
      quoteBg: '#ECFDF5',
      badgeText: 'হেরিটেজ সংস্করণ',
      layoutLabel: 'Heritage Left-Sidebar Broadsheet',
    },
  },
  {
    layoutId: 'creative_somachar',
    left: 'ক্রিয়েটিভ',
    right: 'সমাচার',
    tagline: 'লেয়ার, ফন্ট ও রিভিশন দুনিয়ার আধুনিক কাগজ',
    website: 'www.creativesomachar.news',
    pagesLabel: '৩২ পাতা · এডিটোরিয়াল ম্যাগাজিন',
    promoColors: ['#312E81', '#E11D48', '#0D9488'],
    theme: {
      layoutId: 'creative_somachar',
      paperBg: '#FFFFFF',
      primaryColor: '#312E81',
      secondaryColor: '#E11D48',
      accentColor: '#B8EA14',
      borderColor: '#E4E4E7',
      quoteBg: '#EEF2FF',
      badgeText: 'এডিটোরিয়াল ফিউশন',
      layoutLabel: 'Modern Editorial Magazine Grid',
    },
  },
  {
    layoutId: 'banglar_bokbok',
    left: 'বাংলার',
    right: 'বকবক',
    tagline: '৭ মিনিটের ভয়েস নোট থেকে ক্যান্টিনের গসিপ · সব এক পাতায়',
    website: 'www.banglarbokbok.news',
    pagesLabel: '২৮ পাতা · সানডে রোস্ট স্পেশাল',
    promoColors: ['#EA580C', '#0284C7', '#7C3AED'],
    theme: {
      layoutId: 'banglar_bokbok',
      paperBg: '#FFF8EB',
      primaryColor: '#EA580C',
      secondaryColor: '#18181B',
      accentColor: '#FACC15',
      borderColor: '#E7D5B8',
      quoteBg: '#FFEDD5',
      badgeText: 'সানডে স্পেশাল',
      layoutLabel: '3-Zone Sunday Spotlight',
    },
  },
];

const REPORTER_BYLINES = [
  'নিজস্ব প্রতিবেদক · কারওয়ান বাজার, ঢাকা',
  'সিনিয়র স্টাফ রিপোর্টার · বনানী ডেস্ক',
  'বিশেষ প্রতিনিধি · গুলশান-২',
  'রাত ৩টার ডেস্ক রিপোর্টার · ধানমন্ডি',
  'ক্রিয়েটিভ বিট করেসপন্ডেন্ট · উত্তরা',
  'ব্যুরো চিফ · মহাখালী এজেন্সি জোন',
];

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const BN_DAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
const BN_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

export function toBanglaDigits(input: number | string): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

function getBanglaDateString(): string {
  const now = new Date();
  const day = BN_DAYS[now.getDay()];
  const date = toBanglaDigits(String(now.getDate()).padStart(2, '0'));
  const month = BN_MONTHS[now.getMonth()];
  const year = toBanglaDigits(now.getFullYear());
  return `${day}, ${date} ${month} ${year} · ঢাকা`;
}

function nextEditionCounter(): number {
  if (typeof window === 'undefined') return Math.floor(Math.random() * 900) + 101;
  try {
    const prev = Number.parseInt(window.localStorage.getItem(EDITION_COUNTER_KEY) ?? '0', 10);
    const next = Number.isNaN(prev) ? 1 : prev + 1;
    window.localStorage.setItem(EDITION_COUNTER_KEY, String(next));
    return next;
  } catch {
    return Math.floor(Math.random() * 900) + 101;
  }
}

function pickRandomNewspaperSpec(excludeLayoutId?: NewspaperLayoutId): MastheadSpec {
  let lastSaved: string | null = excludeLayoutId ?? null;
  if (!lastSaved && typeof window !== 'undefined') {
    try {
      lastSaved = window.localStorage.getItem(LAST_PAPER_KEY);
    } catch {
      lastSaved = null;
    }
  }

  const candidates = NEWSPAPER_SPECS.filter((spec) => spec.layoutId !== lastSaved);
  const pool = candidates.length > 0 ? candidates : NEWSPAPER_SPECS;
  const chosen = pool[Math.floor(Math.random() * pool.length)];

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LAST_PAPER_KEY, chosen.layoutId);
    } catch {
      // ignore storage errors
    }
  }

  return chosen;
}

interface MainStoryTemplate {
  breakingTag: string;
  headline: (ctx: StoryCtx) => string;
  subhead: (ctx: StoryCtx) => string;
  lead: (ctx: StoryCtx) => string;
  col1Title: string;
  col1Body: (ctx: StoryCtx) => string;
  col2Title: string;
  col2Body: (ctx: StoryCtx) => string;
  col3Quote: (ctx: StoryCtx) => string;
  col3Body: (ctx: StoryCtx) => string;
  caption: (ctx: StoryCtx) => string;
}

interface StoryCtx {
  name: string;
  designation: string;
  coping: string;
  level: number;
  pointsDelta: number;
  totalPoints: number;
  xpEarned: number;
  approved: number;
  totalQ: number;
  rankTitle: string;
  bossName: string;
}

const MAIN_STORY_TEMPLATES: MainStoryTemplate[] = [
  {
    breakingTag: 'ব্রেকিং নিউজ',
    headline: (c) =>
      `বিকাল ৫:১৫-তে অফিস ছাড়তে গিয়ে হাতেনাতে ধরা খেলেন ${c.name}, বড় সাহেবের জরুরি তলব!`,
    subhead: (c) =>
      `${c.designation} ${c.name} ব্যাগ কাঁধে নিতেই ৫:১৪-তে এলো "মাত্র ৫ মিনিটের আর্জেন্ট চেঞ্জ"! সেশন শেষে ব্যালেন্স দাঁড়িয়েছে ${c.totalPoints} PTS।`,
    lead: (c) =>
      `রাজধানীর ক্রিয়েটিভ এজেন্সি পাড়ায় আজ ব্যাপক চাঞ্চল্য! ${c.name} (${c.designation}) টানা ${toBanglaDigits(c.totalQ)} রাউন্ড সাহেবদের কঠিন জেরার মুখে পড়ে ${c.pointsDelta >= 0 ? `+${c.pointsDelta} পয়েন্ট` : `${c.pointsDelta} পয়েন্ট`} নিয়ে মাঠ ছেড়েছেন।`,
    col1Title: 'সাহেবদের জরুরি প্রতিক্রিয়া',
    col1Body: (c) =>
      `ঘটনাস্থলে উপস্থিত ${c.bossName} সাংবাদিকদের জানান, "${c.name}-এর পোর্টফোলিও বেশ ভালো, তবে ৫:১৫-তে ছুটি চাইতে হলে আগে ৩২টা সাইজে ব্যানার রিসাইজ করে দিতে হবে।" এদিকে টিম গ্রুপে ফ্রি সিঙ্গাড়া নিয়েও চলছে তুমুল জল্পনা।`,
    col2Title: 'পয়েন্ট ও লেভেল হিসাব',
    col2Body: (c) =>
      `এই সেশনে +${c.xpEarned} XP অর্জন করে বর্তমানে লেভেল ${toBanglaDigits(c.level)}-এ উঠেছেন তিনি। তার অ্যাকাউন্টে এখন মোট ${c.totalPoints} PTS জমা আছে। তবে ইনক্রিমেন্টের ফাইল আপাতত "নেক্সট কোয়ার্টার" ফোল্ডারেই বন্দি।`,
    col3Quote: (c) => `“${c.coping}—এটাই আমার টিকে থাকার একমাত্র অস্ত্র!”`,
    col3Body: (c) =>
      `বিশেষজ্ঞদের মতে, এতগুলো রোস্ট হজম করেও ফ্লোরে টিকে থাকা চাট্টিখানি কথা নয়। ৫টা ১৫-র স্বপ্ন বুকে নিয়েই ${c.name} আগামী রাউন্ডে আবার লড়বেন বলে জানিয়েছেন।`,
    caption: (c) => `বিশেষ ছবি: ${c.name} (${c.designation}) — এজেন্সি ফ্লোরে চা হাতে রোস্ট হজমের পর।`,
  },
  {
    breakingTag: 'শীর্ষ সংবাদ',
    headline: (c) =>
      `ক্লায়েন্ট বলল “লোগো ৩০০% বড় করো”—অজ্ঞান হয়ে ফ্লোরে লুটিয়ে পড়লেন ${c.name}!`,
    subhead: (c) =>
      `ফন্ট সাইজ আর "একটু পপ করুক" ফিডব্যাকের চাপে নাটকীয় পরিস্থিতি! লেভেল ${toBanglaDigits(c.level)}-এ পৌঁছে ${c.name}-এর সঞ্চয় এখন ${c.totalPoints} PTS।`,
    lead: (c) =>
      `এক অভাবনীয় নাটকীয়তায় আজকের এজেন্সি সেশন শেষ হলো। ${c.name} বারবার ডিজাইন থিওরি আর গ্রিড অ্যালাইনমেন্ট বোঝানোর চেষ্টা করলেও সাহেবদের রোস্টের সামনে ${c.pointsDelta >= 0 ? `+${c.pointsDelta} PTS` : `${c.pointsDelta} PTS`} স্কোর নিয়ে ফিরতে হয়েছে।`,
    col1Title: 'ফ্লোরের ভেতরের খবর',
    col1Body: (c) =>
      `প্রত্যক্ষদর্শীরা জানান, ${c.name} প্রতিটি প্রশ্নে দারুণ আত্মবিশ্বাসে ক্লিক করছিলেন। কিন্তু ${c.bossName} চায়ের কাপে চুমুক দিয়ে হেসে বলেন, "ভাই, বড় প্রজেক্ট তো ব্রিফ আসার আগেই আরেকজনকে দেওয়া হয়ে গেছে!"`,
    col2Title: 'ট্যালেন্ট বনাম সুযোগ',
    col2Body: (c) =>
      `বর্তমানে লেভেল ${toBanglaDigits(c.level)}-এ অবস্থানরত ${c.name}-এর খাতায় যোগ হয়েছে +${c.xpEarned} XP। সিনিয়র ডিজাইনারদের ভাষ্য, "Final_v29_Last.psd" সেভ না করা পর্যন্ত নাকি কেউ আসল এক্সপেরিয়েন্স পায় না।`,
    col3Quote: () => `“আর্টবোর্ডের চেয়ে লোগো বড় হলেই নাকি ক্লায়েন্ট খুশি!”`,
    col3Body: (c) =>
      `ক্যান্টিনে এক কাপ দুধ-চা হাতে বসে ${c.name} জানিয়েছেন, "${c.coping}" ফর্মুলা মেনে তিনি আগামী রাউন্ডে আবারও পূর্ণ উদ্যমে ফিরে আসবেন।`,
    caption: (c) => `ফাইল ছবি: ${c.name}, ${c.designation} · লেভেল ${toBanglaDigits(c.level)} · মোট ব্যালেন্স ${c.totalPoints} PTS।`,
  },
  {
    breakingTag: 'বিশেষ প্রতিবেদন',
    headline: (c) =>
      `Ctrl+S ছাড়া ফটোশপ ক্র্যাশ: ${c.name}-এর কান্নায় ভারী পুরো এজেন্সি পাড়া!`,
    subhead: (c) =>
      `টানা ৩ ঘণ্টার কাজ উধাও হওয়ার পরও হাসিমুখে ${toBanglaDigits(c.totalQ)} প্রশ্নের মোকাবিলা! অর্জন +${c.xpEarned} XP ও নেট ${c.pointsDelta >= 0 ? `+${c.pointsDelta}` : c.pointsDelta} PTS।`,
    lead: (c) =>
      `ঢাকার ডিজাইন কমিউনিটিতে আজ আলোচনার শীর্ষে ${c.name}! ${c.designation} হিসেবে টানা ${toBanglaDigits(c.totalQ)}টি জটিল এজেন্সি পরিস্থিতির জবাব দিয়ে তিনি এখন পুরো অফিসের হট টপিক।`,
    col1Title: 'ম্যানেজমেন্টের সান্ত্বনা',
    col1Body: (c) =>
      `${c.bossName} এক সংক্ষিপ্ত ব্রিফিংয়ে বলেন, "ব্যাপার না ${c.name}, দ্বিতীয়বার বানালে আরও দ্রুত আর সুন্দর হবে! আর কষ্টের পুরস্কার হিসেবে আমরা তোমাকে আনলিমিটেড এক্সপোজার ও একটি ভার্চুয়াল তালি দিচ্ছি।"`,
    col2Title: 'অর্থনৈতিক সমীক্ষা',
    col2Body: (c) =>
      `সাইনআপ গ্র্যান্ট ও সেশনের পয়েন্ট মিলিয়ে ${c.name}-এর বর্তমান ব্যালেন্স ${c.totalPoints} PTS। বিশ্লেষকরা বলছেন, বড় সাহেবের মন জিততে পারলেই নাকি সামনে পয়েন্টের বৃষ্টি নামবে!`,
    col3Quote: () => `“র‍্যাম বাড়াবে না, কিন্তু ফাইল ৩ জিবি হলেই দোষ আমার!”`,
    col3Body: (c) =>
      `সহকর্মীরা জানিয়েছেন, ${c.coping} অভ্যাসের কারণেই এত বড় ঝড়ের পরও ${c.name}-এর মনোবল অটুট রয়েছে। পরবর্তী সেশনের জন্য ইতিমধ্যেই প্রস্তুতি শুরু!`,
    caption: (c) => `সংবাদ সম্মেলনে ${c.name} (${c.designation}) · মোট সঞ্চয় ${c.totalPoints} PTS।`,
  },
  {
    breakingTag: 'এক্সক্লুসিভ',
    headline: (c) =>
      `ইনক্রিমেন্ট চেয়ে এক কাপ দুধ-চা ও দুটো সিঙ্গাড়া নিয়ে বাড়ি ফিরলেন ${c.name}!`,
    subhead: (c) =>
      `স্যালারি রিভিউ মিটিংয়ে ৪ সাহেবের ঐতিহাসিক রোস্ট! তবুও লেভেল ${toBanglaDigits(c.level)} অর্জন ও ব্যালেন্স ${c.totalPoints} PTS।`,
    lead: (c) =>
      `আজ সকাল থেকেই অফিসের হোয়াটসঅ্যাপ গ্রুপে একটাই নাম—${c.name}! ${toBanglaDigits(c.totalQ)} প্রশ্নের অগ্নিপরীক্ষায় ${c.pointsDelta >= 0 ? `+${c.pointsDelta} PTS` : `${c.pointsDelta} PTS`} স্কোর করে নতুন আলোচনার জন্ম দিয়েছেন তিনি।`,
    col1Title: 'কী ঘটেছিল মিটিংয়ে?',
    col1Body: (c) =>
      `মিটিং রুম সূত্রে জানা গেছে, ${c.name} পারফরম্যান্স রিপোর্ট দেখাতেই ${c.bossName} মুচকি হেসে বললেন, "টাকা তো হাতের ময়লা ভাই, তুমি বরং মন দিয়ে ফ্যামিলি ভাইবে কাজ করো!"`,
    col2Title: 'ক্যারিয়ার পূর্বাভাস',
    col2Body: (c) =>
      `লেভেল ${toBanglaDigits(c.level)}-এর এই যোদ্ধা আজ পেয়েছেন +${c.xpEarned} XP। বর্তমান পয়েন্ট ${c.totalPoints} PTS। বড় প্রজেক্ট কবে হাতে আসবে—এই প্রশ্নে কর্তৃপক্ষ চা খেতে চলে গেছে।`,
    col3Quote: () => `“বেতন না বাড়লেও ডেজিগনেশনে ‘সিনিয়র’ বসিয়ে দিয়েছে!”`,
    col3Body: (c) =>
      `ডিজাইন ডেস্কের সিনিয়ররা একমত যে, ${c.coping} দক্ষতা থাকায় ${c.name} যেকোনো ১৪ নম্বর রিভিশন হাসিমুখে পার করতে সক্ষম।`,
    caption: (c) => `এক্সক্লুসিভ ক্লিক: ${c.name} — স্যালারি রিভিউ শেষে সিঙ্গাড়া হাতে।`,
  },
  {
    breakingTag: 'ভাইরাল খবর',
    headline: (c) =>
      `Behance-এ আগুন পোর্টফোলিও, তবুও ${c.name}-এর কপালে জুটলো ৩২ সাইজের ব্যানার রিসাইজ!`,
    subhead: (c) =>
      `ট্যালেন্ট ইনস্টলড থাকলেও সুযোগ এখনো পেন্ডিং—${toBanglaDigits(c.totalQ)} রাউন্ড শেষে ${c.name}-এর সংগ্রহ ${c.totalPoints} PTS ও লেভেল ${toBanglaDigits(c.level)}।`,
    lead: (c) =>
      `আবারও প্রমাণ হলো—এজেন্সিতে পোর্টফোলিওর চেয়ে অফিসের সিস্টেম বোঝা জরুরি! ${c.name} (${c.designation}) আজকের সেশনে +${c.xpEarned} XP ও ${c.pointsDelta >= 0 ? `+${c.pointsDelta}` : c.pointsDelta} PTS নিয়ে সবার নজরে।`,
    col1Title: 'বড় সাহেবের মন্তব্য',
    col1Body: (c) =>
      `${c.bossName} জানান, "${c.name} খুবই ট্যালেন্টেড। তাই আমরা তাকে মেইন ক্যাম্পেইন না দিয়ে ফটোশপে ৩২টা ফেসবুক ও স্টোরি ব্যানার রিসাইজ করার বিশেষ সম্মাননা দিয়েছি।"`,
    col2Title: 'জুনিয়রদের সমবেদনা',
    col2Body: (c) =>
      `খবরটি ছড়িয়ে পড়তেই ফ্লোরের বাকি ডিজাইনাররা Ctrl+S চেপে গভীর সমবেদনা জানিয়েছেন। এদিকে ${c.name}-এর অ্যাকাউন্ট ব্যালেন্স এখন ${c.totalPoints} PTS।`,
    col3Quote: () => `“সুযোগ ডট ইএক্সই নট ফাউন্ড—তবুও গেম চালিয়ে যাবো!”`,
    col3Body: (c) =>
      `সংশ্লিষ্টরা মনে করছেন, ${c.coping} মন্ত্র নিয়ে এগিয়ে গেলে খুব শিগগিরই ${c.name} পরবর্তী মাইলস্টোন ব্যাজ আনলক করে ফেলবেন।`,
    caption: (c) => `ডিজাইন ফ্লোর: ${c.name} (${c.designation}) · সেশন স্কোর ${c.pointsDelta >= 0 ? `+${c.pointsDelta}` : c.pointsDelta} PTS।`,
  },
];

const PROMO_POOL: Array<Omit<NewspaperPromo, 'bg'>> = [
  {
    section: 'ইনক্রিমেন্ট ডেস্ক',
    page: 'পাতা ০৩',
    headline: 'বড় সাহেবের ঘোষণা: বেতন বাড়বে নেক্সট কোয়ার্টারে!',
    character: CHARACTERS[0],
    expression: 'sipping_tea',
  },
  {
    section: 'ছুটি বিশেষ',
    page: 'পাতা ০৫',
    headline: '৫:১৫-তে অফিস ছাড়ার রুল: ৫:১৪-তে এলো আর্জেন্ট কাজ!',
    character: CHARACTERS[1],
    expression: 'laughing',
  },
  {
    section: 'রিভিশন বুলেটিন',
    page: 'পাতা ০৮',
    headline: 'মেজো সাহেবের দাবি: লোগো ২০০% বড় করলে সেল দ্বিগুণ!',
    character: CHARACTERS[2],
    expression: 'checking_watch',
  },
  {
    section: 'ব্যানার বিট',
    page: 'পাতা ০৬',
    headline: 'কচি সাহেবের রেকর্ড: এক দিনে ৬৪ সাইজে ব্যানার রিসাইজ!',
    character: CHARACTERS[3],
    expression: 'sarcastic_smirk',
  },
  {
    section: 'ক্লায়েন্ট সংবাদ',
    page: 'পাতা ১০',
    headline: '“কালারটা একটু পপ করুক”—ব্রিফ শুনে ৩ ডিজাইনার নিখোঁজ!',
    character: CHARACTERS[0],
    expression: 'facepalm',
  },
  {
    section: 'সফটওয়্যার ক্রাইসিস',
    page: 'পাতা ০৪',
    headline: 'Ctrl+S না দেওয়ায় ফটোশপ ক্র্যাশ: ফ্লোরে নীরবতা পালন!',
    character: CHARACTERS[2],
    expression: 'shocked',
  },
];

const SIDE_STORY_POOL: NewspaperSideStory[] = [
  {
    section: 'এজেন্সি · বিশেষ',
    headline: '“মাত্র ৫ মিনিটের কাজ” চলেছে টানা ৪ ঘণ্টা!',
    excerpt:
      'বিকাল ৫:১৪ মিনিটে আসা ছোট্ট টেক্সট চেঞ্জ শেষ হতে রাত ৯টা বেজে গেছে। ক্যান্টিনে সিঙ্গাড়াও শেষ!',
    page: 'পাতা ০৪',
    character: CHARACTERS[3],
    expression: 'evil_plotting',
  },
  {
    section: 'ডিজাইন ডেস্ক',
    headline: 'Final_v27 বাদ দিয়ে V1 পছন্দ করলেন ক্লায়েন্ট',
    excerpt:
      'তিন দিন ধরে ২৭টা ভার্সন বানানোর পর ক্লায়েন্ট বললেন—ভাই, প্রথম দিন যেটা দিয়েছিলেন ওটাই সেরা ছিল!',
    page: 'পাতা ০৭',
    character: CHARACTERS[2],
    expression: 'facepalm',
  },
  {
    section: 'চা-চক্র',
    headline: 'দুধ-চা ছাড়া ফটোশপ ওপেন করতে ব্যর্থ টিম',
    excerpt:
      'সকাল ১০টায় চা-ওয়ালা দেরি করায় পুরো ক্রিয়েটিভ ডিপার্টমেন্টে আর্টবোর্ড শূন্য পড়ে ছিল।',
    page: 'পাতা ১১',
    character: CHARACTERS[0],
    expression: 'sipping_tea',
  },
  {
    section: 'ভাইরাল',
    headline: '৭ মিনিটের ভয়েস নোটে একটাই কথা: “একটু চেঞ্জ”',
    excerpt:
      'ছোট সাহেবের পাঠানো ৭ মিনিটের অডিও শুনে জানা গেল, শুধু বাটনের রঙ লাল থেকে গাঢ় লাল করতে হবে।',
    page: 'পাতা ১২',
    character: CHARACTERS[1],
    expression: 'clapping_sarcastic',
  },
  {
    section: 'পোর্টফোলিও বিট',
    headline: 'Behance-এ ১০ হাজার লাইক, অফিসে শুধু ঈদ পোস্ট',
    excerpt:
      'আন্তর্জাতিক অ্যাওয়ার্ড জেতা ডিজাইনারকে আজও সোশ্যাল মিডিয়া ফ্রেম রিসাইজ করতে দেখা গেছে।',
    page: 'পাতা ০৯',
    character: CHARACTERS[3],
    expression: 'thinking',
  },
  {
    section: 'জরুরি বিজ্ঞপ্তি',
    headline: 'শুক্রবার সকালে “ওপেন ফাইল কই?” কল নিষিদ্ধের দাবি',
    excerpt:
      'সাপ্তাহিক ছুটির দিনে AI ও PSD ফাইল চাওয়ায় ডিজাইনারদের মধ্যে তীব্র ক্ষোভ ও মিম-বৃষ্টি।',
    page: 'পাতা ১৩',
    character: CHARACTERS[1],
    expression: 'funny_angry',
  },
  {
    section: 'মার্কেট আপডেট',
    headline: 'ফন্টের নাম জিজ্ঞেস করেই স্ক্রিনশট পাঠালেন ক্লায়েন্ট',
    excerpt:
      'ব্লারি ৮০ পিক্সেল স্ক্রিনশট থেকে ফন্ট খুঁজে বের করতে গিয়ে ডিজাইনারের চশমার পাওয়ার বেড়েছে।',
    page: 'পাতা ১৫',
    character: CHARACTERS[2],
    expression: 'mic_drop_cool',
  },
  {
    section: 'এক্সপোজার নিউজ',
    headline: 'বাজেট কম, তবে বিশাল এক্সপোজারের আশ্বাস!',
    excerpt:
      'নতুন ক্লায়েন্ট জানিয়েছেন, পেমেন্ট অল্প হলেও কাজটি করলে নাকি বিরাট পোর্টফোলিও ভ্যালু মিলবে।',
    page: 'পাতা ১৬',
    character: CHARACTERS[0],
    expression: 'laughing',
  },
];

const BOTTOM_HEADLINES: Array<{
  section: string;
  headline: string;
  editorialTitle: string;
  editorialBody: (name: string) => string;
}> = [
  {
    section: 'সম্পাদকীয়',
    headline: '৫:১৫-তে ব্যাগ গোছানো কি সাহসিকতা নাকি অপরাধ?',
    editorialTitle: 'আজকের কলাম',
    editorialBody: (name) =>
      `${name}-এর মতো সাহসী ডিজাইনাররাই প্রমাণ করে—রিভিশন যতই আসুক, Ctrl+Z আর এক কাপ চা থাকলে সব সম্ভব।`,
  },
  {
    section: 'বিশ্লেষণ',
    headline: '“আর্জেন্ট” শব্দটার আসল মানে কী? খুঁজছেন গবেষকেরা',
    editorialTitle: 'ফ্লোর ডায়েরি',
    editorialBody: (name) =>
      `প্রতিবার ${name} ভাবেন এবার বোধহয় বড় প্রজেক্ট মিলবে—আর প্রতিবারই হাতে আসে ৩২ সাইজের রিসাইজ লিস্ট!`,
  },
  {
    section: 'মতামত',
    headline: 'লজিক্যাল উত্তর দিয়েও কেন রোস্ট খেতে হয়?',
    editorialTitle: 'বড় সাহেবের নোট',
    editorialBody: (name) =>
      `এজেন্সিতে যুক্তির চেয়ে ভাইব বড়! ${name} আজ সেটা হাড়ে হাড়ে টের পেলেন—শুভকামনা নেক্সট রাউন্ডে!`,
  },
  {
    section: 'ফান কলাম',
    headline: 'ক্লায়েন্টের Canva ড্রাফট বনাম ডিজাইনারের অশ্রু',
    editorialTitle: 'ডেস্ক রিপোর্ট',
    editorialBody: (name) =>
      `“আমার ভাগ্নে ৫ মিনিটে বানিয়েছে”—এই বাক্য শুনেও ${name} এখনো ফটোশপ ছাড়েননি, এটাই আসল বীরত্ব!`,
  },
];

export function generateNewspaperEdition(
  achievement: AchievementResult,
  featuredCharacter: CharacterDefinition,
  playerProfile: PlayerProfile,
  sessionXpEarned: number,
  sessionPointsDelta: number,
  excludeLayoutId?: NewspaperLayoutId
): NewspaperEdition {
  const edIdx = nextEditionCounter();
  const displayName = playerProfile.name.trim() || 'ডিজাইনার ভাই';
  const levelInfo = computeLevelInfo(playerProfile.progress.totalXp);

  const ctx: StoryCtx = {
    name: displayName,
    designation: playerProfile.designation,
    coping: playerProfile.copingStyle,
    level: levelInfo.level,
    pointsDelta: sessionPointsDelta,
    totalPoints: playerProfile.progress.points ?? 0,
    xpEarned: sessionXpEarned,
    approved: achievement.approvedCount,
    totalQ: achievement.totalQuestions,
    rankTitle: achievement.title,
    bossName: featuredCharacter.satireName,
  };

  // Pick randomly from the 5 newspapers (never repeating the immediately previous one)
  const spec = pickRandomNewspaperSpec(excludeLayoutId);
  const randStoryOffset = Math.floor(Math.random() * MAIN_STORY_TEMPLATES.length);
  const mainTpl = MAIN_STORY_TEMPLATES[(edIdx + randStoryOffset) % MAIN_STORY_TEMPLATES.length];
  const byline = REPORTER_BYLINES[(edIdx + randStoryOffset) % REPORTER_BYLINES.length];

  const pStart = (edIdx * 2 + Math.floor(Math.random() * PROMO_POOL.length)) % PROMO_POOL.length;
  const topPromos: [NewspaperPromo, NewspaperPromo, NewspaperPromo] = [0, 1, 2].map((offset) => ({
    ...PROMO_POOL[(pStart + offset) % PROMO_POOL.length],
    bg: spec.promoColors[offset],
  })) as [NewspaperPromo, NewspaperPromo, NewspaperPromo];

  const sStart = (edIdx * 3 + Math.floor(Math.random() * SIDE_STORY_POOL.length)) % SIDE_STORY_POOL.length;
  const sideStories: [NewspaperSideStory, NewspaperSideStory, NewspaperSideStory] = [0, 1, 2].map(
    (offset) => SIDE_STORY_POOL[(sStart + offset) % SIDE_STORY_POOL.length]
  ) as [NewspaperSideStory, NewspaperSideStory, NewspaperSideStory];

  const bottomTpl = BOTTOM_HEADLINES[(edIdx + randStoryOffset) % BOTTOM_HEADLINES.length];

  return {
    editionNumber: 100 + edIdx,
    layoutId: spec.layoutId,
    theme: spec.theme,
    mastheadName: `${spec.left} ${spec.right}`,
    mastheadLeft: spec.left,
    mastheadRight: spec.right,
    mastheadTagline: spec.tagline,
    dateLineBn: getBanglaDateString(),
    priceLine: `বর্ষ ১৪ · সংখ্যা ${toBanglaDigits(100 + edIdx)} · মূল্য: ১০ টাকা`,
    website: spec.website,
    pagesLabel: spec.pagesLabel,
    topPromos,
    breakingTag: mainTpl.breakingTag,
    mainHeadline: mainTpl.headline(ctx),
    mainSubhead: mainTpl.subhead(ctx),
    photoCaption: mainTpl.caption(ctx),
    byline,
    leadParagraph: mainTpl.lead(ctx),
    columnOneTitle: mainTpl.col1Title,
    columnOneBody: mainTpl.col1Body(ctx),
    columnTwoTitle: mainTpl.col2Title,
    columnTwoBody: mainTpl.col2Body(ctx),
    columnThreeQuote: mainTpl.col3Quote(ctx),
    columnThreeBody: mainTpl.col3Body(ctx),
    sideStories,
    bottomHeadline: bottomTpl.headline,
    bottomSection: bottomTpl.section,
    bottomEditorialTitle: bottomTpl.editorialTitle,
    bottomEditorialBody: bottomTpl.editorialBody(displayName),
    mascotCharacter: featuredCharacter,
  };
}
