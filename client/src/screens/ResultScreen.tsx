import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Download,
  Printer,
  RotateCcw,
  Share2,
} from 'lucide-react';
import type {
  AchievementResult,
  CharacterDefinition,
  PlayerProfile,
} from '../../../shared/types';
import { resolvePlayerPortrait } from '../components/ProfileAvatar';
import { MilestoneBadgeIcon } from '../components/MilestoneBadge';
import { TermsFooter } from '../components/TermsFooter';
import {
  MAX_LEVEL,
  computeLevelInfo,
  type MilestoneBadge,
} from '../utils/progression';
import {
  generateNewspaperEdition,
  toBanglaDigits,
} from '../utils/newspaperGenerator';
import { downloadNewspaperPng, shareNewspaper } from '../utils/newspaperExport';
import { soundEngine } from '../utils/sound';

interface ResultScreenProps {
  achievement: AchievementResult;
  featuredCharacter: CharacterDefinition;
  playerProfile: PlayerProfile;
  sessionXpEarned: number;
  sessionPointsDelta: number;
  sessionUnlockedBadges: MilestoneBadge[];
  onOpenProfile: () => void;
  onPlayAgain: () => void;
  isStartingAgain: boolean;
}

export function ResultScreen({
  achievement,
  featuredCharacter,
  playerProfile,
  sessionXpEarned,
  sessionPointsDelta,
  sessionUnlockedBadges,
  onOpenProfile,
  onPlayAgain,
  isStartingAgain,
}: ResultScreenProps) {
  const [printRun, setPrintRun] = useState(0);
  const [isPrinting, setIsPrinting] = useState(true);
  const [savingPng, setSavingPng] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);

  const displayName = playerProfile.name.trim() || 'ডিজাইনার ভাই';
  const portrait = resolvePlayerPortrait(playerProfile);
  const levelInfo = computeLevelInfo(playerProfile.progress.totalXp);

  // Fresh Bangladeshi broadsheet edition generated on every quiz completion
  const edition = useMemo(
    () =>
      generateNewspaperEdition(
        achievement,
        featuredCharacter,
        playerProfile,
        sessionXpEarned,
        sessionPointsDelta
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [achievement.title, achievement.statusLine, featuredCharacter.id]
  );

  const showToast = (msg: string) => {
    if (!msg) return;
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  // Choreographed right-to-left rotary press ticks + finish chime
  useEffect(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setIsPrinting(true);

    soundEngine.playClip('pop_click', 0.52, 160);
    soundEngine.playClip('pop_click', 0.52, 620);
    soundEngine.playClip('pop_click', 0.55, 1080);
    soundEngine.playClip('pop_click', 0.58, 1540);
    soundEngine.playClip('whistle_zing', 0.45, 1980);

    const tDone = window.setTimeout(() => {
      setIsPrinting(false);
      soundEngine.playClip('ding', 0.9, 0);
    }, 2400);

    timersRef.current = [tDone];
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, [printRun]);

  const handleDownloadNewspaper = async () => {
    if (savingPng) return;
    setSavingPng(true);
    try {
      await downloadNewspaperPng(
        edition,
        achievement,
        playerProfile,
        sessionXpEarned,
        sessionPointsDelta
      );
      soundEngine.playClip('ding', 0.95);
      showToast('High-res Newspaper PNG downloaded!');
    } catch {
      soundEngine.playLogicalWrong();
      showToast('Download failed — please retry.');
    } finally {
      setSavingPng(false);
    }
  };

  const handleShareNewspaper = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      const msg = await shareNewspaper(
        edition,
        achievement,
        playerProfile,
        sessionXpEarned,
        sessionPointsDelta
      );
      if (msg) {
        soundEngine.playClip('ding', 0.95);
        showToast(msg);
      }
    } catch {
      soundEngine.playLogicalWrong();
    } finally {
      setSharing(false);
    }
  };

  const handleReprint = () => {
    soundEngine.playClick();
    setPrintRun((n) => n + 1);
  };

  return (
    <main className="w-full max-w-7xl mx-auto px-3 sm:px-6 flex-1 flex flex-col justify-between py-2.5 sm:py-4 gap-4">
      {/* FULL-PAGE-WIDTH BANGLADESHI NEWSPAPER PRINTING PRESS STAGE */}
      <section className="w-full">
        <div className="relative rounded-3xl border-[3px] border-[#18181B] shadow-[6px_6px_0px_#18181B] bg-[#27272A] p-2.5 sm:p-4 pr-7 sm:pr-10 overflow-hidden">
          {/* Press Top Ribbon */}
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="inline-flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isPrinting ? 'bg-[#FF5A36] animate-ping' : 'bg-[#2EC4B6]'
                }`}
              />
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-white">
                {isPrinting
                  ? `ROTARY PRESS ACTIVE · PRINTING ${edition.mastheadName}...`
                  : `${edition.mastheadName} · সংখ্যা #${toBanglaDigits(edition.editionNumber)}`}
              </span>
            </div>
            <button
              type="button"
              onClick={handleReprint}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[#FFC93C] font-mono text-[10px] font-bold cursor-pointer transition-colors"
            >
              <Printer className="w-3 h-3" />
              <span>Re-Print Press</span>
            </button>
          </div>

          {/* Right-Edge Mechanical Rotary Press Feed Slot */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 inset-y-0 w-6 sm:w-8 z-30 bg-gradient-to-l from-[#09090B] via-[#18181B] to-[#27272A] border-l-[3px] border-[#3F3F46] shadow-[-8px_0_20px_rgba(0,0,0,0.65)] flex flex-col items-center justify-center gap-3"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isPrinting ? 'bg-[#B8EA14] animate-pulse' : 'bg-[#2EC4B6]'
              }`}
            />
            <span
              className="font-mono text-[8px] font-extrabold tracking-widest text-[#A1A1AA] uppercase"
              style={{ writingMode: 'vertical-rl' }}
            >
              PRESS SLOT
            </span>
            <span className="w-1 h-16 rounded-full bg-[#09090B] border border-[#52525B]" />
          </div>

          {/* Overflow-clipped Viewport: Newspaper Emerges Slowly Right -> Left */}
          <div className="overflow-hidden rounded-xl">
            <motion.article
              key={`news-print-${printRun}`}
              initial={{ x: '104%' }}
              animate={{
                x: ['104%', '82%', '59%', '36%', '14%', '0%'],
              }}
              transition={{
                duration: 2.35,
                times: [0, 0.2, 0.42, 0.64, 0.85, 1],
                ease: ['easeOut', 'easeInOut', 'easeOut', 'easeInOut', 'easeOut'],
              }}
              className="w-full bg-[#FCFAF4] text-[#18181B] border border-[#D4D0C4] shadow-[0_14px_30px_rgba(0,0,0,0.45)] p-4 sm:p-6 md:p-8 text-left"
            >
              {/* 1. AUTHENTIC BANGLADESHI BROADSHEET MASTHEAD */}
              <header className="text-center pb-2.5 border-b-[2.5px] border-[#18181B]">
                <div className="flex items-baseline justify-center gap-2.5 sm:gap-4 flex-wrap">
                  <span className="font-display font-black text-4xl sm:text-6xl md:text-7xl leading-none tracking-tight text-[#C81E35]">
                    {edition.mastheadLeft}
                  </span>
                  <span className="font-display font-black text-4xl sm:text-6xl md:text-7xl leading-none tracking-tight text-[#18181B]">
                    {edition.mastheadRight}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] sm:text-xs font-bold text-[#52525B] tracking-wide">
                  {edition.mastheadTagline}
                </p>
              </header>

              {/* 2. METADATA STRIP */}
              <div className="mt-1 py-1.5 border-t border-b border-[#3F3F46] flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
                <span className="font-bold text-[#18181B]">{edition.dateLineBn}</span>
                <span className="text-[#52525B] hidden md:inline">{edition.priceLine}</span>
                <span className="font-mono font-extrabold text-[#C81E35]">{edition.website}</span>
                <span className="text-[#52525B] font-semibold">{edition.pagesLabel}</span>
              </div>

              {/* 3. TOP 3 COLOR-BLOCK PROMO STRIPS */}
              <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {edition.topPromos.map((promo, idx) => (
                  <div
                    key={idx}
                    className="relative flex items-stretch justify-between overflow-hidden text-white min-h-[88px]"
                    style={{ backgroundColor: promo.bg }}
                  >
                    <div className="flex-1 p-3 pr-2 flex flex-col justify-between">
                      <p className="font-bold text-xs sm:text-sm leading-snug line-clamp-3">
                        {promo.headline}
                      </p>
                      <span className="mt-1.5 text-[10px] font-semibold opacity-90">
                        {promo.section} · {promo.page}
                      </span>
                    </div>
                    <div className="w-20 sm:w-24 bg-white/15 flex items-end justify-center shrink-0 pt-1">
                      <img
                        src={promo.character.expressions[promo.expression]}
                        alt={promo.character.satireName}
                        draggable={false}
                        className="w-18 h-18 sm:w-22 sm:h-22 object-contain object-bottom"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* 4. GIANT FULL-PAGE BROADSHEET HEADLINE BANNER (REAL BANGLADESHI NEWSPAPER STYLE!) */}
              <div className="mt-4 pt-3 border-t-[6px] border-[#C81E35] pb-3.5 border-b-2 border-[#18181B]">
                <span className="inline-block px-2.5 py-0.5 bg-[#C81E35] text-white font-extrabold text-xs uppercase tracking-wider mb-2">
                  {edition.breakingTag}
                </span>
                <h1 className="font-display font-black text-2xl sm:text-4xl md:text-[46px] lg:text-[52px] text-[#18181B] leading-[1.15] tracking-tight">
                  {edition.mainHeadline}
                </h1>
                <p className="mt-2.5 text-sm sm:text-base md:text-lg font-semibold text-[#3F3F46] leading-snug">
                  {edition.mainSubhead}
                </p>
              </div>

              {/* 5. MAIN BODY: MULTI-COLUMN STORY + BIG FEATURE PHOTO (9 COLS) | RIGHT SIDEBAR (3 COLS) */}
              <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* LEFT 9 COLS: STORY + LARGE FEATURE PORTRAIT + BOTTOM STRIP */}
                <div className="lg:col-span-9 flex flex-col justify-between gap-4">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                    {/* Left Text Columns (7 cols) */}
                    <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-[13px] leading-relaxed text-[#27272A]">
                      {/* Column 1 */}
                      <div className="space-y-2.5">
                        <p className="font-bold text-[#18181B] text-[13px] sm:text-sm">
                          {edition.leadParagraph}
                        </p>
                        <div className="border-b-[1.5px] border-[#18181B] pb-1 font-extrabold text-[11px] text-[#C81E35]">
                          {edition.byline}
                        </div>
                        <h3 className="font-extrabold text-sm text-[#C81E35]">
                          {edition.columnOneTitle}
                        </h3>
                        <p>{edition.columnOneBody}</p>
                      </div>

                      {/* Column 2 */}
                      <div className="space-y-2.5 sm:border-l sm:border-[#D4D0C4] sm:pl-4">
                        <h3 className="font-extrabold text-sm text-[#18181B]">
                          {edition.columnTwoTitle}
                        </h3>
                        <p>{edition.columnTwoBody}</p>
                        <blockquote className="bg-[#FFF3CC] border-l-4 border-[#C81E35] px-3 py-2.5 font-bold text-[#18181B] text-xs sm:text-[13px]">
                          {edition.columnThreeQuote}
                        </blockquote>
                        <p>{edition.columnThreeBody}</p>
                      </div>
                    </div>

                    {/* Large Feature Player Portrait Photo (5 cols) */}
                    <div className="md:col-span-5 flex flex-col border border-[#18181B]/25 bg-gradient-to-b from-[#4C1D95] via-[#3F3F46] to-[#18181B] overflow-hidden">
                      <div className="aspect-[4/4.2] w-full flex items-end justify-center overflow-hidden">
                        <img
                          src={portrait.src}
                          alt={displayName}
                          draggable={false}
                          className={
                            portrait.isCustomPhoto
                              ? 'w-full h-full object-cover'
                              : 'w-[92%] h-[92%] object-contain object-bottom drop-shadow-[0_6px_12px_rgba(0,0,0,0.4)]'
                          }
                        />
                      </div>
                      <div className="bg-[#18181B] px-3 py-2 text-[11px] font-bold text-[#FFC93C] leading-snug">
                        {edition.photoCaption}
                      </div>
                    </div>
                  </div>

                  {/* BOTTOM EDITORIAL STRIP */}
                  <div className="pt-3 border-t-[4px] border-[#5EB9C7] grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
                    {/* Official Scorecard */}
                    <div className="sm:col-span-4 bg-[#18181B] text-white flex flex-col justify-between">
                      <div className="bg-[#FFC93C] text-[#18181B] text-center font-mono text-[11px] font-black py-1 tracking-wider">
                        OFFICIAL SCORECARD
                      </div>
                      <div className="p-3 space-y-1.5 font-mono text-xs">
                        <div className="flex justify-between">
                          <span className="text-[#A1A1AA]">LEVEL</span>
                          <span className="font-extrabold text-[#FFC93C]">LV.{levelInfo.level}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#A1A1AA]">SESSION XP</span>
                          <span className="font-extrabold text-[#2EC4B6]">+{sessionXpEarned} XP</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#A1A1AA]">SESSION PTS</span>
                          <span
                            className={`font-extrabold ${
                              sessionPointsDelta >= 0 ? 'text-[#B8EA14]' : 'text-[#FF5A36]'
                            }`}
                          >
                            {sessionPointsDelta >= 0
                              ? `+${sessionPointsDelta} PTS`
                              : `${sessionPointsDelta} PTS`}
                          </span>
                        </div>
                        <div className="flex justify-between border-t border-white/15 pt-1">
                          <span className="text-[#A1A1AA]">TOTAL PTS</span>
                          <span className="font-extrabold text-white">
                            {playerProfile.progress.points ?? 0} PTS
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Center Bottom Breaking Headline + Popping Mascot */}
                    <div className="sm:col-span-5 flex items-end justify-between gap-2">
                      <div className="flex-1 self-start">
                        <span className="font-extrabold text-[11px] text-[#268B9E] uppercase">
                          {edition.bottomSection}
                        </span>
                        <h3 className="mt-1 font-display font-extrabold text-base sm:text-lg text-[#18181B] leading-snug">
                          {edition.bottomHeadline}
                        </h3>
                      </div>
                      <motion.img
                        src={edition.mascotCharacter.expressions[achievement.recommendedExpression]}
                        alt={edition.mascotCharacter.satireName}
                        animate={{ y: [0, -4, 0] }}
                        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                        draggable={false}
                        className="w-24 h-24 sm:w-28 sm:h-28 object-contain object-bottom shrink-0 drop-shadow-[0_3px_0_rgba(24,24,27,0.18)]"
                      />
                    </div>

                    {/* Editorial Column */}
                    <div className="sm:col-span-3 sm:border-l sm:border-[#D4D0C4] sm:pl-3 text-xs leading-relaxed">
                      <span className="font-extrabold text-[11px] text-[#C81E35] block mb-1">
                        {edition.bottomEditorialTitle}
                      </span>
                      <p className="text-[#27272A]">{edition.bottomEditorialBody}</p>
                    </div>
                  </div>
                </div>

                {/* RIGHT 3 COLS: 3 OTHER FUNNY BANGLADESHI AGENCY STORIES */}
                <aside className="lg:col-span-3 lg:border-l lg:border-[#D4D0C4] lg:pl-4 flex flex-col gap-3.5">
                  {edition.sideStories.map((story, idx) => (
                    <div
                      key={idx}
                      className={
                        idx > 0
                          ? `pt-3 border-t-[3px] ${
                              idx === 2 ? 'border-[#EA9A3C]' : 'border-[#268B9E]'
                            }`
                          : ''
                      }
                    >
                      <span
                        className={`block font-extrabold text-[11px] ${
                          idx === 2 ? 'text-[#C26D18]' : 'text-[#268B9E]'
                        }`}
                      >
                        {story.section}
                      </span>
                      <h4 className="mt-0.5 font-display font-extrabold text-sm text-[#18181B] leading-snug">
                        {story.headline}
                      </h4>
                      <div
                        className="mt-1.5 h-22 w-full border border-[#D4D0C4] flex items-end justify-center overflow-hidden"
                        style={{ backgroundColor: story.character.surfaceTint }}
                      >
                        <img
                          src={story.character.expressions[story.expression]}
                          alt={story.character.satireName}
                          draggable={false}
                          className="h-[92%] w-auto object-contain object-bottom"
                        />
                      </div>
                      <p className="mt-1.5 text-xs text-[#3F3F46] leading-snug">{story.excerpt}</p>
                      <div className="mt-1 text-right font-bold text-[10px] text-[#71717A]">
                        {story.page}
                      </div>
                    </div>
                  ))}
                </aside>
              </div>
            </motion.article>
          </div>
        </div>
      </section>

      {/* CLEAN COMPACT BOTTOM BAR: ONLY POINTS/XP + DOWNLOAD + SHARE + PLAY AGAIN */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.15 }}
        className="w-full brutal-card rounded-2xl px-4 py-3.5 sm:px-6 sm:py-4 flex flex-wrap items-center justify-between gap-3.5"
      >
        {/* Points & XP Summary Strip */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-extrabold">
          <span className="px-2.5 py-1 rounded-lg bg-[#18181B] text-[#FFC93C]">
            LV.{levelInfo.level} / {MAX_LEVEL}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#FFC93C] border-2 border-[#18181B] text-[#18181B]">
            +{sessionXpEarned} XP
          </span>
          <span
            className={`px-2.5 py-1 rounded-lg border-2 border-[#18181B] ${
              sessionPointsDelta >= 0
                ? 'bg-[#B8EA14] text-[#18181B]'
                : 'bg-[#FFE4E6] text-[#E11D48]'
            }`}
          >
            {sessionPointsDelta >= 0 ? `+${sessionPointsDelta} PTS` : `${sessionPointsDelta} PTS`}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#FFFBF2] border-2 border-[#18181B] text-[#18181B]">
            TOTAL: {playerProfile.progress.points ?? 0} PTS
          </span>

          {sessionUnlockedBadges.length > 0 && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenProfile();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#2EC4B6] border-2 border-[#18181B] text-[#18181B] cursor-pointer hover:bg-[#FFC93C]"
              title="New Milestone Badge Unlocked — View on Profile"
            >
              <MilestoneBadgeIcon
                badge={sessionUnlockedBadges[sessionUnlockedBadges.length - 1]}
                unlocked
                size="sm"
              />
              <span>New Badge!</span>
            </button>
          )}
        </div>

        {/* Download, Share & Play Again Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {toast && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#18181B] text-[#B8EA14] font-mono text-xs font-bold">
              <Check className="w-3.5 h-3.5" strokeWidth={3} />
              <span>{toast}</span>
            </span>
          )}

          <button
            type="button"
            disabled={savingPng}
            onClick={() => void handleDownloadNewspaper()}
            className="brutal-btn inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFC93C] hover:bg-[#FBBF24] text-[#18181B] font-display font-extrabold text-xs sm:text-sm cursor-pointer"
          >
            <Download className="w-4 h-4" strokeWidth={2.5} />
            <span>{savingPng ? 'Saving...' : 'Download PNG'}</span>
          </button>

          <button
            type="button"
            disabled={sharing}
            onClick={() => void handleShareNewspaper()}
            className="brutal-btn inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#D6F7F3] hover:bg-[#99F6E4] text-[#18181B] font-display font-extrabold text-xs sm:text-sm cursor-pointer"
          >
            <Share2 className="w-4 h-4" strokeWidth={2.5} />
            <span>{sharing ? 'Sharing...' : 'Share Paper'}</span>
          </button>

          <motion.button
            type="button"
            disabled={isStartingAgain}
            onClick={onPlayAgain}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="brutal-btn inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF5A36] hover:bg-[#FF461F] text-white font-display font-extrabold text-xs sm:text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" strokeWidth={2.5} />
            <span>Play Again</span>
          </motion.button>
        </div>
      </motion.section>

      <TermsFooter />
    </main>
  );
}
