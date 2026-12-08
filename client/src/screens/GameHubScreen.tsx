import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Clock,
  Eye,
  Flame,
  FolderSearch,
  Gamepad2,
  Hammer,
  Keyboard,
  Maximize2,
  MessageSquareWarning,
  Play,
  Printer,
  Shuffle,
  Sparkles,
  Trophy,
  User,
  Utensils,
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

type GameCategory = 'all' | 'quiz_chat' | 'arcade_reflex' | 'design_puzzle';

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

const ARCADE_GAMES: ArcadeGameMeta[] = [
  {
    id: 'roast_quiz',
    category: 'quiz_chat',
    title: 'Agency Roast Quiz',
    banglaTitle: 'অফিস পলিটিক্স বনাম তোর লজিক',
    genreTag: 'AI SATIRE QUIZ · 10 ROUNDS · NEWSPAPER',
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
  },
  {
    id: 'escape_515',
    category: 'arcade_reflex',
    title: '5:15 PM Office Escape',
    banglaTitle: 'ব্যাগ গুছিয়ে ৫:১৫-তে পালাও!',
    genreTag: 'STEALTH REFLEX · RED LIGHT / GREEN LIGHT',
    description:
      'ঘড়িতে ৫:১৪! বড় ও ছোট সাহেব চায়ে চুমুক দিলেই লিফটের দিকে দৌড়াও—চোখ ঘোরালেই স্ট্যাচু! ধরা পড়লেই “মাত্র ৫ মিনিটের আর্জেন্ট চেঞ্জ”!',
    accentColor: '#F59E0B',
    cardTint: '#FFF9E5',
    badgeBg: '#FFC93C',
    badgeText: '#18181B',
    host: CHARACTERS[1],
    hostExpr: 'checking_watch',
    icon: Clock,
    scoreUnit: 'PTS',
  },
  {
    id: 'revision_whack',
    category: 'arcade_reflex',
    title: 'Revision Whack-a-Saheb',
    banglaTitle: 'ফাইনাল ফাইলে রিভিশন ঠেকাও!',
    genreTag: '30S ARCADE SMASH · COMBO RUSH',
    description:
      'Final_v29.psd এক্সপোর্ট করার আগে ৩×৩ ডেস্ক থেকে উঁকি দেওয়া রিভিশনগুলো Ctrl+Z মেরে উড়িয়ে দাও! ফ্রি চা-সিঙ্গাড়া ধরো, Approved ফাইল ভুলেও ক্লিক কোরো না!',
    accentColor: '#0D9488',
    cardTint: '#ECFEFB',
    badgeBg: '#2EC4B6',
    badgeText: '#18181B',
    host: CHARACTERS[3],
    hostExpr: 'evil_plotting',
    icon: Hammer,
    scoreUnit: 'PTS',
  },
  {
    id: 'logo_scaler',
    category: 'design_puzzle',
    title: 'Make It Pop! Logo Scaler',
    banglaTitle: 'ক্লায়েন্টের মনমতো লোগো বড় করো!',
    genreTag: 'DESIGN SATIRE · 5 MOCKUP ROUNDS',
    description:
      '“লোগো ২০০% বড় করো, ড্রপ-শ্যাডো দাও, কালার একদম চোখ ঝলসানো পপ করুক!”—লাইভ ক্যাম্পেইন ব্যানারে মেজো সাহেবের অদ্ভুত ক্লায়েন্ট ডিমান্ড নিখুঁতভাবে মিলিয়ে দাও!',
    accentColor: '#4F46E5',
    cardTint: '#EEF2FF',
    badgeBg: '#4F46E5',
    badgeText: '#FFFFFF',
    host: CHARACTERS[2],
    hostExpr: 'sarcastic_smirk',
    icon: Maximize2,
    scoreUnit: 'PTS',
  },
  {
    id: 'seen_or_reply',
    category: 'quiz_chat',
    title: 'Boss Chat: Seen or Reply?',
    banglaTitle: 'রাত ১১টার অফিস গ্রুপ সামলাও!',
    genreTag: 'SWIPE SURVIVAL · WHATSAPP CHAOS',
    description:
      'রাত ১০:৪৫ ও শুক্রবার সকালের অফিস গ্রুপ মেসেজ! ফ্রি সিঙ্গাড়া আর বেতন এলে Reply দাও—আর ৭ মিনিটের ভয়েস নোট বা ওপেন ফাইল চাইলে সাথে সাথে Flight Mode মারো!',
    accentColor: '#E11D48',
    cardTint: '#FFF1F2',
    badgeBg: '#E11D48',
    badgeText: '#FFFFFF',
    host: CHARACTERS[0],
    hostExpr: 'sipping_tea',
    icon: MessageSquareWarning,
    scoreUnit: 'PTS',
  },
  {
    id: 'singara_catcher',
    category: 'arcade_reflex',
    title: 'Singara & Cha Catcher',
    banglaTitle: '৪টার ফ্রি নাস্তা ধরো, রিভিশন এড়াও!',
    genreTag: '30S TRAY CATCHER · 60FPS ARCADE',
    description:
      'বিকেল ৪টায় অফিস ছাদ থেকে পড়ছে গরম সিঙ্গাড়া, দুধ-চা আর বিরল কাচ্চি! ট্রে ঘুরিয়ে সব ফ্রি খাবার ধরো—কিন্তু v99 রিভিশন বোমা ও ৭ মিনিটের ভয়েস নোট থেকে বাঁচো!',
    accentColor: '#EA580C',
    cardTint: '#FFF7ED',
    badgeBg: '#F97316',
    badgeText: '#FFFFFF',
    host: CHARACTERS[1],
    hostExpr: 'sipping_tea',
    icon: Utensils,
    scoreUnit: 'PTS',
  },
  {
    id: 'ctrl_s_panic',
    category: 'arcade_reflex',
    title: 'Ctrl+S Crash Survivor',
    banglaTitle: 'ফটোশপ ক্র্যাশ হওয়ার আগেই শর্টকাট মারো!',
    genreTag: 'HOTKEY REFLEX · 16 RAM-PANIC WAVES',
    description:
      'র‍্যাম ৯৯% ফুল, লোডশেডিং আসছে—সঠিক সময়ে Ctrl+S, Ctrl+Z, Ctrl+T, Ctrl+G চাপো! কিবোর্ড বা অন-স্ক্রিন কীক্যাপে ঝড়ের গতিতে ফাইল বাঁচাও!',
    accentColor: '#DC2626',
    cardTint: '#FEF2F2',
    badgeBg: '#DC2626',
    badgeText: '#FFFFFF',
    host: CHARACTERS[0],
    hostExpr: 'facepalm',
    icon: Keyboard,
    scoreUnit: 'PTS',
  },
  {
    id: 'pixel_eye',
    category: 'design_puzzle',
    title: 'Pixel-Eye Alignment Test',
    banglaTitle: '১ পিক্সেল বাঁকা আর Comic Sans ধরো!',
    genreTag: 'DESIGNER EYE EXAM · 6 VISUAL PUZZLES',
    description:
      'ভিন্ন কালার সোয়াচ, লোগো ডেড-সেন্টার, Comic Sans ইম্পোস্টার, বাঁকা ব্যানার সোজা, Pantone ম্যাচ আর অফ-গ্রিড কার্ড—মেজো সাহেবের ৬টি ভিজ্যুয়াল পরীক্ষায় পাস করো!',
    accentColor: '#2563EB',
    cardTint: '#EFF6FF',
    badgeBg: '#2563EB',
    badgeText: '#FFFFFF',
    host: CHARACTERS[2],
    hostExpr: 'thinking',
    icon: Eye,
    scoreUnit: 'PTS',
  },
  {
    id: 'psd_memory',
    category: 'design_puzzle',
    title: 'Find Final_FINAL.psd',
    banglaTitle: '১২টা ফোল্ডারে আসল PSD জোড়া মেলাও!',
    genreTag: '3D CARD-FLIP MEMORY · 50S PUZZLE',
    description:
      'কচি সাহেবের ডেস্কটপে ১২টা কনফিউজিং ফোল্ডার! ৫০ সেকেন্ডে Final_v1.psd, Final_REAL.psd, Dudh_Cha.jpg আর Free_Singara.png-এর সব ৬ জোড়া উল্টে-পাল্টে খুঁজে বের করো!',
    accentColor: '#7C3AED',
    cardTint: '#F5F3FF',
    badgeBg: '#7C3AED',
    badgeText: '#FFFFFF',
    host: CHARACTERS[3],
    hostExpr: 'laughing',
    icon: FolderSearch,
    scoreUnit: 'PTS',
  },
];

const CATEGORY_TABS: { id: GameCategory; label: string; count: number }[] = [
  { id: 'all', label: 'All Games', count: ARCADE_GAMES.length },
  {
    id: 'arcade_reflex',
    label: 'Arcade & Reflex',
    count: ARCADE_GAMES.filter((g) => g.category === 'arcade_reflex').length,
  },
  {
    id: 'design_puzzle',
    label: 'Design & Puzzle',
    count: ARCADE_GAMES.filter((g) => g.category === 'design_puzzle').length,
  },
  {
    id: 'quiz_chat',
    label: 'Quiz & Chat',
    count: ARCADE_GAMES.filter((g) => g.category === 'quiz_chat').length,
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

  const featuredGame = ARCADE_GAMES[0];
  const showFeatured =
    activeCategory === 'all' || featuredGame.category === activeCategory;
  const visibleMiniGames = ARCADE_GAMES.slice(1).filter(
    (g) => activeCategory === 'all' || g.category === activeCategory
  );

  const handleLaunchRandom = () => {
    const pick = ARCADE_GAMES[Math.floor(Math.random() * ARCADE_GAMES.length)];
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
          {/* Player Identity + Equipped Milestone Frame */}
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
                <span>V&amp;C.EXE AGENCY ARCADE · {ARCADE_GAMES.length} PLAYABLE GAMES</span>
              </div>
              <h1 className="font-display font-black text-xl sm:text-2xl md:text-3xl leading-tight">
                স্বাগতম {displayName}! আজকে কোন অফিস গেম খেলবি?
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

          {/* Quick Hub Utility Buttons */}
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

      {/* CATEGORY FILTER TABS */}
      <nav
        aria-label="Game categories"
        className="flex flex-wrap items-center justify-between gap-2.5"
      >
        <div className="flex flex-wrap items-center gap-2">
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
                className={`px-3.5 py-1.5 rounded-xl border-2 border-[#18181B] font-display font-extrabold text-xs sm:text-sm transition-all cursor-pointer ${
                  active
                    ? 'bg-[#18181B] text-[#FFC93C] shadow-[3px_3px_0px_#FF5A36]'
                    : 'bg-white text-[#18181B] hover:bg-[#FFFBF2] shadow-[2px_2px_0px_#18181B]'
                }`}
              >
                {tab.label}{' '}
                <span
                  className={`ml-1 font-mono text-[11px] ${
                    active ? 'text-[#B8EA14]' : 'text-[#71717A]'
                  }`}
                >
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>
        <span className="font-mono text-[11px] font-bold text-[#71717A]">
          Earn XP &amp; PTS in all {ARCADE_GAMES.length} unique games!
        </span>
      </nav>

      {/* FEATURED FLAGSHIP GAME: AGENCY ROAST QUIZ */}
      {showFeatured && (
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.06 }}
      >
        <div
          onClick={() => onSelectGame(featuredGame.id)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectGame(featuredGame.id);
            }
          }}
          style={{ backgroundColor: featuredGame.cardTint }}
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
                  style={{ backgroundColor: featuredGame.badgeBg, color: featuredGame.badgeText }}
                >
                  {featuredGame.genreTag}
                </span>
              </div>

              <div>
                <h2 className="font-display font-black text-2xl sm:text-3xl text-[#18181B] leading-tight">
                  {featuredGame.title}{' '}
                  <span className="text-[#FF5A36]">— {featuredGame.banglaTitle}</span>
                </h2>
                <p className="mt-1.5 text-sm text-[#3F3F46] leading-relaxed max-w-2xl">
                  {featuredGame.description}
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

            {/* Host Character Trio Preview */}
            <div className="relative shrink-0 flex items-end justify-center gap-1 sm:gap-2">
              <img
                src={CHARACTERS[2].expressions.sarcastic_smirk}
                alt={CHARACTERS[2].satireName}
                draggable={false}
                className="w-20 h-20 sm:w-24 sm:h-24 object-contain object-bottom -mr-4 opacity-90"
              />
              <img
                src={featuredGame.host.expressions[featuredGame.hostExpr]}
                alt={featuredGame.host.satireName}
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
      )}

      {/* OFFICE MINI-GAMES ARCADE GRID */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display font-black text-lg sm:text-xl text-[#18181B]">
            Office Survival Mini-Games ({visibleMiniGames.length} Games)
          </h2>
          <span className="font-mono text-xs font-bold text-[#71717A]">
            Click any card to play!
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleMiniGames.map((game, idx) => {
            const Icon = game.icon;
            const stat = miniGameStats[game.id];
            return (
              <motion.article
                key={game.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + idx * 0.05 }}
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
                className="group rounded-3xl border-[2.5px] border-[#18181B] shadow-[5px_5px_0px_#18181B] hover:-translate-y-1 hover:shadow-[7px_7px_0px_#18181B] transition-all p-4 sm:p-5 flex flex-col justify-between gap-3 cursor-pointer text-left"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-[10px] font-black uppercase tracking-wide"
                      style={{ backgroundColor: game.badgeBg, color: game.badgeText }}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{game.genreTag}</span>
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
                    <p className="mt-1.5 text-xs sm:text-[13px] text-[#3F3F46] leading-relaxed">
                      {game.description}
                    </p>
                  </div>

                  {/* Mini-Game Boss Host Portrait */}
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-white/80 border-2 border-[#18181B] shrink-0 flex items-end justify-center overflow-hidden">
                    <img
                      src={game.host.expressions[game.hostExpr]}
                      alt={game.host.satireName}
                      draggable={false}
                      className="w-[95%] h-[95%] object-contain object-bottom group-hover:scale-108 transition-transform"
                    />
                  </div>
                </div>

                <div className="pt-2.5 border-t-2 border-dashed border-[#18181B]/15 flex items-center justify-between gap-2">
                  <div className="font-mono text-[11px] font-bold text-[#52525B]">
                    {stat && stat.plays > 0 ? (
                      <span className="inline-flex items-center gap-1.5 text-[#18181B]">
                        <Trophy className="w-3.5 h-3.5 text-[#F59E0B]" />
                        <span>
                          Best: {stat.bestScore} {game.scoreUnit} · {stat.plays}x
                        </span>
                      </span>
                    ) : (
                      <span>Host: {game.host.satireName}</span>
                    )}
                  </div>

                  <span className="brutal-btn inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#18181B] group-hover:bg-[#FF5A36] text-white font-display font-extrabold text-xs sm:text-sm transition-colors">
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Play Now</span>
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
