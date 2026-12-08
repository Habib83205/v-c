import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bug,
  Cable,
  Coffee,
  Eye,
  Flame,
  Gamepad2,
  Gift,
  Hammer,
  Layers,
  Moon,
  Music,
  PenTool,
  Play,
  Printer,
  Rocket,
  Shuffle,
  Sparkles,
  Trophy,
  User,
  Zap,
} from 'lucide-react';
import type { CharacterDefinition, ExpressionId, PlayerProfile } from '../../../shared/types';
import { CHARACTERS } from '../data/characters';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { TermsFooter } from '../components/TermsFooter';
import { computeLevelInfo, MAX_LEVEL } from '../utils/progression';
import type { MiniGameId, MiniGameStatsMap } from '../utils/storage';
import { soundEngine } from '../utils/sound';

interface GameHubScreenProps {
  playerProfile: PlayerProfile;
  miniGameStats: MiniGameStatsMap;
  onSelectGame: (gameId: MiniGameId) => void;
  onOpenProfile: () => void;
  onOpenIdCard: () => void;
}

type GameCategory = 'all' | 'physics_action' | 'arcade_classics' | 'chaos_creative';

interface ArcadeGameMeta {
  id: MiniGameId;
  category: Exclude<GameCategory, 'all'>;
  title: string;
  banglaTitle: string;
  genreTag: string;
  description: string;
  accentColor: string;
  cardTint: string;
  badgeBg: string;
  badgeText: string;
  host: CharacterDefinition;
  hostExpr: ExpressionId;
  icon: typeof Flame;
  scoreUnit: string;
  featured?: boolean;
}

const FLAGSHIP_QUIZ: ArcadeGameMeta = {
  id: 'roast_quiz',
  category: 'chaos_creative',
  title: 'Agency Roast Quiz',
  banglaTitle: 'অফিস পলিটিক্স বনাম তোর লজিক',
  genreTag: 'AI SATIRE QUIZ · 10 ROUNDS · 5 NEWSPAPERS',
  description:
    '৪ সাহেবের ১০টা টাটকা Banglish ক্রিয়েটিভ এজেন্সি প্রশ্নের মুখোমুখি হও! প্রতি উত্তরে লাইভ রোস্ট খাও আর রাউন্ড শেষে নিজের ছবি ও হেডলাইনসহ ৫টি বাংলাদেশি পত্রিকার যেকোনো একটিতে ছাপা হও!',
  accentColor: '#FF5A36',
  cardTint: '#FFF1EC',
  badgeBg: '#FF5A36',
  badgeText: '#FFFFFF',
  host: CHARACTERS[0],
  hostExpr: 'laughing',
  icon: Flame,
  scoreUnit: 'Sessions',
  featured: true,
};

const CREATIVE_MINI_GAMES: ArcadeGameMeta[] = [
  {
    id: 'cha_fling',
    category: 'physics_action',
    title: 'Cha-Fling',
    banglaTitle: 'টং থেকে টেবিলে!',
    genreTag: 'SLINGSHOT PHYSICS · AC WIND · TRICKSHOTS',
    description:
      'গুলতিতে গরম দুধ-চা ও সিঙ্গাড়া টেনে ছুঁড়ে মারো! এসির বাতাস আর ডেস্কের বাধা পেরিয়ে সাহেবদের মগে ফেলো—বাউন্স করলে ডাবল ট্রিকশট বোনাস!',
    accentColor: '#EA580C',
    cardTint: '#FFF7ED',
    badgeBg: '#EA580C',
    badgeText: '#FFFFFF',
    host: CHARACTERS[0],
    hostExpr: 'sipping_tea',
    icon: Coffee,
    scoreUnit: 'PTS',
  },
  {
    id: 'chair_drift',
    category: 'physics_action',
    title: 'Chair-Drift',
    banglaTitle: 'অফিসে চাকা-রেস!',
    genreTag: 'SWIVEL-CHAIR RACER · NEAR-MISS DRIFT',
    description:
      'চাকাওয়ালা অফিস চেয়ারে বসে করিডোর রেস! কফির দাগ ও বস কাটিয়ে Near-Miss ড্রিফট মারো, 💵 স্যালারি খাম আর 🥟 Singara Nitro ধরে ছুটো!',
    accentColor: '#4F46E5',
    cardTint: '#EEF2FF',
    badgeBg: '#4F46E5',
    badgeText: '#FFFFFF',
    host: CHARACTERS[1],
    hostExpr: 'checking_watch',
    icon: Zap,
    scoreUnit: 'PTS',
  },
  {
    id: 'boss_radar',
    category: 'physics_action',
    title: 'Boro Saheb-er Chosma',
    banglaTitle: 'লুকাচুরি স্টিলথ এস্কেপ!',
    genreTag: 'TOP-DOWN STEALTH · VISION CONES · 3 FLOORS',
    description:
      'বড় ও ছোট সাহেবের হলুদ সানগ্লাস রাডার এড়িয়ে ডেস্কের আড়ালে লুকিয়ে 🥟🔑🪪 কুড়িয়ে নাও এবং সবুজ LIFT গেট দিয়ে ৫:০০টায় পালাও!',
    accentColor: '#18181B',
    cardTint: '#F4F4F5',
    badgeBg: '#18181B',
    badgeText: '#FFC93C',
    host: CHARACTERS[0],
    hostExpr: 'evil_plotting',
    icon: Eye,
    scoreUnit: 'PTS',
  },
  {
    id: 'flappy_file',
    category: 'arcade_classics',
    title: 'Flappy-File',
    banglaTitle: 'ডেডলাইন উড়াল!',
    genreTag: 'ONE-TAP JETPACK FLYER · PEN-TOOL SHIELD',
    description:
      'ট্যাপ বা SPACE চেপে উড়ন্ত FINAL_v99.psd ফাইলকে ক্লায়েন্ট রিভিশন পিলারের ফাঁক দিয়ে পার করো! সোনালি ✒️ Pen-Tool নিলে Ctrl+Z শিল্ড পাবে!',
    accentColor: '#2563EB',
    cardTint: '#EFF6FF',
    badgeBg: '#2563EB',
    badgeText: '#FFFFFF',
    host: CHARACTERS[2],
    hostExpr: 'thinking',
    icon: Rocket,
    scoreUnit: 'PTS',
  },
  {
    id: 'singara_tower',
    category: 'physics_action',
    title: 'Singara-Tower',
    banglaTitle: 'ফ্রি নাস্তার পাহাড়!',
    genreTag: 'CRANE SNACK STACKER · PERFECT COMBO',
    description:
      'ঝুলন্ত ক্রেন থেকে সিঙ্গাড়া, চা আর কাচ্চির ট্রে ঠিক বরাবর ফেলো! পারফেক্ট স্ট্যাকে বোনাস আর ট্রে আরও চওড়া হয়ে ঢাকার আকাশে উঠে যাবে!',
    accentColor: '#D97706',
    cardTint: '#FFFBEB',
    badgeBg: '#F59E0B',
    badgeText: '#18181B',
    host: CHARACTERS[3],
    hostExpr: 'laughing',
    icon: Layers,
    scoreUnit: 'PTS',
  },
  {
    id: 'popup_bhoot',
    category: 'chaos_creative',
    title: 'Pop-Up Bhoot',
    banglaTitle: 'ভুয়া অ্যাড শুটার!',
    genreTag: 'CRACKED-PC POP-UP SWATTER · ✕ SNIPE',
    description:
      'অফিসের ক্র্যাকড পিসিতে উড়ন্ত লাল ভুয়া অ্যাড ও ভাইরাস পপ-আপের ✕ মেরে উড়িয়ে দাও—সবুজ SAVING FINAL.PSD উইন্ডোতে ভুলেও হাত দিও না!',
    accentColor: '#E11D48',
    cardTint: '#FFF1F2',
    badgeBg: '#E11D48',
    badgeText: '#FFFFFF',
    host: CHARACTERS[2],
    hostExpr: 'funny_angry',
    icon: Bug,
    scoreUnit: 'PTS',
  },
  {
    id: 'cable_shap',
    category: 'arcade_classics',
    title: 'Cable-Shap',
    banglaTitle: 'ল্যান-তারের সাপ!',
    genreTag: 'NEON CIRCUIT SNAKE · WI-FI RESCUE',
    description:
      'অফিসের নেট পড়ে গেছে! নীল LAN-তার ঘুরিয়ে 📡 রাউটার আর ⚡ সুপার-ফাইবার প্লাগ করো—দেয়াল, নিজের তার আর ☕ কফি স্পিল থেকে সাবধান!',
    accentColor: '#0284C7',
    cardTint: '#F0F9FF',
    badgeBg: '#0284C7',
    badgeText: '#FFFFFF',
    host: CHARACTERS[3],
    hostExpr: 'sarcastic_smirk',
    icon: Cable,
    scoreUnit: 'PTS',
  },
  {
    id: 'revision_smash',
    category: 'arcade_classics',
    title: 'Revision-Smash',
    banglaTitle: 'ক্লায়েন্টের দেয়াল ভাঙো!',
    genreTag: 'WACOM BRICK-BREAKER · 3X MULTI-BALL',
    description:
      'Wacom Stylus প্যাডেলে ভেক্টর বল বাউন্স করে “LOGO 200%”, “COMIC SANS” আর “OPEN FILE” রিভিশন দেয়াল গুঁড়িয়ে দাও! 3x মাল্টি-বল ধরো!',
    accentColor: '#0D9488',
    cardTint: '#ECFEFB',
    badgeBg: '#0D9488',
    badgeText: '#FFFFFF',
    host: CHARACTERS[1],
    hostExpr: 'clapping_sarcastic',
    icon: Hammer,
    scoreUnit: 'PTS',
  },
  {
    id: 'ghum_balance',
    category: 'physics_action',
    title: 'Ghum-Balance',
    banglaTitle: 'মিটিংয়ে ঘুম সামলাও!',
    genreTag: 'HEAD-NOD PHYSICS BALANCER · COFFEE SHOT',
    description:
      '৩ ঘণ্টার বোরিং স্ট্র্যাটেজি মিটিংয়ে চোখ বুজে আসছে! বাম-ডান ব্যালেন্স করে মাথা সবুজ Awake Zone-এ রাখো আর রেডি হলেই ☕ Black Coffee টানো!',
    accentColor: '#6D28D9',
    cardTint: '#F5F3FF',
    badgeBg: '#6D28D9',
    badgeText: '#FFFFFF',
    host: CHARACTERS[0],
    hostExpr: 'facepalm',
    icon: Moon,
    scoreUnit: 'PTS',
  },
  {
    id: 'bonus_claw',
    category: 'arcade_classics',
    title: 'Bonus-Claw',
    banglaTitle: 'বোনাস ধরার মেশিন!',
    genreTag: 'NEON CRANE CLAW MACHINE · 6 COINS',
    description:
      'ছোট সাহেবের নিয়ন ক্ল মেশিনে ৬টা কয়েন! ক্রেন নামিয়ে 💵 ঈদ বোনাস, 🏝️ ছুটি আর 🍛 কাচ্চি তোলো—💣 শনিবারের ডিউটি বোমা এড়িয়ে চলো!',
    accentColor: '#DC2626',
    cardTint: '#FEF2F2',
    badgeBg: '#FF5A36',
    badgeText: '#FFFFFF',
    host: CHARACTERS[1],
    hostExpr: 'evil_plotting',
    icon: Gift,
    scoreUnit: 'PTS',
  },
  {
    id: 'keyboard_dhol',
    category: 'chaos_creative',
    title: 'Keyboard-Dhol',
    banglaTitle: 'বসের সামনে টাইপিং নাটক!',
    genreTag: '4-LANE RHYTHM BEAT JAM · D F J K',
    description:
      'বড় সাহেব পেছন দিয়ে হাঁটছে—তালে তালে D · F · J · K (বা অন-স্ক্রিন প্যাড) বাজিয়ে ২০০ WPM ব্যস্ত ডিজাইনারের অস্কার-জয়ী অভিনয় করো!',
    accentColor: '#9333EA',
    cardTint: '#FAF5FF',
    badgeBg: '#A855F7',
    badgeText: '#FFFFFF',
    host: CHARACTERS[2],
    hostExpr: 'clapping_sarcastic',
    icon: Music,
    scoreUnit: 'PTS',
  },
  {
    id: 'jadu_pentool',
    category: 'chaos_creative',
    title: 'Jadu-PenTool',
    banglaTitle: 'এক টানে লোগো আঁকো!',
    genreTag: 'ONE-STROKE VECTOR ARTBOARD · 5 LOGOS',
    description:
      'হাত না তুলে এক টানে নীল ভেক্টর লাইনে ৫টা ফানি ক্লায়েন্ট লোগো (সিঙ্গাড়া, বজ্রপাত, ক্রাউন, চায়ের ঢেউ, ডায়মন্ড) এঁকে লাইভ অ্যাকিউরেসি স্কোর পাও!',
    accentColor: '#DB2777',
    cardTint: '#FDF2F8',
    badgeBg: '#EC4899',
    badgeText: '#FFFFFF',
    host: CHARACTERS[2],
    hostExpr: 'mic_drop_cool',
    icon: PenTool,
    scoreUnit: 'PTS',
  },
];

const ALL_GAMES: ArcadeGameMeta[] = [FLAGSHIP_QUIZ, ...CREATIVE_MINI_GAMES];

const CATEGORY_TABS: { id: GameCategory; label: string; count: number }[] = [
  { id: 'all', label: 'All Games', count: CREATIVE_MINI_GAMES.length },
  {
    id: 'physics_action',
    label: 'Physics & Stealth',
    count: CREATIVE_MINI_GAMES.filter((g) => g.category === 'physics_action').length,
  },
  {
    id: 'arcade_classics',
    label: 'Arcade Action',
    count: CREATIVE_MINI_GAMES.filter((g) => g.category === 'arcade_classics').length,
  },
  {
    id: 'chaos_creative',
    label: 'Chaos & Creative',
    count: CREATIVE_MINI_GAMES.filter((g) => g.category === 'chaos_creative').length,
  },
];

export function GameHubScreen({
  playerProfile,
  miniGameStats,
  onSelectGame,
  onOpenProfile,
  onOpenIdCard,
}: GameHubScreenProps) {
  const [activeCategory, setActiveCategory] = useState<GameCategory>('all');
  const displayName = playerProfile.name.trim() || 'ডিজাইনার ভাই';
  const levelInfo = computeLevelInfo(playerProfile.progress.totalXp);
  const equippedFrameLevel =
    playerProfile.progress.equippedBadgeLevel !== null &&
    playerProfile.progress.equippedBadgeLevel <= levelInfo.level
      ? playerProfile.progress.equippedBadgeLevel
      : null;

  const visibleMiniGames = CREATIVE_MINI_GAMES.filter(
    (g) => activeCategory === 'all' || g.category === activeCategory
  );

  const handleLaunchRandom = () => {
    const pick = ALL_GAMES[Math.floor(Math.random() * ALL_GAMES.length)];
    onSelectGame(pick.id);
  };

  return (
    <main className="w-full max-w-[1160px] mx-auto px-3 sm:px-6 pt-2 pb-8 flex-1 flex flex-col gap-5">
      {/* TOP PLAYER ARCADE HEADER */}
      <motion.section
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="brutal-card rounded-3xl p-4 sm:p-6 bg-[#140E24] text-white border-[3px] border-[#18181B] shadow-[6px_6px_0px_#18181B]"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 sm:gap-4 text-left">
            <button
              type="button"
              onClick={onOpenProfile}
              className="shrink-0 cursor-pointer hover:scale-105 transition-transform"
              title="Open Studio Profile & 100 Milestone Frames"
            >
              <ProfileAvatar
                avatarId={playerProfile.avatarId}
                designerAvatarIndex={playerProfile.designerAvatarIndex}
                customPhotoUrl={playerProfile.customAvatarDataUrl}
                milestoneFrameLevel={equippedFrameLevel}
                size="md"
              />
            </button>

            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#B8EA14] text-[#18181B] font-mono text-[10px] font-black uppercase tracking-wider mb-1">
                <Gamepad2 className="w-3 h-3" />
                <span>V&amp;C.EXE ARCADE · 12 NEW FUN GAMES + ROAST QUIZ</span>
              </div>
              <h1 className="font-display font-black text-xl sm:text-2xl md:text-3xl leading-tight">
                স্বাগতম {displayName}! আজকে কোন ফানি গেম খেলবি?
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold">
                <span className="px-2 py-0.5 rounded-md bg-[#FFC93C] text-[#18181B]">
                  LV.{levelInfo.level} / {MAX_LEVEL}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-white/10 text-[#B8EA14]">
                  {playerProfile.progress.points ?? 0} PTS
                </span>
                <span className="text-white/65 hidden sm:inline">
                  সব গেমেই XP, Agency Points আর ১০০টা মাইলস্টোন ফ্রেম আনলক হয়!
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleLaunchRandom}
              className="brutal-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFC93C] hover:bg-[#FBBF24] text-[#18181B] font-display font-extrabold text-xs sm:text-sm cursor-pointer"
            >
              <Shuffle className="w-4 h-4" strokeWidth={2.5} />
              <span>Random Game</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenIdCard();
              }}
              className="brutal-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#B8EA14] hover:bg-[#D9F99D] text-[#18181B] font-display font-extrabold text-xs sm:text-sm cursor-pointer"
            >
              <Printer className="w-4 h-4" strokeWidth={2.5} />
              <span>ID Card</span>
            </button>
            <button
              type="button"
              onClick={onOpenProfile}
              className="brutal-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-[#FFFBF2] text-[#18181B] font-display font-bold text-xs sm:text-sm cursor-pointer"
            >
              <User className="w-4 h-4" strokeWidth={2.5} />
              <span>Profile</span>
            </button>
          </div>
        </div>
      </motion.section>

      {/* FEATURED FLAGSHIP GAME: AGENCY ROAST QUIZ */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
      >
        <div
          onClick={() => onSelectGame(FLAGSHIP_QUIZ.id)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectGame(FLAGSHIP_QUIZ.id);
            }
          }}
          style={{ backgroundColor: FLAGSHIP_QUIZ.cardTint }}
          className="group relative rounded-3xl border-[3px] border-[#18181B] shadow-[6px_6px_0px_#18181B] hover:-translate-y-1 hover:shadow-[8px_8px_0px_#18181B] transition-all p-5 sm:p-6 overflow-hidden cursor-pointer text-left"
        >
          <div className="flex flex-col md:flex-row items-center justify-between gap-5">
            <div className="flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#18181B] text-[#FFC93C] font-mono text-[10px] font-black uppercase">
                  <Sparkles className="w-3 h-3" />
                  <span>FLAGSHIP MAIN GAME</span>
                </span>
                <span
                  className="px-2.5 py-0.5 rounded-full font-mono text-[10px] font-black uppercase"
                  style={{ backgroundColor: FLAGSHIP_QUIZ.badgeBg, color: FLAGSHIP_QUIZ.badgeText }}
                >
                  {FLAGSHIP_QUIZ.genreTag}
                </span>
              </div>

              <div>
                <h2 className="font-display font-black text-2xl sm:text-3xl text-[#18181B] leading-tight">
                  {FLAGSHIP_QUIZ.title}{' '}
                  <span className="text-[#FF5A36]">— {FLAGSHIP_QUIZ.banglaTitle}</span>
                </h2>
                <p className="mt-1.5 text-sm text-[#3F3F46] leading-relaxed max-w-2xl">
                  {FLAGSHIP_QUIZ.description}
                </p>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <span className="brutal-btn inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-[#FF5A36] group-hover:bg-[#FF461F] text-white font-display font-extrabold text-sm sm:text-base">
                  <Play className="w-4 h-4 fill-white" />
                  <span>Play Agency Quiz</span>
                </span>
                {playerProfile.progress.sessionsCompleted > 0 && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-extrabold text-[#52525B]">
                    <Trophy className="w-4 h-4 text-[#F59E0B]" />
                    <span>{playerProfile.progress.sessionsCompleted} rounds completed</span>
                  </span>
                )}
              </div>
            </div>

            <div className="relative shrink-0 flex items-end justify-center gap-1 sm:gap-2">
              <img
                src={CHARACTERS[2].expressions.sarcastic_smirk}
                alt={CHARACTERS[2].satireName}
                draggable={false}
                className="w-20 h-20 sm:w-24 sm:h-24 object-contain object-bottom -mr-4 opacity-90"
              />
              <img
                src={FLAGSHIP_QUIZ.host.expressions[FLAGSHIP_QUIZ.hostExpr]}
                alt={FLAGSHIP_QUIZ.host.satireName}
                draggable={false}
                className="w-28 h-28 sm:w-36 sm:h-36 object-contain object-bottom z-10 group-hover:scale-105 transition-transform drop-shadow-[0_6px_0_rgba(24,24,27,0.16)]"
              />
              <img
                src={CHARACTERS[1].expressions.laughing}
                alt={CHARACTERS[1].satireName}
                draggable={false}
                className="w-20 h-20 sm:w-24 sm:h-24 object-contain object-bottom -ml-4 opacity-90"
              />
            </div>
          </div>
        </div>
      </motion.section>

      {/* CATEGORY FILTER TABS + 12 BRAND-NEW CREATIVE FUN MINI-GAMES */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-1">
          <div>
            <h2 className="font-display font-black text-lg sm:text-xl text-[#18181B]">
              12 Brand-New Creative Office Games ({visibleMiniGames.length} Showing)
            </h2>
            <p className="text-xs text-[#52525B] font-semibold">
              Slingshot · Drift Racing · Stealth Heist · Flappy · Stacker · Pop-Up Shooter · Snake · Brick-Breaker · Balance · Claw · Rhythm · Pen-Tool!
            </p>
          </div>

          <nav aria-label="Game categories" className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_TABS.map((tab) => {
              const active = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setActiveCategory(tab.id);
                  }}
                  className={`px-3 py-1.5 rounded-xl border-2 border-[#18181B] font-display font-extrabold text-xs transition-all cursor-pointer ${
                    active
                      ? 'bg-[#18181B] text-[#FFC93C] shadow-[3px_3px_0px_#FF5A36]'
                      : 'bg-white text-[#18181B] hover:bg-[#FFFBF2] shadow-[2px_2px_0px_#18181B]'
                  }`}
                >
                  {tab.label}{' '}
                  <span className={`ml-0.5 font-mono text-[10px] ${active ? 'text-[#B8EA14]' : 'text-[#71717A]'}`}>
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleMiniGames.map((game, idx) => {
            const Icon = game.icon;
            const stat = miniGameStats[game.id];
            return (
              <motion.article
                key={game.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.04 + idx * 0.03 }}
                onClick={() => onSelectGame(game.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectGame(game.id);
                  }
                }}
                style={{ backgroundColor: game.cardTint }}
                className="group rounded-3xl border-[2.5px] border-[#18181B] shadow-[5px_5px_0px_#18181B] hover:-translate-y-1 hover:shadow-[7px_7px_0px_#18181B] transition-all p-4 flex flex-col justify-between gap-3 cursor-pointer text-left"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[9.5px] font-black uppercase tracking-wide"
                        style={{ backgroundColor: game.badgeBg, color: game.badgeText }}
                      >
                        <Icon className="w-3 h-3 shrink-0" />
                        <span className="truncate">{game.genreTag}</span>
                      </span>
                      <h3 className="mt-2 font-display font-black text-xl text-[#18181B] leading-tight">
                        {game.title}
                      </h3>
                      <p
                        className="font-display font-extrabold text-xs sm:text-sm mt-0.5"
                        style={{ color: game.accentColor }}
                      >
                        {game.banglaTitle}
                      </p>
                    </div>

                    <div className="w-20 h-20 rounded-2xl bg-white/85 border-2 border-[#18181B] shrink-0 flex items-end justify-center overflow-hidden">
                      <img
                        src={game.host.expressions[game.hostExpr]}
                        alt={game.host.satireName}
                        draggable={false}
                        className="w-[95%] h-[95%] object-contain object-bottom group-hover:scale-110 transition-transform"
                      />
                    </div>
                  </div>

                  <p className="text-xs text-[#3F3F46] leading-relaxed">{game.description}</p>
                </div>

                <div className="pt-2.5 border-t-2 border-dashed border-[#18181B]/15 flex items-center justify-between gap-2">
                  <div className="font-mono text-[11px] font-bold text-[#52525B] truncate">
                    {stat && stat.plays > 0 ? (
                      <span className="inline-flex items-center gap-1 text-[#18181B]">
                        <Trophy className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                        <span>
                          {stat.bestScore} {game.scoreUnit} · {stat.plays}x
                        </span>
                      </span>
                    ) : (
                      <span>Host: {game.host.satireName}</span>
                    )}
                  </div>

                  <span className="brutal-btn shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#18181B] group-hover:bg-[#FF5A36] text-white font-display font-extrabold text-xs transition-colors">
                    <Play className="w-3 h-3 fill-current" />
                    <span>Play</span>
                  </span>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>

      <TermsFooter />
    </main>
  );
}
