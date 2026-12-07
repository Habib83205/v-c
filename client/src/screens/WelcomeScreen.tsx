import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Play, Volume2 } from 'lucide-react';
import type { PlayerProfile } from '../../../shared/types';
import { CHARACTERS } from '../data/characters';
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
  accentColor: string;
  sfx: SfxName;
  quip: string;
  /** Percentage positioning matching the 4 characters on hero-banner.jpg */
  boxClass: string;
}

const HERO_HOTSPOTS: HeroHotspot[] = [
  {
    id: 'manager',
    satireName: 'বড় সাহেব',
    accentColor: '#FF5A36',
    sfx: 'haha',
    quip: '“বাহ! Portfolio দেখে মুগ্ধ হলাম... নেক্সট কোয়ার্টারে ভাববো!”',
    boxClass: 'left-[4%] top-[24%] w-[26%] h-[58%]',
  },
  {
    id: 'assistant_manager',
    satireName: 'ছোট সাহেব',
    accentColor: '#FFC93C',
    sfx: 'ga_pa_da',
    quip: '“চা খাও, রিল্যাক্স করো—কাজটা তো অলরেডি অ্যাসাইন হয়ে গেছে!”',
    boxClass: 'left-[24%] top-[4%] w-[21%] h-[46%]',
  },
  {
    id: 'team_leader',
    satireName: 'মেজো সাহেব',
    accentColor: '#3B82F6',
    sfx: 'vine_boom',
    quip: '“Final_v19 ভালো হইছে, তবে আগের কালারটা একটু পপ করে দাও!”',
    boxClass: 'left-[40%] top-[20%] w-[26%] h-[60%]',
  },
  {
    id: 'co_team_leader',
    satireName: 'কচি সাহেব',
    accentColor: '#2EC4B6',
    sfx: 'quack_huh',
    quip: '“বড় প্রজেক্ট নাই তো কী? ৩২টা ব্যানার রিসাইজ রেডি আছে!”',
    boxClass: 'left-[67%] top-[26%] w-[27%] h-[56%]',
  },
];

export function WelcomeScreen({ playerProfile, onStart, isLoading }: WelcomeScreenProps) {
  const [activeHotspot, setActiveHotspot] = useState<HeroHotspot | null>(null);

  const triggerCharacterQuip = (spot: HeroHotspot) => {
    setActiveHotspot(spot);
    soundEngine.playClip(spot.sfx, 0.96, 0, true);
  };

  return (
    <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-2 pb-6 flex-1 flex flex-col justify-between gap-4">
      {/* Main Welcome Card */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="brutal-card rounded-[30px] p-3.5 sm:p-5 md:p-6 flex flex-col items-center text-center relative overflow-hidden"
      >
        {/* Full-Width Comic Purple Ensemble Hero Poster matching user reference */}
        <div className="relative w-full aspect-[16/9] max-h-[430px] rounded-[22px] overflow-hidden border-[3px] border-[#18181B] shadow-[5px_5px_0px_#18181B] bg-[#5B21B6] select-none">
          <motion.img
            src="/assets/hero-banner.jpg?v=1"
            alt="V&C.exe — বড় সাহেব, ছোট সাহেব, মেজো সাহেব ও কচি সাহেব"
            draggable={false}
            initial={{ scale: 1.05 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="w-full h-full object-cover object-top"
          />

          {/* Subtle bottom purple depth scrim so the glossy V&C.exe pill & tagline pop with razor sharpness */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-[#3B0764]/90 via-[#4C1D95]/38 to-transparent"
          />

          {/* Interactive invisible hotspots over all 4 characters in the poster */}
          {HERO_HOTSPOTS.map((spot) => (
            <button
              key={spot.id}
              type="button"
              onClick={() => triggerCharacterQuip(spot)}
              title={`${spot.satireName} — ক্লিক করে রোস্ট শোনো!`}
              aria-label={`${spot.satireName} preview`}
              className={`absolute ${spot.boxClass} cursor-pointer rounded-full focus:outline-none hover:bg-white/10 transition-colors`}
            />
          ))}

          {/* Floating Cheeky Speech Quip when user taps any character */}
          <AnimatePresence mode="wait">
            {activeHotspot && (
              <motion.div
                key={activeHotspot.id}
                initial={{ opacity: 0, y: -10, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                className="absolute top-3 left-1/2 -translate-x-1/2 z-20 max-w-[92%] sm:max-w-[78%] px-3.5 py-2 rounded-2xl bg-white/95 border-2 border-[#18181B] shadow-[3px_3px_0px_#18181B] flex items-center gap-2 text-left"
              >
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#18181B] text-[11px] font-display font-extrabold text-[#18181B] shrink-0"
                  style={{ backgroundColor: activeHotspot.accentColor === '#FF5A36' ? '#FFE4DC' : activeHotspot.accentColor === '#FFC93C' ? '#FFF4CC' : activeHotspot.accentColor === '#3B82F6' ? '#DBEAFE' : '#CCFBF1' }}
                >
                  <Volume2 className="w-3 h-3" />
                  {activeHotspot.satireName}
                </span>
                <span className="text-xs sm:text-sm font-bold text-[#18181B] leading-snug">
                  {activeHotspot.quip}
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Glossy Chunky White-Bordered Pill Logo Overlay (`V&C.exe`) + Tagline matching reference */}
          <div className="pointer-events-none absolute inset-x-0 bottom-2.5 sm:bottom-4 flex flex-col items-center z-10 px-3">
            <motion.div
              initial={{ scale: 0.84, opacity: 0, y: 14, rotate: -3 }}
              animate={{ scale: 1, opacity: 1, y: 0, rotate: -1.8 }}
              transition={{ delay: 0.12, type: 'spring', stiffness: 320, damping: 20 }}
              className="relative inline-flex items-center justify-center px-6 sm:px-10 md:px-12 py-1.5 sm:py-2.5 rounded-full border-[4px] sm:border-[5px] border-white bg-gradient-to-b from-[#6D28D9] via-[#4C1D95] to-[#2E1065] shadow-[0_8px_0_rgba(46,16,101,0.75),0_12px_28px_rgba(24,24,27,0.45)]"
            >
              {/* Glossy top highlight sheen */}
              <span
                aria-hidden="true"
                className="absolute inset-x-4 top-1 h-2.5 sm:h-3 rounded-full bg-white/20 blur-[1px]"
              />
              <h1 className="relative font-display font-black text-3xl sm:text-5xl md:text-[58px] tracking-tight leading-none drop-shadow-[0_3px_0_rgba(24,24,27,0.75)]">
                <span className="text-white">V&amp;C</span>
                <span className="text-[#FFD43B]">.exe</span>
              </h1>
            </motion.div>

            {/* Subtitle ribbon right underneath the glossy badge */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.22 }}
              className="mt-2 sm:mt-2.5 inline-flex items-center gap-2 sm:gap-3 px-3.5 py-0.5 rounded-full bg-[#2E1065]/70 backdrop-blur-[2px]"
            >
              <span className="hidden sm:inline-block w-8 h-[2px] rounded-full bg-white/55" />
              <p className="font-display font-bold text-xs sm:text-base md:text-lg text-white tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                Talent installed. <span className="text-[#FFD43B]">Opportunity pending.</span>
              </p>
              <span className="hidden sm:inline-block w-8 h-[2px] rounded-full bg-white/55" />
            </motion.div>
          </div>
        </div>

        {/* Short Banglish hook + 4 Interactive Character Roster Chips */}
        <p className="mt-4 max-w-2xl text-sm sm:text-base text-[#3F3F46] font-semibold leading-relaxed">
          গ্রাফিক ডিজাইনারদের ক্রিয়েটিভ এজেন্সি লাইফ, প্রজেক্ট পলিটিক্স আর ৪ সাহেবের রোস্ট—যেখানে
          লজিক্যাল উত্তর প্রায়ই অফিশিয়ালি ভুল!
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {CHARACTERS.map((char) => {
            const spot = HERO_HOTSPOTS.find((h) => h.id === char.id);
            const isSelected = activeHotspot?.id === char.id;
            return (
              <motion.button
                key={char.id}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  if (spot) triggerCharacterQuip(spot);
                }}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border-2 border-[#18181B] font-display font-bold text-xs sm:text-sm cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-[#FFC93C] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                    : 'bg-white text-[#18181B] shadow-[2px_2px_0px_#18181B] hover:bg-[#FFF9E5]'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-[#18181B] shrink-0"
                  style={{ backgroundColor: char.accentColor }}
                />
                <span>{char.satireName}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Start Game CTA */}
        <div className="mt-5 sm:mt-6 flex flex-col items-center gap-2">
          <motion.button
            type="button"
            disabled={isLoading}
            onClick={onStart}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="brutal-btn inline-flex items-center justify-center gap-3 px-10 sm:px-14 py-3.5 sm:py-4 rounded-2xl bg-[#FF5A36] hover:bg-[#FF461F] text-white font-display font-extrabold text-lg sm:text-xl tracking-tight cursor-pointer"
          >
            <Play className="w-5 h-5 fill-white" strokeWidth={2.5} />
            <span>
              {playerProfile.onboarded && playerProfile.name.trim()
                ? `Start Game, ${playerProfile.name.trim()}`
                : 'Start Game'}
            </span>
          </motion.button>
          <span className="font-mono text-[11px] font-semibold text-[#71717A]">
            পোস্টারে যেকোনো সাহেবকে ক্লিক করে রোস্ট শোনো · ১০টা ফ্রেশ এজেন্সি প্রশ্ন প্রতি রাউন্ডে
          </span>
        </div>
      </motion.section>

      {/* Clean realistic footer */}
      <TermsFooter />
    </main>
  );
}
