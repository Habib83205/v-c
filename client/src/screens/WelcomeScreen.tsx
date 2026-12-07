import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Play, Volume2 } from 'lucide-react';
import type { PlayerProfile } from '../../../shared/types';
import { TermsFooter } from '../components/TermsFooter';
import { soundEngine, type SfxName } from '../utils/sound';

interface WelcomeScreenProps {
  playerProfile: PlayerProfile;
  onStart: () => void;
  isLoading: boolean;
}

interface HeroHotspot {
  id: string;
  satireName: string;
  accentBg: string;
  sfx: SfxName;
  quip: string;
  /** Percentage positioning matching the 4 characters on full 16:9 hero-banner.jpg */
  boxClass: string;
}

const HERO_HOTSPOTS: HeroHotspot[] = [
  {
    id: 'manager',
    satireName: 'বড় সাহেব',
    accentBg: '#FFE4DC',
    sfx: 'haha',
    quip: '“বাহ! Portfolio দেখে মুগ্ধ হলাম... নেক্সট কোয়ার্টারে ভাববো!”',
    boxClass: 'left-[4%] top-[24%] w-[26%] h-[62%]',
  },
  {
    id: 'assistant_manager',
    satireName: 'ছোট সাহেব',
    accentBg: '#FFF4CC',
    sfx: 'ga_pa_da',
    quip: '“চা খাও, রিল্যাক্স করো—কাজটা তো অলরেডি অ্যাসাইন হয়ে গেছে!”',
    boxClass: 'left-[24%] top-[4%] w-[21%] h-[46%]',
  },
  {
    id: 'team_leader',
    satireName: 'মেজো সাহেব',
    accentBg: '#DBEAFE',
    sfx: 'vine_boom',
    quip: '“Final_v19 ভালো হইছে, তবে আগের কালারটা একটু পপ করে দাও!”',
    boxClass: 'left-[40%] top-[20%] w-[26%] h-[62%]',
  },
  {
    id: 'co_team_leader',
    satireName: 'কচি সাহেব',
    accentBg: '#CCFBF1',
    sfx: 'quack_huh',
    quip: '“বড় প্রজেক্ট নাই তো কী? ৩২টা ব্যানার রিসাইজ রেডি আছে!”',
    boxClass: 'left-[67%] top-[26%] w-[27%] h-[58%]',
  },
];

export function WelcomeScreen({ playerProfile, onStart, isLoading }: WelcomeScreenProps) {
  const [activeHotspot, setActiveHotspot] = useState<HeroHotspot | null>(null);

  const triggerCharacterQuip = (spot: HeroHotspot) => {
    setActiveHotspot(spot);
    soundEngine.playClip(spot.sfx, 0.96, 0, true);
  };

  return (
    <main className="w-full max-w-[1160px] mx-auto px-3 sm:px-6 pt-1.5 pb-5 flex-1 flex flex-col justify-between gap-4">
      {/* Clean Full-Width Hero Card — Edge-to-Edge Uncropped 16:9 Banner + Start Button */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="brutal-card rounded-[28px] overflow-hidden flex flex-col items-center text-center relative w-full"
      >
        {/* Full-Width, 100% Uncropped Comic Ensemble Hero Banner (exact 1376x768 ratio) */}
        <div className="relative w-full aspect-[1376/768] bg-[#5B21B6] select-none border-b-[3px] border-[#18181B] overflow-hidden">
          <motion.img
            src="/assets/hero-banner.jpg?v=1"
            alt="V&C.exe — বড় সাহেব, ছোট সাহেব, মেজো সাহেব ও কচি সাহেব"
            draggable={false}
            initial={{ opacity: 0.92 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="block w-full h-full object-fill"
          />

          {/* Subtle bottom purple gradient scrim behind logo pill so banner stays clean */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-t from-[#2E1065]/92 via-[#4C1D95]/32 to-transparent"
          />

          {/* Invisible interactive hotspots over all 4 characters in the poster */}
          {HERO_HOTSPOTS.map((spot) => (
            <button
              key={spot.id}
              type="button"
              onClick={() => triggerCharacterQuip(spot)}
              title={`${spot.satireName}`}
              aria-label={`${spot.satireName} preview`}
              className={`absolute ${spot.boxClass} cursor-pointer rounded-full focus:outline-none hover:bg-white/10 transition-colors`}
            />
          ))}

          {/* Glossy Chunky White-Bordered Pill Logo Overlay (`V&C.exe`) + Tagline tucked cleanly at bottom */}
          <div className="pointer-events-none absolute inset-x-0 bottom-2 sm:bottom-3.5 md:bottom-4 flex flex-col items-center z-10 px-3">
            <motion.div
              initial={{ scale: 0.86, opacity: 0, y: 12, rotate: -2.5 }}
              animate={{ scale: 1, opacity: 1, y: 0, rotate: -1.5 }}
              transition={{ delay: 0.1, type: 'spring', stiffness: 320, damping: 20 }}
              className="relative inline-flex items-center justify-center px-6 sm:px-10 md:px-12 py-1 sm:py-2 rounded-full border-[3px] sm:border-[4px] border-white bg-gradient-to-b from-[#6D28D9] via-[#4C1D95] to-[#2E1065] shadow-[0_6px_0_rgba(46,16,101,0.8),0_10px_24px_rgba(24,24,27,0.45)]"
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-4 top-1 h-2 sm:h-2.5 rounded-full bg-white/20 blur-[1px]"
              />
              <h1 className="relative font-display font-black text-2xl sm:text-4xl md:text-5xl tracking-tight leading-none drop-shadow-[0_3px_0_rgba(24,24,27,0.75)]">
                <span className="text-white">V&amp;C</span>
                <span className="text-[#FFD43B]">.exe</span>
              </h1>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18 }}
              className="mt-1.5 sm:mt-2 inline-flex items-center gap-2 sm:gap-3 px-3 py-0.5 rounded-full bg-[#2E1065]/75 backdrop-blur-[2px]"
            >
              <span className="hidden sm:inline-block w-8 h-[2px] rounded-full bg-white/55" />
              <p className="font-display font-bold text-[11px] sm:text-sm md:text-base text-white tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                Talent installed. <span className="text-[#FFD43B]">Opportunity pending.</span>
              </p>
              <span className="hidden sm:inline-block w-8 h-[2px] rounded-full bg-white/55" />
            </motion.div>
          </div>
        </div>

        {/* Clean Action Area — Only Start Game button (plus optional speech toast when user taps a character) */}
        <div className="w-full px-5 py-5 sm:py-6 flex flex-col items-center gap-3.5 bg-white">
          <AnimatePresence mode="wait">
            {activeHotspot && (
              <motion.div
                key={activeHotspot.id}
                initial={{ opacity: 0, y: -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                className="max-w-2xl px-4 py-2 rounded-2xl bg-[#FFFBF2] border-2 border-[#18181B] shadow-[3px_3px_0px_#18181B] flex items-center gap-2.5 text-left"
              >
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-[#18181B] text-xs font-display font-extrabold text-[#18181B] shrink-0"
                  style={{ backgroundColor: activeHotspot.accentBg }}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  {activeHotspot.satireName}
                </span>
                <span className="text-xs sm:text-sm font-bold text-[#18181B] leading-snug">
                  {activeHotspot.quip}
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button
            type="button"
            disabled={isLoading}
            onClick={onStart}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="brutal-btn inline-flex items-center justify-center gap-3 px-12 sm:px-16 py-3.5 sm:py-4 rounded-2xl bg-[#FF5A36] hover:bg-[#FF461F] text-white font-display font-extrabold text-lg sm:text-xl tracking-tight cursor-pointer"
          >
            <Play className="w-5 h-5 fill-white" strokeWidth={2.5} />
            <span>
              {playerProfile.onboarded && playerProfile.name.trim()
                ? `Start Game, ${playerProfile.name.trim()}`
                : 'Start Game'}
            </span>
          </motion.button>
        </div>
      </motion.section>

      {/* Clean realistic footer */}
      <TermsFooter />
    </main>
  );
}
