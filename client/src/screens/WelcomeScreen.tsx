import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Gamepad2,
  Play,
  Settings,
  SlidersHorizontal,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ExpressionId, PlayerProfile } from '../../../shared/types';
import { CHARACTERS, WELCOME_CYCLE_POSES } from '../data/characters';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { SoundControlsPanel } from '../components/SoundControlsPanel';
import { TermsFooter } from '../components/TermsFooter';
import { computeLevelInfo } from '../utils/progression';
import { soundEngine, type SfxName } from '../utils/sound';

interface WelcomeScreenProps {
  playerProfile: PlayerProfile;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenProfile: () => void;
  onStart: () => void;
  isLoading: boolean;
}

type WelcomeModal = 'how_to_play' | 'characters' | 'settings' | null;

interface StudioHotspot {
  id: string;
  satireName: string;
  accentBg: string;
  sfx: SfxName;
  quip: string;
  boxClass: string;
}

const STUDIO_HOTSPOTS: StudioHotspot[] = [
  {
    id: 'manager',
    satireName: 'বড় সাহেব',
    accentBg: '#FFE4DC',
    sfx: 'haha',
    quip: '“বাহ! Portfolio দেখে মুগ্ধ হলাম... ইনক্রিমেন্ট নেক্সট কোয়ার্টারে ভাববো!”',
    boxClass: 'left-[17%] top-[14%] w-[20%] h-[56%]',
  },
  {
    id: 'team_leader',
    satireName: 'মেজো সাহেব',
    accentBg: '#DBEAFE',
    sfx: 'vine_boom',
    quip: '“Final_v19 ভালো হইছে, তবে আগের কালারটা একটু পপ করে দাও!”',
    boxClass: 'left-[35%] top-[22%] w-[22%] h-[52%]',
  },
  {
    id: 'assistant_manager',
    satireName: 'ছোট সাহেব',
    accentBg: '#FFF4CC',
    sfx: 'ga_pa_da',
    quip: '“৫:১৫-তে অফিস ছাড়বা, তবে ৫:১৪-তে আর্জেন্ট চেঞ্জ এলে বসতেই হবে!”',
    boxClass: 'left-[53%] top-[20%] w-[18%] h-[40%]',
  },
  {
    id: 'co_team_leader',
    satireName: 'কচি সাহেব',
    accentBg: '#CCFBF1',
    sfx: 'quack_huh',
    quip: '“বড় প্রজেক্ট নাই তো কী? ৩২টা ব্যানার রিসাইজ রেডি আছে!”',
    boxClass: 'left-[67%] top-[32%] w-[20%] h-[42%]',
  },
];

export function WelcomeScreen({
  playerProfile,
  soundEnabled,
  onToggleSound,
  onOpenProfile,
  onStart,
  isLoading,
}: WelcomeScreenProps) {
  const [activeModal, setActiveModal] = useState<WelcomeModal>(null);
  const [activeHotspot, setActiveHotspot] = useState<StudioHotspot | null>(null);
  const [poseCycleMap, setPoseCycleMap] = useState<Record<string, number>>({});

  const levelInfo = computeLevelInfo(playerProfile.progress.totalXp);

  const triggerHotspot = (spot: StudioHotspot) => {
    setActiveHotspot(spot);
    soundEngine.playClip(spot.sfx, 0.95, 0, true);
  };

  const getCharModalExpr = (charId: string, defaultExpr: ExpressionId): ExpressionId => {
    const count = poseCycleMap[charId];
    if (typeof count === 'number') {
      return WELCOME_CYCLE_POSES[count % WELCOME_CYCLE_POSES.length];
    }
    return defaultExpr;
  };

  return (
    <div className="relative w-full h-screen min-h-[540px] overflow-hidden bg-[#140E24] select-none flex flex-col justify-between">
      {/* FULL-BLEED BORDERLESS 16:9 CINEMATIC AGENCY STUDIO KEY ART */}
      <motion.img
        src="/assets/hero-banner.jpg?v=2"
        alt="V&C.exe — Creative Agency Studio with বড় সাহেব, মেজো সাহেব, ছোট সাহেব ও কচি সাহেব"
        draggable={false}
        initial={{ scale: 1.04, opacity: 0.85 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* Subtle cinematic top & bottom gradient scrims so crisp typography & controls pop effortlessly */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[34%] bg-gradient-to-b from-[#0E091C]/82 via-[#191033]/35 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-t from-[#0D0819]/90 via-[#160F29]/45 to-transparent"
      />

      {/* Invisible interactive character hotspots on the studio scene */}
      <div className="absolute inset-0 z-10 pointer-events-none">
        {STUDIO_HOTSPOTS.map((spot) => (
          <button
            key={spot.id}
            type="button"
            onClick={() => triggerHotspot(spot)}
            title={`${spot.satireName} — ক্লিক করে রোস্ট শোনো!`}
            aria-label={spot.satireName}
            className={`pointer-events-auto absolute ${spot.boxClass} rounded-full cursor-pointer focus:outline-none`}
          />
        ))}
      </div>

      {/* FLOATING DARK-GLASS TOP HUD (ZERO BORDERS / FULL-WIDTH) */}
      <header className="relative z-20 w-full px-4 sm:px-7 pt-4 sm:pt-5 flex items-center justify-between gap-3">
        {/* Top-Left Gamepad Brand Pill */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setActiveModal('how_to_play');
          }}
          title="V&C.exe — How to Play"
          className="inline-flex items-center justify-center w-12 h-10 sm:w-14 sm:h-11 rounded-full bg-[#120D22]/80 backdrop-blur-md border border-white/25 hover:border-[#FFD43B] text-[#FFD43B] shadow-[0_6px_20px_rgba(0,0,0,0.4)] transition-all hover:scale-105 cursor-pointer"
        >
          <Gamepad2 className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2.25} />
        </button>

        {/* Top-Right Profile Pill + Audio Toggle + Settings Gear */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onOpenProfile}
            title="Open Studio Profile, Badges & Settings"
            className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-[#120D22]/80 backdrop-blur-md border border-white/25 hover:border-[#FFD43B] text-white shadow-[0_6px_20px_rgba(0,0,0,0.4)] transition-all hover:scale-[1.02] cursor-pointer"
          >
            <ProfileAvatar
              avatarId={playerProfile.avatarId}
              designerAvatarIndex={playerProfile.designerAvatarIndex}
              customPhotoUrl={playerProfile.customAvatarDataUrl}
              size="xs"
              className="!rounded-full !border-white/70"
            />
            <span className="max-w-[110px] truncate font-display font-bold text-xs sm:text-sm text-white">
              {playerProfile.onboarded && playerProfile.name.trim()
                ? playerProfile.name.trim()
                : 'Profile'}
            </span>
            <span className="font-mono text-[10px] sm:text-[11px] font-black px-2 py-0.5 rounded-full bg-[#FFD43B] text-[#18181B]">
              Lv. {levelInfo.level}
            </span>
            <span
              className={`hidden sm:inline-block font-mono text-[10px] font-black px-2 py-0.5 rounded-full ${
                (playerProfile.progress.points ?? 0) >= 0
                  ? 'bg-[#B8EA14] text-[#18181B]'
                  : 'bg-[#FF5A36] text-white'
              }`}
            >
              {playerProfile.progress.points ?? 0} PTS
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            title={soundEnabled ? 'Sound: ON' : 'Sound: MUTED'}
            className={`inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full backdrop-blur-md border shadow-[0_6px_20px_rgba(0,0,0,0.4)] transition-all hover:scale-105 cursor-pointer ${
              soundEnabled
                ? 'bg-[#120D22]/80 border-white/25 text-white hover:border-[#2EC4B6]'
                : 'bg-[#E11D48]/85 border-white/40 text-white'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.25} />
            ) : (
              <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.25} />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setActiveModal('settings');
            }}
            aria-label="Audio & Volume Settings"
            title="Audio & Volume Settings"
            className="inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#120D22]/80 backdrop-blur-md border border-white/25 hover:border-[#FFD43B] text-white shadow-[0_6px_20px_rgba(0,0,0,0.4)] transition-all hover:scale-105 cursor-pointer"
          >
            <Settings className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.25} />
          </button>
        </div>
      </header>

      {/* TOP-CENTER HERO LOGO & TAGLINE (EXACT REFERENCE ANGLE & HIGHLIGHTER TAPE!) */}
      <div className="pointer-events-none relative z-20 flex flex-col items-center text-center -mt-4 sm:-mt-8 px-4">
        <motion.div
          initial={{ opacity: 0, y: -14, scale: 0.92, rotate: -3 }}
          animate={{ opacity: 1, y: 0, scale: 1, rotate: -2.2 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative inline-flex items-baseline"
        >
          <h1 className="font-display font-black text-5xl sm:text-7xl md:text-[82px] tracking-tight leading-none drop-shadow-[0_6px_16px_rgba(0,0,0,0.65)]">
            <span className="text-white">V&amp;C</span>
            <span className="relative inline-block text-[#FFD43B] ml-0.5">
              .exe
              {/* Neon pink comic brush underline under .exe matching reference */}
              <span
                aria-hidden="true"
                className="absolute -bottom-1 left-0 right-0 h-1.5 sm:h-2 rounded-full bg-[#FF2E7E] -rotate-1"
              />
            </span>
          </h1>

          {/* Comic yellow burst ticks top-right of .exe */}
          <svg
            viewBox="0 0 42 42"
            aria-hidden="true"
            className="w-7 h-7 sm:w-9 sm:h-9 -ml-1 -mt-6 self-start text-[#FFD43B] drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
            fill="currentColor"
          >
            <rect x="6" y="4" width="6" height="16" rx="3" transform="rotate(-18 6 4)" />
            <rect x="19" y="10" width="6" height="16" rx="3" transform="rotate(24 19 10)" />
            <rect x="20" y="25" width="15" height="6" rx="3" transform="rotate(8 20 25)" />
          </svg>
        </motion.div>

        {/* Cream-Yellow Highlighter Tagline Strip matching reference */}
        <motion.div
          initial={{ opacity: 0, y: 8, rotate: -1.5 }}
          animate={{ opacity: 1, y: 0, rotate: -1.2 }}
          transition={{ delay: 0.14, duration: 0.45 }}
          className="mt-2.5 sm:mt-3 px-4 sm:px-6 py-1 sm:py-1.5 bg-[#FFF3B0] text-[#18181B] shadow-[0_6px_18px_rgba(0,0,0,0.45)] -skew-x-3"
        >
          <p className="font-display font-extrabold text-xs sm:text-base md:text-lg tracking-tight skew-x-3">
            Talent installed. Opportunity pending.
          </p>
        </motion.div>

        {/* Optional floating roast quip when user taps a character in the studio */}
        <AnimatePresence mode="wait">
          {activeHotspot && (
            <motion.div
              key={activeHotspot.id}
              initial={{ opacity: 0, y: -6, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.94 }}
              className="pointer-events-auto mt-3 max-w-lg px-3.5 py-2 rounded-2xl bg-[#120D22]/90 backdrop-blur-md border border-white/25 shadow-[0_10px_25px_rgba(0,0,0,0.5)] flex items-center gap-2 text-left"
            >
              <span
                className="px-2 py-0.5 rounded-full text-[11px] font-display font-extrabold text-[#18181B] shrink-0"
                style={{ backgroundColor: activeHotspot.accentBg }}
              >
                {activeHotspot.satireName}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-white leading-snug">
                {activeHotspot.quip}
              </span>
              <button
                type="button"
                onClick={() => setActiveHotspot(null)}
                className="text-white/60 hover:text-white ml-1 cursor-pointer"
                aria-label="Dismiss quip"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Spacer allowing the 4 agency characters in center frame to shine unobstructed */}
      <div className="flex-1" />

      {/* BOTTOM ACTION DOCK: GLOWING YELLOW START GAME BUTTON + GHOST NAVIGATION PILLS */}
      <footer className="relative z-20 w-full px-4 pb-4 sm:pb-6 flex flex-col items-center gap-4">
        {/* Chunky Glossy Yellow Start Game CTA with Neon Pink Rim & Comic Sparks (exact reference!) */}
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 320, damping: 22 }}
          className="relative"
        >
          <motion.button
            type="button"
            disabled={isLoading}
            onClick={onStart}
            whileHover={{ scale: 1.04, y: -2 }}
            whileTap={{ scale: 0.97, y: 2 }}
            className="relative inline-flex items-center justify-center gap-3 px-10 sm:px-14 py-3.5 sm:py-4 rounded-full bg-gradient-to-b from-[#FFE659] via-[#FFD21E] to-[#FFB300] border-[3px] border-[#18181B] shadow-[0_7px_0_#FF2E7E,0_14px_32px_rgba(0,0,0,0.55)] text-[#18181B] font-display font-black text-xl sm:text-2xl md:text-[28px] tracking-tight cursor-pointer"
          >
            {/* Subtle glossy top sheen */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-1.5 h-2 rounded-full bg-white/55 blur-[0.5px]"
            />
            <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-[#18181B]" strokeWidth={2.5} />
            <span>Start Game</span>
          </motion.button>

          {/* 3 comic yellow spark ticks on top-right of Start Game button */}
          <svg
            viewBox="0 0 36 36"
            aria-hidden="true"
            className="pointer-events-none absolute -top-3.5 -right-5 w-7 h-7 text-[#FFD43B] drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
            fill="currentColor"
          >
            <rect x="4" y="3" width="5" height="13" rx="2.5" transform="rotate(-12 4 3)" />
            <rect x="16" y="7" width="5" height="13" rx="2.5" transform="rotate(28 16 7)" />
            <rect x="16" y="21" width="13" height="5" rx="2.5" transform="rotate(10 16 21)" />
          </svg>
        </motion.div>

        {/* Bottom Glass Pill Bar: How to Play | Characters | Settings */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setActiveModal('how_to_play');
            }}
            className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full bg-[#120D22]/75 backdrop-blur-md border border-white/30 hover:border-[#FFD43B] hover:bg-[#120D22]/90 text-white font-display font-bold text-xs sm:text-sm shadow-[0_6px_16px_rgba(0,0,0,0.4)] transition-all cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#FFD43B]" />
            <span>How to Play</span>
          </button>

          <span className="hidden sm:inline-block w-px h-5 bg-white/30" aria-hidden="true" />

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setActiveModal('characters');
            }}
            className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full bg-[#120D22]/75 backdrop-blur-md border border-white/30 hover:border-[#FFD43B] hover:bg-[#120D22]/90 text-white font-display font-bold text-xs sm:text-sm shadow-[0_6px_16px_rgba(0,0,0,0.4)] transition-all cursor-pointer"
          >
            <Users className="w-4 h-4 text-[#2EC4B6]" />
            <span>Characters</span>
          </button>

          <span className="hidden sm:inline-block w-px h-5 bg-white/30" aria-hidden="true" />

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setActiveModal('settings');
            }}
            className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full bg-[#120D22]/75 backdrop-blur-md border border-white/30 hover:border-[#FFD43B] hover:bg-[#120D22]/90 text-white font-display font-bold text-xs sm:text-sm shadow-[0_6px_16px_rgba(0,0,0,0.4)] transition-all cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#FF5A36]" />
            <span>Settings</span>
          </button>
        </div>

        {/* Subtle Terms & Conditions Trigger (opens the Glitch Auto-Roast Modal!) */}
        <div className="[&_button]:text-white/60 [&_button:hover]:text-white">
          <TermsFooter />
        </div>
      </footer>

      {/* ==================== INTERACTIVE MODALS ==================== */}
      <AnimatePresence>
        {activeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveModal(null)}
            className="fixed inset-0 z-50 bg-[#0B0714]/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 360, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl brutal-card rounded-3xl p-5 sm:p-7 text-left max-h-[88vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between gap-3 pb-3.5 border-b-2 border-dashed border-[#E4E4E7] mb-4">
                <span className="font-display font-extrabold text-xl text-[#18181B]">
                  {activeModal === 'how_to_play'
                    ? 'কীভাবে খেলবে V&C.exe?'
                    : activeModal === 'characters'
                      ? 'The Saheb Squad — ৪ সাহেবের পরিচয়'
                      : 'Audio & Volume Settings'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setActiveModal(null);
                  }}
                  className="w-8 h-8 rounded-xl border-2 border-[#18181B] bg-[#F4F4F5] hover:bg-[#FFC93C] flex items-center justify-center cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" strokeWidth={2.5} />
                </button>
              </div>

              {/* 1. HOW TO PLAY */}
              {activeModal === 'how_to_play' && (
                <div className="space-y-3 text-sm text-[#27272A]">
                  {[
                    {
                      num: '01',
                      title: 'নিজের Agency ID বানাও ও 750 PTS গ্র্যান্ট নাও',
                      desc: 'প্রথমবার ঢুকলে ৩ ধাপে নাম, ছবি আর ডেজিগনেশন সেট করে অফিশিয়াল সিল-ছাপ্পড়সহ ঝুলন্ত Agency ID Card প্রিন্ট করো (বড় সাহেব +500 ও ছোট সাহেব +250 = 750 PTS ফ্রি!)।',
                    },
                    {
                      num: '02',
                      title: '১০টা ক্রিয়েটিভ এজেন্সি প্রশ্নের মুখোমুখি হও',
                      desc: 'প্রতিটি রাউন্ডে প্রজেক্ট অ্যাসাইনমেন্ট, রিভিশন আর অফিস পলিটিক্স নিয়ে ১০টা টাটকা Banglish প্রশ্ন আসবে। মনে রেখো—এখানে লজিক্যাল উত্তর প্রায়ই অফিশিয়ালি ভুল!',
                    },
                    {
                      num: '03',
                      title: '৪ সাহেবের রোস্ট হজম করো, XP ও Points জমাও',
                      desc: 'উত্তর দিলেই বড় সাহেব, ছোট সাহেব, মেজো সাহেব বা কচি সাহেব হাজির হয়ে তোকে রোস্ট করবেন! XP জমিয়ে লেভেল ১ থেকে ৯৯৯ পর্যন্ত ওঠো আর প্রতি ১০ লেভেলে ইউনিক রোস্ট ব্যাজ আনলক করো।',
                    },
                    {
                      num: '04',
                      title: 'রাউন্ড শেষে প্রিন্ট হবে তোর নামে বাংলাদেশি পত্রিকা!',
                      desc: 'কুইজ শেষ হলেই প্রেস থেকে তোর ছবি ও বড় হেডলাইনসহ দৈনিক পত্রিকার প্রথম পাতা প্রিন্ট হবে—ডাউনলোড ও শেয়ার করে বন্ধুদের ফ্লেক্স করো!',
                    },
                  ].map((step) => (
                    <div
                      key={step.num}
                      className="rounded-2xl bg-[#FFFBF2] border-2 border-[#18181B] p-3.5 flex gap-3 items-start"
                    >
                      <span className="shrink-0 font-mono text-xs font-black px-2 py-1 rounded-lg bg-[#18181B] text-[#FFC93C]">
                        {step.num}
                      </span>
                      <div>
                        <h3 className="font-display font-extrabold text-sm sm:text-base text-[#18181B]">
                          {step.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#52525B] mt-0.5 leading-relaxed">
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 2. MEET THE 4 CHARACTERS */}
              {activeModal === 'characters' && (
                <div className="space-y-3">
                  <p className="text-xs sm:text-sm text-[#52525B]">
                    যেকোনো সাহেবের কার্ডে ক্লিক করে তার আলাদা আলাদা পোজ আর কমেডি সাউন্ড প্রিভিউ করো!
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {CHARACTERS.map((char) => {
                      const expr = getCharModalExpr(char.id, char.defaultExpression);
                      return (
                        <button
                          key={char.id}
                          type="button"
                          onClick={() => {
                            const next = (poseCycleMap[char.id] ?? -1) + 1;
                            setPoseCycleMap((prev) => ({ ...prev, [char.id]: next }));
                            soundEngine.playExpressionCue(
                              WELCOME_CYCLE_POSES[next % WELCOME_CYCLE_POSES.length]
                            );
                          }}
                          className="rounded-2xl border-2 border-[#18181B] shadow-[3px_3px_0px_#18181B] p-2.5 flex flex-col items-center hover:-translate-y-1 transition-transform cursor-pointer"
                          style={{ backgroundColor: char.surfaceTint }}
                        >
                          <img
                            src={char.expressions[expr]}
                            alt={char.satireName}
                            draggable={false}
                            className="w-28 h-28 object-contain object-bottom"
                          />
                          <span className="mt-1.5 px-2.5 py-0.5 rounded-full bg-white border-[1.5px] border-[#18181B] font-display font-extrabold text-xs text-[#18181B]">
                            {char.satireName}
                          </span>
                          <span className="mt-0.5 font-mono text-[10px] font-bold text-[#52525B]">
                            {char.roleTitle}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 3. AUDIO & VOLUME SETTINGS */}
              {activeModal === 'settings' && <SoundControlsPanel />}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
