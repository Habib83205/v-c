import type {
  AchievementResult,
  CharacterDefinition,
  PlayerProfile,
} from '../../../shared/types';
import { CHARACTERS } from '../data/characters';
import { computeLevelInfo } from './progression';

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
  mastheadLeft: string;
  mastheadRight: string;
  mastheadAccent: string;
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

const EDITION_COUNTER_KEY = 'vnc_newspaper_edition_idx_v1';

const MASTHEADS: Array<{ left: string; right: string; accent: string }> = [
  { left: 'দৈনিক', right: 'এজেন্সি', accent: 'V&C' },
  { left: 'প্রথম', right: 'রোস্ট', accent: 'V&C' },
  { left: 'দৈনিক', right: 'পিক্সেল', accent: 'V&C' },
  { left: 'ডিজাইন', right: 'কণ্ঠ', accent: 'V&C' },
];

const REPORTER_BYLINES = [
  'নিজস্ব প্রতিবেদক · কারওয়ান বাজার ডেস্ক',
  'সিনিয়র রোস্ট করেসপন্ডেন্ট · বনানী',
  'বিশেষ প্রতিনিধি · গুলশান-২ এজেন্সি বিট',
  'রাত ৩টার ডেস্ক রিপোর্টার · ধানমন্ডি',
  'ক্রিয়েটিভ ক্রাইসিস রিপোর্টার · উত্তরা',
  'চা-চক্র ব্যুরো চিফ · মহাখালী',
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
    headline: (c) => `${c.name}-এর টানা ${toBanglaDigits(c.totalQ)} রাউন্ডে ঐতিহাসিক রোস্ট হজম`,
    subhead: (c) =>
      `${c.designation} পদে কর্মরত ${c.name} একাই সামলালেন ৪ সাহেবের জেরা! অর্জিত খেতাব "${c.rankTitle}", নেট পয়েন্ট ${c.pointsDelta >= 0 ? `+${c.pointsDelta}` : c.pointsDelta} PTS।`,
    lead: (c) =>
      `রাজধানীর ক্রিয়েটিভ এজেন্সি পাড়ায় আজ তোলপাড়! ${c.name} (${c.designation}) টানা ${toBanglaDigits(c.totalQ)}টি জটিল এজেন্সি প্রশ্নের মুখোমুখি হয়ে ${c.pointsDelta >= 0 ? `+${c.pointsDelta} পয়েন্ট আয়` : `${c.pointsDelta} পয়েন্ট পেনাল্টি`} করেছেন।`,
    col1Title: 'সাহেবদের প্রতিক্রিয়া',
    col1Body: (c) =>
      `ঘটনাস্থলে উপস্থিত ${c.bossName} সাংবাদিকদের জানান, "${c.name}-এর পোর্টফোলিও বেশ ভালো, তবে বড় প্রজেক্ট পেতে হলে আরও দু-চার কোয়ার্টার ধৈর্য ধরতে হবে।" এদিকে টিম গ্রুপে ফ্রি সিঙ্গাড়া নিয়েও চলছে তুমুল জল্পনা।`,
    col2Title: 'পয়েন্ট ও লেভেল হিসাব',
    col2Body: (c) =>
      `এই সেশনে +${c.xpEarned} XP অর্জন করে বর্তমানে লেভেল ${toBanglaDigits(c.level)}-এ পৌঁছেছেন তিনি। তার মোট অ্যাকাউন্ট ব্যালেন্স এখন ${c.totalPoints} PTS। অফিসের HR জানিয়েছে, প্রমোশন আপাতত পেন্ডিং ফোল্ডারেই থাকবে।`,
    col3Quote: (c) => `“${c.coping}—এটাই আমার টিকে থাকার একমাত্র অস্ত্র!”`,
    col3Body: (c) =>
      `বিশেষজ্ঞদের মতে, লজিক্যাল উত্তর দিয়েও টিকে থাকা চাট্টিখানি কথা নয়। ৫টা ১৫-তে অফিস ছাড়ার স্বপ্ন থাকলেও আজকের পারফরম্যান্সে ${c.name} পুরো ফ্লোরে আলোচনার কেন্দ্রবিন্দু।`,
    caption: (c) => `এজেন্সি ফ্লোর থেকে সরাসরি: ${c.name} (${c.designation}) · LV.${c.level} · ${c.totalPoints} PTS`,
  },
  {
    breakingTag: 'বিশেষ প্রতিবেদন',
    headline: (c) => `৫:১৫-র আগেই ${c.name}-এর ফাইল ক্র্যাশ ও লাইভ রোস্ট ভাইরাল!`,
    subhead: (c) =>
      `বড় ও ছোট সাহেবের যৌথ রিভিউ বোর্ডে "${c.rankTitle}" টাইটেল অর্জন! ব্যালেন্স দাঁড়িয়েছে ${c.totalPoints} PTS-এ।`,
    lead: (c) =>
      `এক অভাবনীয় নাটকীয়তায় আজকের এজেন্সি কুইজ শেষ হলো। ${c.name} একের পর এক লজিক্যাল উত্তর দেওয়ার চেষ্টা করলেও এজেন্সি সিস্টেমের কাছে ${c.pointsDelta >= 0 ? `+${c.pointsDelta} PTS` : `${c.pointsDelta} PTS`} নিয়ে মাঠ ছাড়তে হয়েছে।`,
    col1Title: 'ফ্লোরের ভেতরের খবর',
    col1Body: (c) =>
      `প্রত্যক্ষদর্শীরা জানান, ${c.name} প্রতিটি প্রশ্নে আত্মবিশ্বাসের সঙ্গে ক্লিক করছিলেন। কিন্তু ${c.bossName} চায়ের কাপ হাতে হাসতে হাসতে বলেন, "কাজটা তো ব্রিফ আসার আগেই আরেকজনকে অ্যাসাইন হয়ে গেছে ভাই!"`,
    col2Title: 'ট্যালেন্ট বনাম সুযোগ',
    col2Body: (c) =>
      `বর্তমানে লেভেল ${toBanglaDigits(c.level)}-এ অবস্থানরত ${c.name}-এর খাতায় যোগ হয়েছে +${c.xpEarned} XP। তবে সিনিয়র ডিজাইনারদের মতে, ৩২ সাইজে ব্যানার রিসাইজ না করা পর্যন্ত আসল প্রমোশন মেলে না।`,
    col3Quote: () => `“লোগো আরও ২০০% বড় করলেই নাকি সব ঠিক হয়ে যাবে!”`,
    col3Body: (c) =>
      `এজেন্সির ক্যান্টিনে এক কাপ দুধ-চা হাতে বসে ${c.name} জানিয়েছেন, "${c.coping}" ফর্মুলা মেনে তিনি আগামী রাউন্ডে আবারও ফিরে আসবেন।`,
    caption: (c) => `ফাইল ছবি: ${c.name}, ${c.designation} — নতুন ব্যাজ ও পয়েন্ট হিসাবের পর।`,
  },
  {
    breakingTag: 'শীর্ষ সংবাদ',
    headline: (c) => `‘${c.rankTitle}’ খেতাবে ভূষিত ${c.name}, অফিসে চা-সিঙ্গাড়া উৎসব`,
    subhead: (c) =>
      `ক্লায়েন্ট রিভিশন আর প্রজেক্ট পলিটিক্স পেরিয়ে লেভেল ${toBanglaDigits(c.level)}! সেশন স্কোর ${c.pointsDelta >= 0 ? `+${c.pointsDelta}` : c.pointsDelta} PTS ও +${c.xpEarned} XP।`,
    lead: (c) =>
      `ঢাকার ডিজাইন কমিউনিটিতে নতুন রেকর্ড গড়লেন ${c.name}! ${c.designation} হিসেবে টানা ${toBanglaDigits(c.totalQ)}টি চ্যালেঞ্জিং এজেন্সি পরিস্থিতির মোকাবিলা করে তিনি এখন সবার মুখে মুখে।`,
    col1Title: 'ম্যানেজমেন্টের বক্তব্য',
    col1Body: (c) =>
      `${c.bossName} এক সংক্ষিপ্ত প্রেস ব্রিফিংয়ে বলেন, "${c.name}-এর ডেডিকেশন প্রশংসনীয়। ইনক্রিমেন্টের বদলে আমরা তাকে আনলিমিটেড এক্সপোজার ও একটি ভার্চুয়াল তালি উপহার দিচ্ছি।"`,
    col2Title: 'অর্থনৈতিক সমীক্ষা',
    col2Body: (c) =>
      `সাইনআপ গ্র্যান্ট ও সেশনের পয়েন্ট মিলিয়ে ${c.name}-এর বর্তমান ব্যালেন্স ${c.totalPoints} PTS। বিশ্লেষকরা বলছেন, ৭০-৯০% ক্লোজ অ্যানসার ধরতে পারলেই দ্রুত পয়েন্ট বাড়ানো সম্ভব।`,
    col3Quote: () => `“ফাইনাল_ভি৯৯_লাস্ট.পিএসডি এখনো সেভ করছি ভাই!”`,
    col3Body: (c) =>
      `সহকর্মীরা জানিয়েছেন, ${c.coping} অভ্যাসের কারণেই এত বড় রোস্টের পরও ${c.name}-এর মনোবল অটুট রয়েছে। পরবর্তী সেশনের জন্য ইতিমধ্যেই প্রস্তুতি শুরু!`,
    caption: (c) => `সংবাদ সম্মেলনে ${c.name} (${c.designation}) · মোট ব্যালেন্স ${c.totalPoints} PTS।`,
  },
  {
    breakingTag: 'এক্সক্লুসিভ',
    headline: (c) => `এজেন্সি বোর্ডে ${c.name}-এর পারফরম্যান্সে হতবাক ৪ সাহেব!`,
    subhead: (c) =>
      `ট্যালেন্ট ইনস্টলড থাকলেও সুযোগ এখনো পেন্ডিং—${c.designation} ${c.name} পেলেন "${c.rankTitle}" সম্মাননা।`,
    lead: (c) =>
      `আজ সকাল থেকেই এজেন্সির হোয়াটসঅ্যাপ গ্রুপে একটাই নাম—${c.name}! ${toBanglaDigits(c.totalQ)} প্রশ্নের অগ্নিপরীক্ষায় ${c.pointsDelta >= 0 ? `+${c.pointsDelta} PTS` : `${c.pointsDelta} PTS`} স্কোর করে নতুন আলোচনার জন্ম দিয়েছেন তিনি।`,
    col1Title: 'কী ঘটেছিল মিটিংয়ে?',
    col1Body: (c) =>
      `মিটিং রুম সূত্রে জানা গেছে, ${c.bossName} প্রশ্ন ছুড়ে দেওয়ার সঙ্গে সঙ্গেই ${c.name} জবাব দেন। কিন্তু এজেন্সি লজিক অনুযায়ী প্রতিটি লজিক্যাল উত্তরই উল্টো রোস্টে রূপ নেয়!`,
    col2Title: 'ক্যারিয়ার পূর্বাভাস',
    col2Body: (c) =>
      `লেভেল ${toBanglaDigits(c.level)}-এর এই যোদ্ধা আজ পেয়েছেন +${c.xpEarned} XP। বর্তমান পয়েন্ট ${c.totalPoints} PTS। বড় প্রজেক্ট কবে হাতে আসবে—এই প্রশ্নে কর্তৃপক্ষ নীরবতা পালন করেছে।`,
    col3Quote: () => `“বৃহস্পতিবার সন্ধ্যার আর্জেন্ট ব্রিফ আর ভয় পাই না!”`,
    col3Body: (c) =>
      `ডিজাইন ডেস্কের সিনিয়ররা একমত যে, ${c.coping} দক্ষতা থাকায় ${c.name} যেকোনো ১৪ নম্বর রিভিশন হাসিমুখে পার করতে সক্ষম।`,
    caption: (c) => `এক্সক্লুসিভ ক্লিক: ${c.name} — অফিশিয়াল রোস্ট রিপোর্ট হাতে।`,
  },
  {
    breakingTag: 'হট টপিক',
    headline: (c) => `${c.name}-এর পোর্টফোলিও দেখে মুগ্ধ এজেন্সি, কাজ পেলো অন্যজন!`,
    subhead: (c) =>
      `${toBanglaDigits(c.totalQ)} প্রশ্নের ঝড় সামলে লেভেল ${toBanglaDigits(c.level)}-এ ${c.name} · ব্যালেন্স ${c.totalPoints} PTS · টাইটেল: ${c.rankTitle}।`,
    lead: (c) =>
      `আবারও প্রমাণ হলো—ডিজাইনে ক্রিয়েটিভিটির চেয়ে এজেন্সি পলিটিক্স বোঝা জরুরি! ${c.name} (${c.designation}) আজকের সেশনে +${c.xpEarned} XP ও ${c.pointsDelta >= 0 ? `+${c.pointsDelta}` : c.pointsDelta} PTS নিয়ে আলোচনার শীর্ষে।`,
    col1Title: 'বড় সাহেবের মন্তব্য',
    col1Body: (c) =>
      `${c.bossName} জানান, "${c.name} খুবই ট্যালেন্টেড। তাই আমরা তাকে মেইন ক্যাম্পেইন না দিয়ে ফটোশপে ৪২টা ব্যানার রিসাইজ করার বিশেষ দায়িত্ব দিয়েছি।"`,
    col2Title: 'স্ল্যাক ও গ্রুপে প্রতিক্রিয়া',
    col2Body: (c) =>
      `খবরটি ছড়িয়ে পড়তেই অফিসের জুনিয়র ডিজাইনাররা Ctrl+S চেপে সমবেদনা জানিয়েছেন। এদিকে ${c.name}-এর মোট সঞ্চয় এখন ${c.totalPoints} PTS।`,
    col3Quote: () => `“অপরচুনিটি ডট ইএক্সই নট ফাউন্ড—তবুও গেম অন!”`,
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
  sessionPointsDelta: number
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

  const masthead = MASTHEADS[edIdx % MASTHEADS.length];
  const mainTpl = MAIN_STORY_TEMPLATES[edIdx % MAIN_STORY_TEMPLATES.length];
  const byline = REPORTER_BYLINES[edIdx % REPORTER_BYLINES.length];

  // Rotate 3 unique top promos with exact reference color blocks (Olive Green, Coral, Teal)
  const promoColors = ['#4D7344', '#EA6654', '#268B9E'] as const;
  const pStart = (edIdx * 2) % PROMO_POOL.length;
  const topPromos: [NewspaperPromo, NewspaperPromo, NewspaperPromo] = [0, 1, 2].map((offset) => ({
    ...PROMO_POOL[(pStart + offset) % PROMO_POOL.length],
    bg: promoColors[offset],
  })) as [NewspaperPromo, NewspaperPromo, NewspaperPromo];

  // Rotate 3 unique right-column side stories
  const sStart = (edIdx * 3) % SIDE_STORY_POOL.length;
  const sideStories: [NewspaperSideStory, NewspaperSideStory, NewspaperSideStory] = [0, 1, 2].map(
    (offset) => SIDE_STORY_POOL[(sStart + offset) % SIDE_STORY_POOL.length]
  ) as [NewspaperSideStory, NewspaperSideStory, NewspaperSideStory];

  const bottomTpl = BOTTOM_HEADLINES[edIdx % BOTTOM_HEADLINES.length];

  return {
    editionNumber: 100 + edIdx,
    mastheadLeft: masthead.left,
    mastheadRight: masthead.right,
    mastheadAccent: masthead.accent,
    dateLineBn: getBanglaDateString(),
    priceLine: `সংখ্যা ${toBanglaDigits(100 + edIdx)} · মূল্য: ১ কাপ চা`,
    website: 'www.vnc-agency.news',
    pagesLabel: '২৪ পাতা · স্পেশাল রোস্ট',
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
