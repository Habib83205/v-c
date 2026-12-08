import { motion } from 'framer-motion';
import type { AchievementResult, PlayerProfile } from '../../../shared/types';
import { resolvePlayerPortrait } from './ProfileAvatar';
import { computeLevelInfo } from '../utils/progression';
import { toBanglaDigits, type NewspaperEdition } from '../utils/newspaperGenerator';

export interface NewspaperFrontPageProps {
  edition: NewspaperEdition;
  achievement: AchievementResult;
  playerProfile: PlayerProfile;
  sessionXpEarned: number;
  sessionPointsDelta: number;
}

interface SharedPartsProps extends NewspaperFrontPageProps {
  displayName: string;
  portrait: ReturnType<typeof resolvePlayerPortrait>;
  level: number;
}

function ScorecardBox({
  level,
  sessionXpEarned,
  sessionPointsDelta,
  totalPoints,
  headerBg,
  headerText = '#18181B',
  boxBg = '#18181B',
}: {
  level: number;
  sessionXpEarned: number;
  sessionPointsDelta: number;
  totalPoints: number;
  headerBg: string;
  headerText?: string;
  boxBg?: string;
}) {
  return (
    <div className="text-white flex flex-col justify-between overflow-hidden" style={{ backgroundColor: boxBg }}>
      <div
        className="text-center font-mono text-[11px] font-black py-1.5 tracking-wider"
        style={{ backgroundColor: headerBg, color: headerText }}
      >
        OFFICIAL SCORECARD
      </div>
      <div className="p-3 space-y-1.5 font-mono text-xs">
        <div className="flex justify-between">
          <span className="text-white/65">LEVEL</span>
          <span className="font-extrabold text-[#FFC93C]">LV.{level}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/65">SESSION XP</span>
          <span className="font-extrabold text-[#2EC4B6]">+{sessionXpEarned} XP</span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/65">SESSION PTS</span>
          <span
            className={`font-extrabold ${
              sessionPointsDelta >= 0 ? 'text-[#B8EA14]' : 'text-[#FF5A36]'
            }`}
          >
            {sessionPointsDelta >= 0 ? `+${sessionPointsDelta} PTS` : `${sessionPointsDelta} PTS`}
          </span>
        </div>
        <div className="flex justify-between border-t border-white/15 pt-1">
          <span className="text-white/65">TOTAL PTS</span>
          <span className="font-extrabold text-white">{totalPoints} PTS</span>
        </div>
      </div>
    </div>
  );
}

function FeaturePortrait({
  portrait,
  displayName,
  caption,
  captionBg = '#18181B',
  captionText = '#FFC93C',
  gradientClass = 'from-[#4C1D95] via-[#3F3F46] to-[#18181B]',
  aspectClass = 'aspect-[4/4.2]',
}: {
  portrait: ReturnType<typeof resolvePlayerPortrait>;
  displayName: string;
  caption: string;
  captionBg?: string;
  captionText?: string;
  gradientClass?: string;
  aspectClass?: string;
}) {
  return (
    <div
      className={`flex flex-col border border-[#18181B]/25 bg-gradient-to-b ${gradientClass} overflow-hidden`}
    >
      <div className={`${aspectClass} w-full flex items-end justify-center overflow-hidden`}>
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
      <div
        className="px-3 py-2 text-[11px] font-bold leading-snug"
        style={{ backgroundColor: captionBg, color: captionText }}
      >
        {caption}
      </div>
    </div>
  );
}

/* ============================================================================
 * LAYOUT 1: বাংলাদেশ পেন্ডিং — Classic National Broadsheet (Crimson & Right Sidebar)
 * ============================================================================ */
function BangladeshPendingLayout(props: SharedPartsProps) {
  const { edition, achievement, playerProfile, sessionXpEarned, sessionPointsDelta, displayName, portrait, level } =
    props;

  return (
    <div
      className="w-full text-[#18181B] border border-[#D4D0C4] shadow-[0_14px_30px_rgba(0,0,0,0.45)] p-4 sm:p-6 md:p-8 text-left"
      style={{ backgroundColor: edition.theme.paperBg }}
    >
      {/* Classic Centered Broadsheet Masthead */}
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

      {/* Metadata Strip */}
      <div className="mt-1 py-1.5 border-t border-b border-[#3F3F46] flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
        <span className="font-bold text-[#18181B]">{edition.dateLineBn}</span>
        <span className="text-[#52525B] hidden md:inline">{edition.priceLine}</span>
        <span className="font-mono font-extrabold text-[#C81E35]">{edition.website}</span>
        <span className="text-[#52525B] font-semibold">{edition.pagesLabel}</span>
      </div>

      {/* Top 3 Color-Block Promos */}
      <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {edition.topPromos.map((promo, idx) => (
          <div
            key={idx}
            className="relative flex items-stretch justify-between overflow-hidden text-white min-h-[88px]"
            style={{ backgroundColor: promo.bg }}
          >
            <div className="flex-1 p-3 pr-2 flex flex-col justify-between">
              <p className="font-bold text-xs sm:text-sm leading-snug line-clamp-3">{promo.headline}</p>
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

      {/* Full-Width Giant Headline Banner */}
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

      {/* Main 9-Col Spread + 3-Col Right Sidebar */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-9 flex flex-col justify-between gap-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-[13px] leading-relaxed text-[#27272A]">
              <div className="space-y-2.5">
                <p className="font-bold text-[#18181B] text-[13px] sm:text-sm">{edition.leadParagraph}</p>
                <div className="border-b-[1.5px] border-[#18181B] pb-1 font-extrabold text-[11px] text-[#C81E35]">
                  {edition.byline}
                </div>
                <h3 className="font-extrabold text-sm text-[#C81E35]">{edition.columnOneTitle}</h3>
                <p>{edition.columnOneBody}</p>
              </div>
              <div className="space-y-2.5 sm:border-l sm:border-[#D4D0C4] sm:pl-4">
                <h3 className="font-extrabold text-sm text-[#18181B]">{edition.columnTwoTitle}</h3>
                <p>{edition.columnTwoBody}</p>
                <blockquote className="bg-[#FFF3CC] border-l-4 border-[#C81E35] px-3 py-2.5 font-bold text-[#18181B] text-xs sm:text-[13px]">
                  {edition.columnThreeQuote}
                </blockquote>
                <p>{edition.columnThreeBody}</p>
              </div>
            </div>
            <div className="md:col-span-5">
              <FeaturePortrait portrait={portrait} displayName={displayName} caption={edition.photoCaption} />
            </div>
          </div>

          <div className="pt-3 border-t-[4px] border-[#5EB9C7] grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
            <div className="sm:col-span-4">
              <ScorecardBox
                level={level}
                sessionXpEarned={sessionXpEarned}
                sessionPointsDelta={sessionPointsDelta}
                totalPoints={playerProfile.progress.points ?? 0}
                headerBg="#FFC93C"
              />
            </div>
            <div className="sm:col-span-5 flex items-end justify-between gap-2">
              <div className="flex-1 self-start">
                <span className="font-extrabold text-[11px] text-[#268B9E] uppercase">{edition.bottomSection}</span>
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
                className="w-24 h-24 sm:w-28 sm:h-28 object-contain object-bottom shrink-0"
              />
            </div>
            <div className="sm:col-span-3 sm:border-l sm:border-[#D4D0C4] sm:pl-3 text-xs leading-relaxed">
              <span className="font-extrabold text-[11px] text-[#C81E35] block mb-1">
                {edition.bottomEditorialTitle}
              </span>
              <p className="text-[#27272A]">{edition.bottomEditorialBody}</p>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-3 lg:border-l lg:border-[#D4D0C4] lg:pl-4 flex flex-col gap-3.5">
          {edition.sideStories.map((story, idx) => (
            <div
              key={idx}
              className={idx > 0 ? `pt-3 border-t-[3px] ${idx === 2 ? 'border-[#EA9A3C]' : 'border-[#268B9E]'}` : ''}
            >
              <span className={`block font-extrabold text-[11px] ${idx === 2 ? 'text-[#C26D18]' : 'text-[#268B9E]'}`}>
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
              <div className="mt-1 text-right font-bold text-[10px] text-[#71717A]">{story.page}</div>
            </div>
          ))}
        </aside>
      </div>
    </div>
  );
}

/* ============================================================================
 * LAYOUT 2: দৈনিক ফাঁক — Bold Red-Top Tabloid (Dark Splash + Left Photo + 3-Col Middle Strip)
 * ============================================================================ */
function DoinikFaakLayout(props: SharedPartsProps) {
  const { edition, achievement, playerProfile, sessionXpEarned, sessionPointsDelta, displayName, portrait, level } =
    props;

  return (
    <div
      className="w-full text-[#18181B] border-2 border-[#111827] shadow-[0_14px_30px_rgba(0,0,0,0.45)] p-4 sm:p-6 md:p-7 text-left"
      style={{ backgroundColor: edition.theme.paperBg }}
    >
      {/* Full-Width Bold Red-Top Tabloid Masthead Slab */}
      <header className="bg-[#B91C1C] text-white px-4 py-4 sm:px-6 sm:py-5 border-[3px] border-[#111827] flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="hidden md:flex flex-col items-start border-2 border-white/40 bg-black/25 px-3 py-2 text-[11px] font-bold">
          <span className="text-[#FFC93C] uppercase font-mono">TABLOID EDITION</span>
          <span>সংখ্যা #{toBanglaDigits(edition.editionNumber)}</span>
        </div>

        <div className="text-center">
          <div className="flex items-baseline justify-center gap-2 sm:gap-3 flex-wrap">
            <span className="font-display font-black text-4xl sm:text-6xl md:text-[74px] leading-none tracking-tight text-white drop-shadow-[3px_3px_0_#111827]">
              {edition.mastheadLeft}
            </span>
            <span className="font-display font-black text-4xl sm:text-6xl md:text-[74px] leading-none tracking-tight text-[#FFC93C] drop-shadow-[3px_3px_0_#111827]">
              {edition.mastheadRight}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] sm:text-xs font-bold text-white/90">{edition.mastheadTagline}</p>
        </div>

        <div className="hidden md:flex flex-col items-end border-2 border-[#FFC93C]/70 bg-black/25 px-3 py-2 text-[11px] font-bold">
          <span className="text-[#FFC93C]">৫:১৫ স্পেশাল</span>
          <span className="font-mono text-[10px]">{edition.website}</span>
        </div>
      </header>

      {/* Dark Ticker Metadata Bar */}
      <div className="mt-1.5 bg-[#111827] text-white px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
        <span>{edition.dateLineBn}</span>
        <span className="text-[#FFC93C] hidden sm:inline">{edition.priceLine}</span>
        <span>{edition.pagesLabel}</span>
      </div>

      {/* DARK HIGH-IMPACT TABLOID HEADLINE SPLASH BANNER */}
      <div className="mt-3 bg-[#111827] text-white p-4 sm:p-6 border-l-[8px] border-[#FFC93C]">
        <div className="flex items-center gap-2 mb-2">
          <span className="px-2.5 py-0.5 bg-[#FFC93C] text-[#111827] font-black text-xs uppercase">
            ★ {edition.breakingTag}
          </span>
          <span className="font-mono text-[11px] font-bold text-[#F87171]">{edition.byline}</span>
        </div>
        <h1 className="font-display font-black text-2xl sm:text-4xl md:text-[46px] lg:text-[50px] text-white leading-[1.15]">
          {edition.mainHeadline}
        </h1>
        <p className="mt-2.5 text-sm sm:text-base font-bold text-[#FDE68A] leading-snug">
          {edition.mainSubhead}
        </p>
      </div>

      {/* HERO SPLIT: LEFT GIANT PHOTO (5 COLS) | RIGHT STORY + SCORECARD (7 COLS) */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5">
          <FeaturePortrait
            portrait={portrait}
            displayName={displayName}
            caption={edition.photoCaption}
            captionBg="#B91C1C"
            captionText="#FFFFFF"
            gradientClass="from-[#7F1D1D] via-[#27272A] to-[#111827]"
            aspectClass="aspect-[4/4.3]"
          />
        </div>

        <div className="lg:col-span-7 flex flex-col gap-4">
          <p className="font-extrabold text-sm sm:text-base text-[#111827] leading-relaxed border-b-2 border-[#B91C1C] pb-3">
            {edition.leadParagraph}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-[13px] leading-relaxed text-[#27272A]">
            <div className="space-y-2.5">
              <h3 className="font-black text-sm text-[#B91C1C] uppercase">{edition.columnOneTitle}</h3>
              <p>{edition.columnOneBody}</p>
              <blockquote className="bg-[#FEE2E2] border-2 border-[#B91C1C] p-3 font-extrabold text-[#7F1D1D]">
                {edition.columnThreeQuote}
              </blockquote>
            </div>
            <div className="space-y-2.5 sm:border-l sm:border-[#D6CFC0] sm:pl-4">
              <h3 className="font-black text-sm text-[#111827] uppercase">{edition.columnTwoTitle}</h3>
              <p>{edition.columnTwoBody}</p>
              <p>{edition.columnThreeBody}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
            <div className="sm:col-span-6">
              <ScorecardBox
                level={level}
                sessionXpEarned={sessionXpEarned}
                sessionPointsDelta={sessionPointsDelta}
                totalPoints={playerProfile.progress.points ?? 0}
                headerBg="#B91C1C"
                headerText="#FFFFFF"
                boxBg="#111827"
              />
            </div>
            <div className="sm:col-span-6 bg-[#FEF3C7] border-2 border-[#111827] p-3 flex items-end justify-between gap-2">
              <div className="flex-1 self-start">
                <span className="inline-block px-2 py-0.5 bg-[#111827] text-[#FFC93C] text-[10px] font-black">
                  {edition.bottomSection}
                </span>
                <h4 className="mt-1.5 font-display font-black text-sm text-[#111827] leading-snug">
                  {edition.bottomHeadline}
                </h4>
                <p className="mt-1 text-[11px] text-[#3F3F46] leading-snug">{edition.bottomEditorialBody}</p>
              </div>
              <motion.img
                src={edition.mascotCharacter.expressions[achievement.recommendedExpression]}
                alt={edition.mascotCharacter.satireName}
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                draggable={false}
                className="w-20 h-20 object-contain object-bottom shrink-0"
              />
            </div>
          </div>
        </div>
      </div>

      {/* HORIZONTAL 3-COLUMN TABLOID NEWS STRIP (DIFFERENT FROM RIGHT SIDEBAR!) */}
      <div className="mt-5 pt-4 border-t-[4px] border-[#111827] grid grid-cols-1 md:grid-cols-3 gap-4">
        {edition.sideStories.map((story, idx) => (
          <div key={idx} className="bg-white border-2 border-[#111827] p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between text-[10px] font-black text-[#B91C1C] mb-1">
                <span>{story.section}</span>
                <span className="text-[#71717A]">{story.page}</span>
              </div>
              <h4 className="font-display font-black text-sm text-[#111827] leading-snug">{story.headline}</h4>
              <p className="mt-1.5 text-xs text-[#3F3F46] leading-snug">{story.excerpt}</p>
            </div>
            <div
              className="h-20 w-full border border-[#E4E4E7] flex items-end justify-center overflow-hidden"
              style={{ backgroundColor: story.character.surfaceTint }}
            >
              <img
                src={story.character.expressions[story.expression]}
                alt={story.character.satireName}
                draggable={false}
                className="h-[92%] w-auto object-contain object-bottom"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Bottom 3-Column Tabloid Ticker Strip */}
      <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-2">
        {edition.topPromos.map((promo, idx) => (
          <div
            key={idx}
            className="px-3 py-2 text-white flex items-center gap-2.5"
            style={{ backgroundColor: promo.bg }}
          >
            <img
              src={promo.character.expressions[promo.expression]}
              alt={promo.character.satireName}
              draggable={false}
              className="w-11 h-11 object-contain object-bottom shrink-0 bg-white/15 rounded"
            />
            <div className="min-w-0">
              <span className="block text-[10px] font-bold opacity-85">{promo.section} · {promo.page}</span>
              <p className="text-xs font-extrabold leading-snug line-clamp-2">{promo.headline}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * LAYOUT 3: কাজের কণ্ঠ — Royal Green Heritage Broadsheet (Ear Boxes + LEFT Sidebar + Spread)
 * ============================================================================ */
function KajerKonthoLayout(props: SharedPartsProps) {
  const { edition, achievement, playerProfile, sessionXpEarned, sessionPointsDelta, displayName, portrait, level } =
    props;

  return (
    <div
      className="w-full text-[#18181B] border-[2px] border-[#0F5132] shadow-[0_14px_30px_rgba(0,0,0,0.45)] p-4 sm:p-6 md:p-8 text-left"
      style={{ backgroundColor: edition.theme.paperBg }}
    >
      {/* Heritage Masthead Flanked by Twin Classic Newspaper "Ear" Promo Boxes */}
      <header className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch pb-3 border-b-[3px] border-[#0F5132]">
        {/* Left Ear Box */}
        <div className="hidden md:flex md:col-span-3 border border-[#0F5132] bg-[#ECFDF5] p-2.5 items-center gap-2">
          <div className="flex-1 min-w-0">
            <span className="block text-[10px] font-black text-[#0F5132]">{edition.topPromos[0].section}</span>
            <p className="text-[11px] font-bold text-[#18181B] leading-snug line-clamp-3">
              {edition.topPromos[0].headline}
            </p>
          </div>
          <img
            src={edition.topPromos[0].character.expressions[edition.topPromos[0].expression]}
            alt={edition.topPromos[0].character.satireName}
            draggable={false}
            className="w-14 h-14 object-contain object-bottom shrink-0"
          />
        </div>

        {/* Center Royal Green Emblem Masthead */}
        <div className="md:col-span-6 text-center flex flex-col justify-center">
          <div className="inline-flex items-baseline justify-center gap-2.5 flex-wrap">
            <span className="font-display font-black text-4xl sm:text-6xl md:text-[66px] leading-none text-[#0F5132]">
              {edition.mastheadLeft}
            </span>
            <span className="font-display font-black text-4xl sm:text-6xl md:text-[66px] leading-none text-[#B45309]">
              {edition.mastheadRight}
            </span>
          </div>
          <p className="mt-1 text-[11px] sm:text-xs font-bold text-[#0F5132]/85">{edition.mastheadTagline}</p>
        </div>

        {/* Right Ear Box */}
        <div className="hidden md:flex md:col-span-3 border border-[#B45309] bg-[#FEF3C7]/60 p-2.5 items-center gap-2">
          <div className="flex-1 min-w-0">
            <span className="block text-[10px] font-black text-[#B45309]">{edition.topPromos[1].section}</span>
            <p className="text-[11px] font-bold text-[#18181B] leading-snug line-clamp-3">
              {edition.topPromos[1].headline}
            </p>
          </div>
          <img
            src={edition.topPromos[1].character.expressions[edition.topPromos[1].expression]}
            alt={edition.topPromos[1].character.satireName}
            draggable={false}
            className="w-14 h-14 object-contain object-bottom shrink-0"
          />
        </div>
      </header>

      {/* Gold-Ruled Metadata Bar */}
      <div className="mt-1 py-1.5 border-t border-b-2 border-[#B45309] flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
        <span className="font-bold text-[#0F5132]">{edition.dateLineBn}</span>
        <span className="text-[#52525B] hidden md:inline">{edition.priceLine}</span>
        <span className="font-mono font-extrabold text-[#B45309]">{edition.website}</span>
        <span className="font-semibold text-[#0F5132]">{edition.pagesLabel}</span>
      </div>

      {/* MAIN GRID: LEFT SIDEBAR (3 COLS) | RIGHT GRAND SPREAD (9 COLS) */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT 3 COLS SIDEBAR (Mirrored heritage broadsheet!) */}
        <aside className="lg:col-span-3 lg:border-r lg:border-[#CFC8B8] lg:pr-4 flex flex-col gap-3.5 order-2 lg:order-1">
          <div className="bg-[#0F5132] text-white px-2.5 py-1 font-extrabold text-xs tracking-wide text-center">
            এজেন্সি সংবাদ সংক্ষেপ
          </div>
          {edition.sideStories.map((story, idx) => (
            <div key={idx} className={idx > 0 ? 'pt-3 border-t-2 border-[#0F5132]/40' : ''}>
              <span className="block font-extrabold text-[11px] text-[#B45309]">{story.section}</span>
              <h4 className="mt-0.5 font-display font-extrabold text-sm text-[#18181B] leading-snug">
                {story.headline}
              </h4>
              <div
                className="mt-1.5 h-20 w-full border border-[#CFC8B8] flex items-end justify-center overflow-hidden"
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
              <div className="mt-0.5 text-right text-[10px] font-bold text-[#71717A]">{story.page}</div>
            </div>
          ))}
        </aside>

        {/* RIGHT 9 COLS GRAND FEATURE SPREAD */}
        <div className="lg:col-span-9 flex flex-col gap-4 order-1 lg:order-2">
          {/* Giant Heritage Headline Banner */}
          <div className="pb-3 border-b-2 border-[#0F5132]">
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 bg-[#0F5132] text-white font-extrabold text-xs">
                {edition.breakingTag}
              </span>
              <span className="text-xs font-bold text-[#B45309]">{edition.byline}</span>
            </div>
            <h1 className="font-display font-black text-2xl sm:text-4xl md:text-[46px] text-[#18181B] leading-[1.15]">
              {edition.mainHeadline}
            </h1>
            <p className="mt-2 text-sm sm:text-base font-semibold text-[#3F3F46] leading-snug">
              {edition.mainSubhead}
            </p>
          </div>

          {/* Photo on LEFT (5 cols) + Lead & Quote on RIGHT (7 cols) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div className="md:col-span-5">
              <FeaturePortrait
                portrait={portrait}
                displayName={displayName}
                caption={edition.photoCaption}
                captionBg="#0F5132"
                captionText="#FEF3C7"
                gradientClass="from-[#065F46] via-[#1E3A5F] to-[#18181B]"
              />
            </div>

            <div className="md:col-span-7 flex flex-col gap-3 text-xs sm:text-[13px] leading-relaxed text-[#27272A]">
              <p className="font-bold text-sm sm:text-[15px] text-[#18181B]">{edition.leadParagraph}</p>
              <blockquote className="bg-[#ECFDF5] border-l-4 border-[#0F5132] px-3.5 py-2.5 font-extrabold text-[#064E3B] text-xs sm:text-sm">
                {edition.columnThreeQuote}
              </blockquote>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <h3 className="font-extrabold text-sm text-[#0F5132] mb-1">{edition.columnOneTitle}</h3>
                  <p>{edition.columnOneBody}</p>
                </div>
                <div className="sm:border-l sm:border-[#CFC8B8] sm:pl-4">
                  <h3 className="font-extrabold text-sm text-[#B45309] mb-1">{edition.columnTwoTitle}</h3>
                  <p>{edition.columnTwoBody}</p>
                </div>
              </div>
              <p className="border-t border-dashed border-[#CFC8B8] pt-2">{edition.columnThreeBody}</p>
            </div>
          </div>

          {/* 3rd Promo Strip + Scorecard + Mascot Editorial */}
          <div className="pt-3 border-t-[4px] border-[#B45309] grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
            <div className="sm:col-span-4">
              <ScorecardBox
                level={level}
                sessionXpEarned={sessionXpEarned}
                sessionPointsDelta={sessionPointsDelta}
                totalPoints={playerProfile.progress.points ?? 0}
                headerBg="#0F5132"
                headerText="#FFFFFF"
                boxBg="#1C1917"
              />
            </div>
            <div className="sm:col-span-4 bg-[#1E3A5F] text-white p-3 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-extrabold text-[#FDE68A]">
                  {edition.topPromos[2].section} · {edition.topPromos[2].page}
                </span>
                <h4 className="mt-1 font-display font-extrabold text-sm leading-snug">
                  {edition.topPromos[2].headline}
                </h4>
              </div>
              <div className="flex items-end justify-between mt-2">
                <span className="text-[11px] font-semibold text-white/80">{edition.bottomEditorialTitle}</span>
                <img
                  src={edition.topPromos[2].character.expressions[edition.topPromos[2].expression]}
                  alt={edition.topPromos[2].character.satireName}
                  draggable={false}
                  className="w-16 h-16 object-contain object-bottom"
                />
              </div>
            </div>
            <div className="sm:col-span-4 border border-[#CFC8B8] bg-white p-3 flex items-end justify-between gap-2">
              <div className="flex-1 self-start">
                <span className="text-[10px] font-black text-[#0F5132]">{edition.bottomSection}</span>
                <h4 className="mt-0.5 font-display font-extrabold text-sm text-[#18181B] leading-snug">
                  {edition.bottomHeadline}
                </h4>
                <p className="mt-1 text-[11px] text-[#3F3F46] leading-snug">{edition.bottomEditorialBody}</p>
              </div>
              <motion.img
                src={edition.mascotCharacter.expressions[achievement.recommendedExpression]}
                alt={edition.mascotCharacter.satireName}
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                draggable={false}
                className="w-20 h-20 object-contain object-bottom shrink-0"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * LAYOUT 4: ক্রিয়েটিভ সমাচার — Modern Editorial Magazine-Broadsheet (Indigo/Coral/Acid Lime)
 * ============================================================================ */
function CreativeSomacharLayout(props: SharedPartsProps) {
  const { edition, achievement, playerProfile, sessionXpEarned, sessionPointsDelta, displayName, portrait, level } =
    props;

  return (
    <div
      className="w-full text-[#18181B] border border-[#D4D4D8] shadow-[0_14px_30px_rgba(0,0,0,0.45)] p-4 sm:p-6 md:p-8 text-left"
      style={{ backgroundColor: edition.theme.paperBg }}
    >
      {/* Asymmetric Modern Editorial Masthead */}
      <header className="pb-3 border-b-[4px] border-[#312E81] flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <span className="inline-block px-2 py-0.5 bg-[#B8EA14] text-[#18181B] font-mono text-[10px] font-black uppercase tracking-widest mb-1.5">
            CREATIVE EDITION · #{toBanglaDigits(edition.editionNumber)}
          </span>
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span className="font-display font-black text-4xl sm:text-6xl md:text-[68px] leading-none tracking-tight text-[#312E81]">
              {edition.mastheadLeft}
            </span>
            <span className="font-display font-black text-4xl sm:text-6xl md:text-[68px] leading-none tracking-tight text-[#E11D48]">
              {edition.mastheadRight}
            </span>
          </div>
        </div>

        <div className="md:text-right space-y-0.5 text-xs">
          <p className="font-extrabold text-[#312E81]">{edition.mastheadTagline}</p>
          <p className="font-bold text-[#52525B]">{edition.dateLineBn}</p>
          <p className="font-mono font-extrabold text-[#E11D48] text-[11px]">
            {edition.website} · {edition.pagesLabel}
          </p>
        </div>
      </header>

      {/* ASYMMETRIC MAGAZINE HERO FEATURE: HEADLINE & LEAD LEFT (7 COLS) | TALL PORTRAIT RIGHT (5 COLS) */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-2.5">
              <span className="px-2.5 py-0.5 bg-[#E11D48] text-white font-black text-xs">
                {edition.breakingTag}
              </span>
              <span className="text-xs font-bold text-[#312E81]">{edition.byline}</span>
            </div>
            <h1 className="font-display font-black text-2xl sm:text-4xl md:text-[46px] text-[#18181B] leading-[1.13] tracking-tight">
              {edition.mainHeadline}
            </h1>
            <p className="mt-3 text-sm sm:text-base md:text-lg font-semibold text-[#4338CA] leading-snug">
              {edition.mainSubhead}
            </p>
          </div>

          <div className="bg-[#EEF2FF] border-l-4 border-[#312E81] p-3.5 space-y-2">
            <p className="font-bold text-xs sm:text-sm text-[#18181B] leading-relaxed">
              {edition.leadParagraph}
            </p>
            <p className="font-extrabold text-xs sm:text-sm text-[#E11D48]">{edition.columnThreeQuote}</p>
          </div>
        </div>

        <div className="lg:col-span-5">
          <FeaturePortrait
            portrait={portrait}
            displayName={displayName}
            caption={edition.photoCaption}
            captionBg="#312E81"
            captionText="#D9F99D"
            gradientClass="from-[#312E81] via-[#4C1D95] to-[#1E1B4B]"
            aspectClass="aspect-[4/4.1]"
          />
        </div>
      </div>

      {/* CLEAN 3-COLUMN EDITORIAL STORY GRID */}
      <div className="mt-5 pt-4 border-t-2 border-[#E4E4E7] grid grid-cols-1 md:grid-cols-3 gap-5 text-xs sm:text-[13px] leading-relaxed text-[#27272A]">
        <div className="space-y-1.5">
          <h3 className="font-black text-sm text-[#312E81]">{edition.columnOneTitle}</h3>
          <p>{edition.columnOneBody}</p>
        </div>
        <div className="space-y-1.5 md:border-l md:border-[#E4E4E7] md:pl-5">
          <h3 className="font-black text-sm text-[#E11D48]">{edition.columnTwoTitle}</h3>
          <p>{edition.columnTwoBody}</p>
        </div>
        <div className="space-y-2 md:border-l md:border-[#E4E4E7] md:pl-5">
          <h3 className="font-black text-sm text-[#0D9488]">{edition.bottomEditorialTitle}</h3>
          <p>{edition.columnThreeBody}</p>
          <p className="font-bold text-[#18181B]">{edition.bottomEditorialBody}</p>
        </div>
      </div>

      {/* BOTTOM SHOWCASE: LEFT 8 COLS = HORIZONTAL STORY CARDS + PROMO STRIP | RIGHT 4 COLS = INDIGO SCORECARD & MASCOT */}
      <div className="mt-5 pt-4 border-t-[4px] border-[#312E81] grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 flex flex-col justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {edition.sideStories.map((story, idx) => (
              <div key={idx} className="bg-[#FAFAFA] border border-[#E4E4E7] p-3 flex flex-col justify-between gap-2">
                <div>
                  <span className="text-[10px] font-black text-[#E11D48]">{story.section}</span>
                  <h4 className="mt-0.5 font-display font-extrabold text-xs sm:text-sm text-[#18181B] leading-snug">
                    {story.headline}
                  </h4>
                  <p className="mt-1 text-[11px] text-[#52525B] leading-snug">{story.excerpt}</p>
                </div>
                <div className="flex items-end justify-between pt-1">
                  <span className="text-[10px] font-bold text-[#71717A]">{story.page}</span>
                  <img
                    src={story.character.expressions[story.expression]}
                    alt={story.character.satireName}
                    draggable={false}
                    className="w-14 h-14 object-contain object-bottom"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Sleek 3-Pill Editorial Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {edition.topPromos.map((promo, idx) => (
              <div
                key={idx}
                className="px-3 py-2 text-white text-xs font-bold leading-snug"
                style={{ backgroundColor: promo.bg }}
              >
                <span className="block text-[10px] opacity-85 mb-0.5">{promo.section}</span>
                {promo.headline}
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col justify-between gap-3">
          <ScorecardBox
            level={level}
            sessionXpEarned={sessionXpEarned}
            sessionPointsDelta={sessionPointsDelta}
            totalPoints={playerProfile.progress.points ?? 0}
            headerBg="#B8EA14"
            headerText="#18181B"
            boxBg="#312E81"
          />
          <div className="bg-[#FFF1F2] border-2 border-[#E11D48] p-3 flex items-end justify-between gap-2">
            <div className="flex-1 self-start">
              <span className="text-[10px] font-black text-[#E11D48]">{edition.bottomSection}</span>
              <h4 className="mt-0.5 font-display font-extrabold text-sm text-[#18181B] leading-snug">
                {edition.bottomHeadline}
              </h4>
            </div>
            <motion.img
              src={edition.mascotCharacter.expressions[achievement.recommendedExpression]}
              alt={edition.mascotCharacter.satireName}
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              draggable={false}
              className="w-20 h-20 object-contain object-bottom shrink-0"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * LAYOUT 5: বাংলার বকবক — Saffron Sunday Special (3-Zone Dual Sidebar + Center Hero!)
 * ============================================================================ */
function BanglarBokbokLayout(props: SharedPartsProps) {
  const { edition, achievement, playerProfile, sessionXpEarned, sessionPointsDelta, displayName, portrait, level } =
    props;

  return (
    <div
      className="w-full text-[#18181B] border-[3px] border-[#18181B] shadow-[0_14px_30px_rgba(0,0,0,0.45)] p-4 sm:p-6 md:p-8 text-left"
      style={{ backgroundColor: edition.theme.paperBg }}
    >
      {/* Framed Retro Sunday-Special Masthead */}
      <header className="border-[3px] border-double border-[#EA580C] bg-[#FFFDF7] px-4 py-3.5 text-center relative">
        <div className="inline-flex items-center gap-2 px-3 py-0.5 bg-[#18181B] text-[#FACC15] font-mono text-[10px] font-black uppercase tracking-widest mb-1.5">
          <span>★ সানডে রোস্ট স্পেশাল ★</span>
          <span>সংখ্যা #{toBanglaDigits(edition.editionNumber)}</span>
        </div>
        <div className="flex items-baseline justify-center gap-2.5 sm:gap-4 flex-wrap">
          <span className="font-display font-black text-4xl sm:text-6xl md:text-[72px] leading-none text-[#EA580C] drop-shadow-[2px_2px_0_#18181B]">
            {edition.mastheadLeft}
          </span>
          <span className="font-display font-black text-4xl sm:text-6xl md:text-[72px] leading-none text-[#18181B]">
            {edition.mastheadRight}
          </span>
        </div>
        <p className="mt-1.5 text-[11px] sm:text-xs font-extrabold text-[#9A3412]">{edition.mastheadTagline}</p>
      </header>

      {/* Saffron Accent Metadata Strip */}
      <div className="mt-2 py-1.5 px-3 bg-[#FFEDD5] border-y-2 border-[#18181B] flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs font-bold">
        <span>{edition.dateLineBn}</span>
        <span className="hidden md:inline text-[#9A3412]">{edition.priceLine}</span>
        <span className="font-mono font-black text-[#EA580C]">{edition.website}</span>
        <span>{edition.pagesLabel}</span>
      </div>

      {/* Comic-Framed Full-Width Giant Headline Box */}
      <div className="mt-3.5 bg-white border-[3px] border-[#18181B] shadow-[4px_4px_0_#EA580C] p-4 sm:p-5 text-center">
        <span className="inline-block px-3 py-0.5 bg-[#FACC15] border-2 border-[#18181B] text-[#18181B] font-black text-xs mb-2">
          ⚡ {edition.breakingTag} ⚡
        </span>
        <h1 className="font-display font-black text-2xl sm:text-4xl md:text-[46px] text-[#18181B] leading-[1.15]">
          {edition.mainHeadline}
        </h1>
        <p className="mt-2 text-sm sm:text-base font-bold text-[#9A3412] max-w-4xl mx-auto">
          {edition.mainSubhead}
        </p>
      </div>

      {/* 3-ZONE SUNDAY SPOTLIGHT: LEFT 3 COLS | CENTER 6 COLS GIANT HERO | RIGHT 3 COLS */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT SIDEBAR (3 COLS): 2 Stories + Scorecard */}
        <aside className="lg:col-span-3 flex flex-col gap-3.5 lg:border-r lg:border-[#E7D5B8] lg:pr-4 order-2 lg:order-1">
          {edition.sideStories.slice(0, 2).map((story, idx) => (
            <div key={idx} className="bg-white border-2 border-[#18181B] p-3">
              <span className="block text-[10px] font-black text-[#EA580C]">{story.section}</span>
              <h4 className="mt-0.5 font-display font-extrabold text-sm text-[#18181B] leading-snug">
                {story.headline}
              </h4>
              <div
                className="mt-1.5 h-20 w-full border border-[#E7D5B8] flex items-end justify-center overflow-hidden"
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
            </div>
          ))}

          <ScorecardBox
            level={level}
            sessionXpEarned={sessionXpEarned}
            sessionPointsDelta={sessionPointsDelta}
            totalPoints={playerProfile.progress.points ?? 0}
            headerBg="#EA580C"
            headerText="#FFFFFF"
            boxBg="#18181B"
          />
        </aside>

        {/* CENTER SPOTLIGHT (6 COLS): Giant Centered Portrait + 2 Story Columns */}
        <div className="lg:col-span-6 flex flex-col gap-4 order-1 lg:order-2">
          <FeaturePortrait
            portrait={portrait}
            displayName={displayName}
            caption={edition.photoCaption}
            captionBg="#18181B"
            captionText="#FACC15"
            gradientClass="from-[#C2410C] via-[#451A03] to-[#18181B]"
            aspectClass="aspect-[16/11]"
          />

          <div className="border-b-2 border-[#EA580C] pb-2 flex items-center justify-between gap-2 text-xs font-extrabold text-[#EA580C]">
            <span>{edition.byline}</span>
            <span>ঢাকা · প্রথম পাতা</span>
          </div>

          <p className="font-bold text-sm text-[#18181B] leading-relaxed">{edition.leadParagraph}</p>

          <blockquote className="bg-[#FFEDD5] border-2 border-[#EA580C] px-4 py-2.5 text-center font-black text-sm text-[#9A3412]">
            {edition.columnThreeQuote}
          </blockquote>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-[13px] leading-relaxed text-[#27272A]">
            <div className="space-y-1.5">
              <h3 className="font-black text-sm text-[#EA580C]">{edition.columnOneTitle}</h3>
              <p>{edition.columnOneBody}</p>
            </div>
            <div className="space-y-1.5 sm:border-l sm:border-[#E7D5B8] sm:pl-4">
              <h3 className="font-black text-sm text-[#18181B]">{edition.columnTwoTitle}</h3>
              <p>{edition.columnTwoBody}</p>
              <p className="pt-1">{edition.columnThreeBody}</p>
            </div>
          </div>
        </div>

        {/* RIGHT SIDEBAR (3 COLS): 3rd Story + 2 Promo Cards + Popping Mascot Box */}
        <aside className="lg:col-span-3 flex flex-col gap-3.5 lg:border-l lg:border-[#E7D5B8] lg:pl-4 order-3">
          <div className="bg-white border-2 border-[#18181B] p-3">
            <span className="block text-[10px] font-black text-[#0284C7]">{edition.sideStories[2].section}</span>
            <h4 className="mt-0.5 font-display font-extrabold text-sm text-[#18181B] leading-snug">
              {edition.sideStories[2].headline}
            </h4>
            <div
              className="mt-1.5 h-20 w-full border border-[#E7D5B8] flex items-end justify-center overflow-hidden"
              style={{ backgroundColor: edition.sideStories[2].character.surfaceTint }}
            >
              <img
                src={edition.sideStories[2].character.expressions[edition.sideStories[2].expression]}
                alt={edition.sideStories[2].character.satireName}
                draggable={false}
                className="h-[92%] w-auto object-contain object-bottom"
              />
            </div>
            <p className="mt-1.5 text-xs text-[#3F3F46] leading-snug">{edition.sideStories[2].excerpt}</p>
          </div>

          {edition.topPromos.slice(0, 2).map((promo, idx) => (
            <div
              key={idx}
              className="p-3 text-white flex items-center gap-2 border-2 border-[#18181B]"
              style={{ backgroundColor: promo.bg }}
            >
              <div className="flex-1 min-w-0">
                <span className="block text-[10px] font-bold opacity-90">{promo.section}</span>
                <p className="text-xs font-extrabold leading-snug">{promo.headline}</p>
              </div>
              <img
                src={promo.character.expressions[promo.expression]}
                alt={promo.character.satireName}
                draggable={false}
                className="w-14 h-14 object-contain object-bottom shrink-0"
              />
            </div>
          ))}

          {/* Sunday Mascot Roast Column */}
          <div className="bg-[#FEF9C3] border-2 border-[#18181B] p-3 text-center">
            <span className="inline-block px-2 py-0.5 bg-[#EA580C] text-white text-[10px] font-black">
              {edition.bottomSection}
            </span>
            <h4 className="mt-1.5 font-display font-black text-sm text-[#18181B] leading-snug">
              {edition.bottomHeadline}
            </h4>
            <motion.img
              src={edition.mascotCharacter.expressions[achievement.recommendedExpression]}
              alt={edition.mascotCharacter.satireName}
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              draggable={false}
              className="w-24 h-24 mx-auto my-1.5 object-contain object-bottom"
            />
            <p className="text-[11px] font-semibold text-[#3F3F46] leading-snug">
              {edition.bottomEditorialBody}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function NewspaperFrontPage(props: NewspaperFrontPageProps) {
  const displayName = props.playerProfile.name.trim() || 'ডিজাইনার ভাই';
  const portrait = resolvePlayerPortrait(props.playerProfile);
  const level = computeLevelInfo(props.playerProfile.progress.totalXp).level;

  const shared: SharedPartsProps = {
    ...props,
    displayName,
    portrait,
    level,
  };

  switch (props.edition.layoutId) {
    case 'doinik_faak':
      return <DoinikFaakLayout {...shared} />;
    case 'kajer_kontho':
      return <KajerKonthoLayout {...shared} />;
    case 'creative_somachar':
      return <CreativeSomacharLayout {...shared} />;
    case 'banglar_bokbok':
      return <BanglarBokbokLayout {...shared} />;
    case 'bangladesh_pending':
    default:
      return <BangladeshPendingLayout {...shared} />;
  }
}
