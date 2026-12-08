import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Download,
  Gamepad2,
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
import { NewspaperFrontPage } from '../components/NewspaperFrontPage';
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
  type NewspaperEdition,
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
  onBackToHub: () => void;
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
  onBackToHub,
  onPlayAgain,
  isStartingAgain,
}: ResultScreenProps) {
  const [printRun, setPrintRun] = useState(0);
  const [isPrinting, setIsPrinting] = useState(true);
  const [savingPng, setSavingPng] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);

  const levelInfo = computeLevelInfo(playerProfile.progress.totalXp);

  // Fresh random Bangladeshi newspaper (1 of 5 unique layouts) generated on every quiz completion
  const [edition, setEdition] = useState<NewspaperEdition>(() =>
    generateNewspaperEdition(
      achievement,
      featuredCharacter,
      playerProfile,
      sessionXpEarned,
      sessionPointsDelta
    )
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
      showToast(`${edition.mastheadName} PNG downloaded!`);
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

  const handleSwitchPaper = () => {
    soundEngine.playClick();
    setEdition((prev) =>
      generateNewspaperEdition(
        achievement,
        featuredCharacter,
        playerProfile,
        sessionXpEarned,
        sessionPointsDelta,
        prev.layoutId
      )
    );
    setPrintRun((n) => n + 1);
  };

  return (
    <main className="w-full max-w-7xl mx-auto px-3 sm:px-6 flex-1 flex flex-col justify-between py-2.5 sm:py-4 gap-4">
      {/* FULL-PAGE-WIDTH BANGLADESHI NEWSPAPER PRINTING PRESS STAGE */}
      <section className="w-full">
        <div className="relative rounded-3xl border-[3px] border-[#18181B] shadow-[6px_6px_0px_#18181B] bg-[#27272A] p-2.5 sm:p-4 pr-7 sm:pr-10 overflow-hidden">
          {/* Press Top Ribbon */}
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="inline-flex items-center gap-2 flex-wrap">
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
              <span
                className="px-2 py-0.5 rounded-full font-display text-[10px] font-extrabold text-white"
                style={{ backgroundColor: edition.theme.primaryColor }}
              >
                {edition.theme.badgeText}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSwitchPaper}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFC93C] hover:bg-[#FBBF24] text-[#18181B] font-mono text-[10px] font-extrabold cursor-pointer transition-colors"
                title="অন্য পত্রিকায় নতুন লেআউটে ছাপাও!"
              >
                <Newspaper className="w-3 h-3" />
                <span>অন্য পত্রিকা</span>
              </button>
              <button
                type="button"
                onClick={handleReprint}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[#FFC93C] font-mono text-[10px] font-bold cursor-pointer transition-colors"
              >
                <Printer className="w-3 h-3" />
                <span>Re-Print</span>
              </button>
            </div>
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
              key={`news-print-${edition.layoutId}-${printRun}`}
              initial={{ x: '104%' }}
              animate={{
                x: ['104%', '82%', '59%', '36%', '14%', '0%'],
              }}
              transition={{
                duration: 2.35,
                times: [0, 0.2, 0.42, 0.64, 0.85, 1],
                ease: ['easeOut', 'easeInOut', 'easeOut', 'easeInOut', 'easeOut'],
              }}
            >
              <NewspaperFrontPage
                edition={edition}
                achievement={achievement}
                playerProfile={playerProfile}
                sessionXpEarned={sessionXpEarned}
                sessionPointsDelta={sessionPointsDelta}
              />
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

          <button
            type="button"
            onClick={() => {
              soundEngine.stopAllSfx();
              soundEngine.playClick();
              onBackToHub();
            }}
            className="brutal-btn inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-[#FFFBF2] text-[#18181B] font-display font-extrabold text-xs sm:text-sm cursor-pointer"
          >
            <Gamepad2 className="w-4 h-4" strokeWidth={2.5} />
            <span>All Games</span>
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
