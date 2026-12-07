import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  Check,
  Download,
  Newspaper,
  Printer,
  RotateCcw,
  Share2,
} from 'lucide-react';
import type {
  AchievementResult,
  CharacterDefinition,
  PlayerProfile,
} from '../../../shared/types';
import { ProfileAvatar } from '../components/ProfileAvatar';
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
  const levelInfo = computeLevelInfo(playerProfile.progress.totalXp);

  // Generate a brand-new Bangladeshi Newspaper edition for every single quiz session!
  const edition = useMemo(
    () =>
      generateNewspaperEdition(
        achievement,
        featuredCharacter,
        playerProfile,
        sessionXpEarned,
        sessionPointsDelta
      ),
    // Regenerate strictly per session/achievement (or manual fresh-edition print)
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

  // Choreographed right-to-left rotary printing press ticks + finish chime
  useEffect(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setIsPrinting(true);

    soundEngine.playClip('pop_click', 0.55, 160);
    soundEngine.playClip('pop_click', 0.55, 620);
    soundEngine.playClip('pop_click', 0.58, 1080);
    soundEngine.playClip('pop_click', 0.6, 1540);
    soundEngine.playClip('whistle_zing', 0.48, 1980);

    const tDone = window.setTimeout(() => {
      setIsPrinting(false);
      soundEngine.playClip('ding', 0.92, 0);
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
    <main className="w-full max-w-7xl mx-auto px-3 sm:px-6 flex-1 flex flex-col justify-between py-3 sm:py-5 gap-5">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* LEFT / MAIN (8 COLS): RIGHT-TO-LEFT SLOWLY PRINTING BANGLADESHI NEWSPAPER FRONT PAGE */}
        <section className="xl:col-span-8 w-full">
          {/* Rotary Press Tray with Vertical Printing Slot on the RIGHT EDGE */}
          <div className="relative rounded-3xl border-[3px] border-[#18181B] shadow-[6px_6px_0px_#18181B] bg-[#27272A] p-2.5 sm:p-4 pr-7 sm:pr-10 overflow-hidden">
            {/* Press Status Ribbon Top */}
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="inline-flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    isPrinting ? 'bg-[#FF5A36] animate-ping' : 'bg-[#2EC4B6]'
                  }`}
                />
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-white">
                  {isPrinting
                    ? 'ROTARY PRESS ACTIVE · PRINTING FRONT PAGE...'
                    : `FRESH EDITION #${toBanglaDigits(edition.editionNumber)} PRINTED`}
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

            {/* Vertical Mechanical Press Slot on the RIGHT side where the newspaper emerges */}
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
                V&amp;C PRESS SLOT
              </span>
              <span className="w-1 h-16 rounded-full bg-[#09090B] border border-[#52525B]" />
            </div>

            {/* Overflow-clipped Paper Rollout Viewport (Prints Slowly RIGHT -> LEFT!) */}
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
                className="w-full bg-[#FCFAF4] text-[#18181B] border border-[#D4D0C4] shadow-[0_14px_30px_rgba(0,0,0,0.45)] p-3.5 sm:p-5 md:p-6 text-left"
              >
                {/* 1. GIANT BANGLADESHI MASTHEAD (Bold Left + Crimson Emblem + Light Right) */}
                <header className="flex items-center justify-center gap-2 sm:gap-3 pb-2 border-b-[2px] border-[#27272A]">
                  <span className="font-display font-black text-3xl sm:text-5xl md:text-[56px] leading-none tracking-tight text-[#2B2B2E]">
                    {edition.mastheadLeft}
                  </span>
                  <span className="inline-flex items-center justify-center px-2 sm:px-3 py-1 sm:py-1.5 bg-[#E02E4C] text-white border-2 border-[#18181B] font-display font-black text-sm sm:text-xl -rotate-6 shadow-[2px_2px_0px_#18181B] shrink-0">
                    {edition.mastheadAccent}
                  </span>
                  <span className="font-display font-light text-3xl sm:text-5xl md:text-[56px] leading-none tracking-tight text-[#2B2B2E]">
                    {edition.mastheadRight}
                  </span>
                </header>

                {/* 2. METADATA STRIP */}
                <div className="mt-0.5 py-1.5 border-t border-b border-[#3F3F46] flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-xs">
                  <span className="font-bold text-[#18181B]">{edition.dateLineBn}</span>
                  <span className="text-[#52525B] hidden sm:inline">{edition.priceLine}</span>
                  <span className="font-mono font-extrabold text-[#E02E4C]">{edition.website}</span>
                  <span className="text-[#52525B]">{edition.pagesLabel}</span>
                </div>

                {/* 3. TOP 3 COLOR-BLOCK PROMO STRIPS (Olive Green, Coral Red, Teal — exact reference!) */}
                <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {edition.topPromos.map((promo, idx) => (
                    <div
                      key={idx}
                      className="relative flex items-stretch justify-between overflow-hidden text-white min-h-[78px]"
                      style={{ backgroundColor: promo.bg }}
                    >
                      <div className="flex-1 p-2.5 pr-1 flex flex-col justify-between">
                        <p className="font-bold text-[11px] sm:text-xs leading-snug line-clamp-3">
                          {promo.headline}
                        </p>
                        <span className="mt-1 text-[9px] font-semibold opacity-90">
                          {promo.section} · {promo.page}
                        </span>
                      </div>
                      <div className="w-16 sm:w-20 bg-white/15 flex items-end justify-center shrink-0 pt-1">
                        <img
                          src={promo.character.expressions[promo.expression]}
                          alt={promo.character.satireName}
                          draggable={false}
                          className="w-15 h-15 sm:w-18 sm:h-18 object-contain object-bottom"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* 4. MAIN NEWSPAPER BODY: HERO + 3-COL STORY (9 COLS) + RIGHT SIDEBAR (3 COLS) */}
                <div className="mt-3 grid grid-cols-1 md:grid-cols-12 gap-3.5">
                  {/* MAIN HERO & 3-COLUMN ARTICLE */}
                  <div className="md:col-span-9 flex flex-col">
                    {/* Crimson Red Top Bar */}
                    <div className="w-full h-2.5 bg-[#E02E4C] mb-2" />

                    {/* Hero Split: Dark Charcoal Breaking Headline Box + User Feature Photo */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-0 border border-[#D4D0C4]">
                      {/* Dark Breaking Headline Box */}
                      <div className="sm:col-span-7 bg-[#2B2B2E] text-white p-3.5 sm:p-4 flex flex-col justify-between">
                        <div>
                          <span className="inline-block px-2 py-0.5 bg-[#E02E4C] text-white font-bold text-[10px] uppercase tracking-wider mb-2">
                            {edition.breakingTag}
                          </span>
                          <h1 className="font-display font-extrabold text-xl sm:text-2xl md:text-[27px] leading-[1.2] tracking-tight">
                            {edition.mainHeadline}
                          </h1>
                        </div>
                        <p className="mt-2.5 text-[11px] sm:text-xs text-[#E4E4E7] leading-relaxed border-t border-white/15 pt-2">
                          {edition.mainSubhead}
                        </p>
                      </div>

                      {/* Large User Feature Portrait Photo on Right of Hero */}
                      <div className="sm:col-span-5 relative bg-gradient-to-b from-[#3F3F46] to-[#18181B] flex flex-col justify-between min-h-[210px] sm:min-h-[240px]">
                        <div className="flex-1 flex items-center justify-center overflow-hidden">
                          {playerProfile.customAvatarDataUrl ? (
                            <img
                              src={playerProfile.customAvatarDataUrl}
                              alt={displayName}
                              draggable={false}
                              className="w-full h-full object-cover max-h-[250px]"
                            />
                          ) : (
                            <div className="py-5 flex flex-col items-center gap-2">
                              <div className="scale-125">
                                <ProfileAvatar avatarId={playerProfile.avatarId} size="lg" />
                              </div>
                              <span className="font-mono text-[10px] font-bold text-[#FFC93C] uppercase">
                                {playerProfile.designation}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="bg-[#18181B]/95 px-2.5 py-1.5 text-[10px] font-bold text-[#FFC93C] leading-snug">
                          {edition.photoCaption}
                        </div>
                      </div>
                    </div>

                    {/* 3-COLUMN NEWSPAPER ARTICLE BODY */}
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11.5px] leading-relaxed text-[#27272A]">
                      {/* Column 1: Bold Lead + Byline + Boss Reaction */}
                      <div className="space-y-2">
                        <p className="font-bold text-[#18181B]">{edition.leadParagraph}</p>
                        <div className="border-b-[1.5px] border-[#18181B] pb-1 font-extrabold text-[10px] text-[#E02E4C]">
                          {edition.byline}
                        </div>
                        <h3 className="font-extrabold text-xs text-[#E02E4C]">
                          {edition.columnOneTitle}
                        </h3>
                        <p>{edition.columnOneBody}</p>
                      </div>

                      {/* Column 2: Points & Level Analysis + Highlighted Quote */}
                      <div className="space-y-2 sm:border-l sm:border-[#D4D0C4] sm:pl-3">
                        <h3 className="font-extrabold text-xs text-[#18181B]">
                          {edition.columnTwoTitle}
                        </h3>
                        <p>{edition.columnTwoBody}</p>
                        <blockquote className="bg-[#FFF3CC] border-l-4 border-[#E02E4C] px-2.5 py-2 font-bold text-[#18181B] text-[11px]">
                          {edition.columnThreeQuote}
                        </blockquote>
                      </div>

                      {/* Column 3: Floor Analysis + Page Continuation */}
                      <div className="flex flex-col justify-between gap-2 sm:border-l sm:border-[#D4D0C4] sm:pl-3">
                        <p>{edition.columnThreeBody}</p>
                        <div className="text-right font-bold text-[10px] text-[#71717A] border-t border-dashed border-[#D4D0C4] pt-1">
                          বাকি অংশ পাতা ০২
                        </div>
                      </div>
                    </div>

                    {/* 5. BOTTOM EDITORIAL STRIP (Scorecard + Headline + Popping Mascot + Column) */}
                    <div className="mt-3.5 pt-2.5 border-t-[4px] border-[#5EB9C7] grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
                      {/* Left: Dark Official Scorecard Box */}
                      <div className="sm:col-span-4 bg-[#18181B] text-white flex flex-col justify-between">
                        <div className="bg-[#FFC93C] text-[#18181B] text-center font-mono text-[10px] font-black py-1 tracking-wider">
                          OFFICIAL SCORECARD
                        </div>
                        <div className="p-2.5 space-y-1 font-mono text-[10.5px]">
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

                      {/* Center: Bottom Breaking Headline + Popping Character Cutout */}
                      <div className="sm:col-span-5 flex items-end justify-between gap-1.5">
                        <div className="flex-1 self-start">
                          <span className="font-extrabold text-[10px] text-[#268B9E] uppercase">
                            {edition.bottomSection}
                          </span>
                          <h3 className="mt-0.5 font-display font-extrabold text-sm sm:text-base text-[#18181B] leading-snug">
                            {edition.bottomHeadline}
                          </h3>
                        </div>
                        <motion.img
                          src={
                            edition.mascotCharacter.expressions[achievement.recommendedExpression]
                          }
                          alt={edition.mascotCharacter.satireName}
                          animate={{ y: [0, -4, 0] }}
                          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                          draggable={false}
                          className="w-20 h-20 sm:w-24 sm:h-24 object-contain object-bottom shrink-0 drop-shadow-[0_3px_0_rgba(24,24,27,0.18)]"
                        />
                      </div>

                      {/* Right: Mini Editorial Column */}
                      <div className="sm:col-span-3 sm:border-l sm:border-[#D4D0C4] sm:pl-2.5 text-[11px] leading-relaxed">
                        <span className="font-extrabold text-[10px] text-[#E02E4C] block mb-0.5">
                          {edition.bottomEditorialTitle}
                        </span>
                        <p className="text-[#27272A]">{edition.bottomEditorialBody}</p>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT VERTICAL SIDEBAR (3 OTHER SARCASTIC AGENCY NEWS STORIES) */}
                  <aside className="md:col-span-3 md:border-l md:border-[#D4D0C4] md:pl-3 flex flex-col gap-3">
                    <div className="w-full h-2.5 bg-[#268B9E]" />
                    {edition.sideStories.map((story, idx) => (
                      <div
                        key={idx}
                        className={
                          idx > 0
                            ? `pt-2.5 border-t-[3px] ${
                                idx === 2 ? 'border-[#EA9A3C]' : 'border-[#268B9E]'
                              }`
                            : ''
                        }
                      >
                        <span
                          className={`block font-extrabold text-[10px] ${
                            idx === 2 ? 'text-[#C26D18]' : 'text-[#268B9E]'
                          }`}
                        >
                          {story.section}
                        </span>
                        <h4 className="mt-0.5 font-display font-extrabold text-xs sm:text-[13px] text-[#18181B] leading-snug">
                          {story.headline}
                        </h4>
                        <div
                          className="mt-1.5 h-20 w-full border border-[#D4D0C4] flex items-end justify-center overflow-hidden"
                          style={{ backgroundColor: story.character.surfaceTint }}
                        >
                          <img
                            src={story.character.expressions[story.expression]}
                            alt={story.character.satireName}
                            draggable={false}
                            className="h-[92%] w-auto object-contain object-bottom"
                          />
                        </div>
                        <p className="mt-1.5 text-[10.5px] text-[#3F3F46] leading-snug">
                          {story.excerpt}
                        </p>
                        <div className="mt-1 text-right font-bold text-[9.5px] text-[#71717A]">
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

        {/* RIGHT SIDEBAR (4 COLS): ACHIEVEMENT SUMMARY + XP/PTS + DOWNLOAD / SHARE / PLAY AGAIN */}
        <motion.aside
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, delay: 0.15 }}
          className="xl:col-span-4 w-full brutal-card rounded-3xl p-5 sm:p-6 flex flex-col gap-4 text-left"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFC93C] border-2 border-[#18181B] font-mono text-[11px] font-extrabold uppercase text-[#18181B]">
              <Award className="w-3.5 h-3.5" strokeWidth={2.5} />
              Result Card
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D6F7F3] border-2 border-[#18181B] font-mono text-[11px] font-bold text-[#18181B]">
              <Newspaper className="w-3 h-3" />
              সংখ্যা #{toBanglaDigits(edition.editionNumber)}
            </span>
          </div>

          <div>
            <h2 className="font-display font-extrabold text-2xl text-[#18181B] leading-tight">
              {achievement.title}
            </h2>
            <p className="mt-1.5 text-sm text-[#3F3F46] leading-relaxed">
              {achievement.description}
            </p>
          </div>

          {/* Session XP, Points & Level 1-999 Bar */}
          <div className="rounded-2xl bg-[#FFFBF2] border-2 border-[#18181B] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs font-extrabold">
              <span className="px-2 py-0.5 rounded bg-[#18181B] text-[#FFC93C]">
                LV.{levelInfo.level} / {MAX_LEVEL}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#FFC93C] border border-[#18181B] text-[#18181B]">
                +{sessionXpEarned} XP
              </span>
              <span
                className={`px-2 py-0.5 rounded border border-[#18181B] ${
                  sessionPointsDelta >= 0
                    ? 'bg-[#B8EA14] text-[#18181B]'
                    : 'bg-[#FFE4E6] text-[#E11D48]'
                }`}
              >
                {sessionPointsDelta >= 0 ? `+${sessionPointsDelta} PTS` : `${sessionPointsDelta} PTS`}
              </span>
            </div>

            <div className="w-full h-3 rounded-full bg-white border-[1.5px] border-[#18181B] overflow-hidden p-0.5">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(5, levelInfo.progressPercent)}%` }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
                className="h-full rounded-full bg-[#FF5A36]"
              />
            </div>

            <div className="flex items-center justify-between font-mono text-[10.5px] font-bold text-[#52525B]">
              <span>TOTAL: {playerProfile.progress.points ?? 0} PTS</span>
              <span>
                {levelInfo.isMaxLevel
                  ? 'MAX LEVEL!'
                  : `Next Badge: Lv.${levelInfo.nextBadgeLevel ?? 999}`}
              </span>
            </div>

            {sessionUnlockedBadges.length > 0 && (
              <div className="pt-2.5 border-t border-dashed border-[#18181B]/30 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <MilestoneBadgeIcon
                    badge={sessionUnlockedBadges[sessionUnlockedBadges.length - 1]}
                    unlocked
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="font-mono text-[9.5px] font-extrabold uppercase text-[#FF5A36]">
                      New Badge Unlocked!
                    </div>
                    <div className="font-display font-extrabold text-xs text-[#18181B] truncate">
                      {sessionUnlockedBadges[sessionUnlockedBadges.length - 1].title}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenProfile();
                  }}
                  className="shrink-0 px-2.5 py-1 rounded-lg bg-[#2EC4B6] border-2 border-[#18181B] font-mono text-[10px] font-extrabold text-[#18181B] cursor-pointer"
                >
                  Profile →
                </button>
              </div>
            )}
          </div>

          {/* Professional Download PNG & Share Controls */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={savingPng}
              onClick={() => void handleDownloadNewspaper()}
              className="brutal-btn inline-flex items-center justify-center gap-2 px-3.5 py-3 rounded-xl bg-[#FFC93C] hover:bg-[#FBBF24] text-[#18181B] font-display font-extrabold text-xs sm:text-sm cursor-pointer"
            >
              <Download className="w-4 h-4" strokeWidth={2.5} />
              <span>{savingPng ? 'Saving...' : 'Download PNG'}</span>
            </button>

            <button
              type="button"
              disabled={sharing}
              onClick={() => void handleShareNewspaper()}
              className="brutal-btn inline-flex items-center justify-center gap-2 px-3.5 py-3 rounded-xl bg-[#D6F7F3] hover:bg-[#99F6E4] text-[#18181B] font-display font-extrabold text-xs sm:text-sm cursor-pointer"
            >
              <Share2 className="w-4 h-4" strokeWidth={2.5} />
              <span>{sharing ? 'Sharing...' : 'Share Paper'}</span>
            </button>
          </div>

          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#18181B] text-[#B8EA14] font-mono text-xs font-bold"
            >
              <Check className="w-3.5 h-3.5" strokeWidth={3} />
              <span>{toast}</span>
            </motion.div>
          )}

          {/* Primary Play Again CTA */}
          <motion.button
            type="button"
            disabled={isStartingAgain}
            onClick={onPlayAgain}
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.985 }}
            className="brutal-btn w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-[#FF5A36] hover:bg-[#FF461F] text-white font-display font-extrabold text-base sm:text-lg cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" strokeWidth={2.5} />
            <span>Play Again (New Edition)</span>
          </motion.button>
        </motion.aside>
      </div>

      <TermsFooter />
    </main>
  );
}
