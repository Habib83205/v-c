import { useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Share2, Check, Download, Award } from 'lucide-react';
import type {
  AchievementResult,
  CharacterDefinition,
  PlayerProfile,
} from '../../../shared/types';
import { CHARACTERS } from '../data/characters';
import { CharacterStage } from '../components/CharacterStage';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { MilestoneBadgeIcon } from '../components/MilestoneBadge';
import { TermsFooter } from '../components/TermsFooter';
import {
  MAX_LEVEL,
  computeLevelInfo,
  type MilestoneBadge,
} from '../utils/progression';
import { buildShareText, downloadShareCardPng } from '../utils/shareCard';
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

const CONFETTI_PIECES = [
  { x: '-160px', y: '-110px', color: '#FF5A36', rotate: -35, delay: 0.05 },
  { x: '165px', y: '-105px', color: '#FFC93C', rotate: 42, delay: 0.08 },
  { x: '-120px', y: '-145px', color: '#2EC4B6', rotate: 28, delay: 0.12 },
  { x: '115px', y: '-148px', color: '#3B82F6', rotate: -48, delay: 0.14 },
  { x: '-190px', y: '-40px', color: '#FFC93C', rotate: 65, delay: 0.18 },
  { x: '190px', y: '-45px', color: '#FF5A36', rotate: -62, delay: 0.2 },
  { x: '-70px', y: '-155px', color: '#8B5CF6', rotate: 18, delay: 0.1 },
  { x: '72px', y: '-158px', color: '#2EC4B6', rotate: -22, delay: 0.16 },
];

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
  const [copied, setCopied] = useState(false);
  const [savingPng, setSavingPng] = useState(false);

  const cameoCharacters = CHARACTERS.filter((c) => c.id !== featuredCharacter.id);
  const levelInfo = computeLevelInfo(playerProfile.progress.totalXp);

  const handleShareText = async () => {
    soundEngine.playClick();
    const shareText = buildShareText(achievement, playerProfile);

    try {
      if (navigator.share) {
        await navigator.share({
          title: `V&C.exe — ${achievement.title}`,
          text: shareText,
        });
        return;
      }
    } catch {
      // Fall through to clipboard copy
    }

    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shareText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  const handleDownloadCard = async () => {
    if (savingPng) return;
    soundEngine.playClick();
    setSavingPng(true);
    try {
      await downloadShareCardPng(achievement, featuredCharacter, playerProfile);
    } finally {
      setSavingPng(false);
    }
  };

  return (
    <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 flex-1 flex flex-col justify-between py-4 sm:py-6 gap-5">
      <motion.section
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        className="brutal-card rounded-3xl p-6 sm:p-8 md:p-10 relative overflow-hidden"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          {/* LEFT: Celebratory Character Showcase */}
          <div className="lg:col-span-5 flex flex-col items-center relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 z-0"
            >
              {CONFETTI_PIECES.map((piece, idx) => (
                <motion.span
                  key={idx}
                  initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
                  animate={{
                    x: piece.x,
                    y: piece.y,
                    scale: [0, 1.15, 0.9],
                    opacity: [1, 1, 0],
                    rotate: piece.rotate,
                  }}
                  transition={{
                    duration: 1.2,
                    delay: piece.delay,
                    ease: 'easeOut',
                  }}
                  className="absolute w-3.5 h-3.5 rounded-sm border-[1.5px] border-[#18181B]"
                  style={{ backgroundColor: piece.color }}
                />
              ))}
            </div>

            <CharacterStage
              character={featuredCharacter}
              expression={achievement.recommendedExpression}
              size="lg"
            />

            {/* Cheering Management Cameo Trio */}
            <div className="mt-5 flex items-center justify-center gap-2.5">
              {cameoCharacters.map((char, idx) => (
                <motion.div
                  key={char.id}
                  initial={{ opacity: 0, y: 12, scale: 0.85 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: 0.3 + idx * 0.08 }}
                  className="w-14 h-14 rounded-2xl border-2 border-[#18181B] shadow-[2px_2px_0px_#18181B] overflow-hidden flex items-end justify-center"
                  style={{ backgroundColor: char.surfaceTint }}
                  title={char.satireName}
                >
                  <motion.img
                    src={char.expressions.celebrating_hype}
                    alt={char.satireName}
                    animate={{ y: [0, -3, 0] }}
                    transition={{
                      duration: 1.8 + idx * 0.3,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="w-[92%] h-[92%] object-contain object-bottom"
                  />
                </motion.div>
              ))}
            </div>
          </div>

          {/* RIGHT: Personalized Achievement Certificate */}
          <div className="lg:col-span-7 flex flex-col items-start text-left">
            {/* Awarded-To Player Header */}
            {playerProfile.name.trim() && (
              <div className="mb-3 inline-flex items-center gap-2.5 px-3 py-1.5 rounded-2xl bg-[#FFFBF2] border-2 border-[#18181B]">
                <ProfileAvatar
                  avatarId={playerProfile.avatarId}
                  customPhotoUrl={playerProfile.customAvatarDataUrl}
                  size="xs"
                />
                <span className="text-xs font-bold text-[#18181B]">
                  Awarded to <span className="text-[#FF5A36]">{playerProfile.name.trim()}</span>
                  <span className="text-[#71717A] font-medium"> · {playerProfile.designation}</span>
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFC93C] border-2 border-[#18181B] shadow-[2px_2px_0px_#18181B] font-mono text-xs font-bold uppercase tracking-wide text-[#18181B]">
                <Award className="w-3.5 h-3.5" strokeWidth={2.5} />
                Achievement Unlocked
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#D6F7F3] border-2 border-[#18181B] font-mono text-xs font-bold text-[#18181B]">
                {achievement.rankTag}
              </span>
            </div>

            <h1 className="font-display font-extrabold text-3xl sm:text-4xl md:text-[42px] text-[#18181B] leading-tight tracking-tight">
              {achievement.title}
            </h1>

            <p className="mt-4 text-lg sm:text-xl font-medium text-[#27272A] leading-relaxed">
              {achievement.description}
            </p>

            {/* Playful .exe Status Strip */}
            <div className="mt-5 w-full rounded-2xl bg-[#18181B] text-[#FFFBF2] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 border-2 border-[#18181B] shadow-[4px_4px_0px_#FFC93C]">
              <div className="font-mono text-xs sm:text-sm font-semibold text-[#FFC93C]">
                &gt; {achievement.statusLine}
              </div>
              <div className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#2EC4B6] text-[#18181B]">
                Agency Approved: {achievement.approvedCount}/{achievement.totalQuestions}
              </div>
            </div>

            {/* Session XP, Points & Level Progress Bar (Lv. 1 - 999) */}
            <div className="mt-4 w-full rounded-2xl bg-[#FFFBF2] border-2 border-[#18181B] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold mb-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[#18181B]">
                  <span>
                    LEVEL {levelInfo.level} / {MAX_LEVEL}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#FFC93C] border border-[#18181B]">
                    +{sessionXpEarned} XP
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded border border-[#18181B] ${
                      sessionPointsDelta >= 0
                        ? 'bg-[#B8EA14] text-[#18181B]'
                        : 'bg-[#FFE4E6] text-[#E11D48]'
                    }`}
                  >
                    {sessionPointsDelta >= 0
                      ? `+${sessionPointsDelta} PTS`
                      : `${sessionPointsDelta} PTS`}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#18181B] text-[#B8EA14]">
                    TOTAL: {playerProfile.progress.points ?? 0} PTS
                  </span>
                </div>
                <span className="text-[#52525B]">
                  {levelInfo.isMaxLevel
                    ? 'MAX LEVEL!'
                    : `${levelInfo.currentLevelXp}/${levelInfo.xpForNextLevel} XP · Next Badge Lv.${levelInfo.nextBadgeLevel ?? 999}`}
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

              {sessionUnlockedBadges.length > 0 && (
                <div className="mt-3 pt-3 border-t border-dashed border-[#18181B]/30 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <MilestoneBadgeIcon
                      badge={sessionUnlockedBadges[sessionUnlockedBadges.length - 1]}
                      unlocked
                      size="sm"
                    />
                    <div>
                      <div className="font-mono text-[10px] font-extrabold uppercase text-[#FF5A36]">
                        New Unique Profile Badge Unlocked!
                      </div>
                      <div className="font-display font-extrabold text-sm text-[#18181B]">
                        {sessionUnlockedBadges[sessionUnlockedBadges.length - 1].title} (Lv.{' '}
                        {sessionUnlockedBadges[sessionUnlockedBadges.length - 1].level})
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenProfile();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#2EC4B6] border-2 border-[#18181B] font-mono text-xs font-extrabold text-[#18181B] cursor-pointer"
                  >
                    View on Profile →
                  </button>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="mt-6 w-full flex flex-wrap items-center gap-3">
              <motion.button
                type="button"
                disabled={isStartingAgain}
                onClick={onPlayAgain}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="brutal-btn flex-1 sm:flex-none inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl bg-[#FF5A36] hover:bg-[#FF461F] text-white font-display font-extrabold text-base sm:text-lg cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" strokeWidth={2.5} />
                <span>Play Again</span>
              </motion.button>

              <motion.button
                type="button"
                onClick={handleShareText}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="brutal-btn inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#FFC93C] hover:bg-[#FFBE1A] text-[#18181B] font-display font-bold text-base cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" strokeWidth={2.75} />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" strokeWidth={2.5} />
                    <span>Share Result</span>
                  </>
                )}
              </motion.button>

              <motion.button
                type="button"
                disabled={savingPng}
                onClick={handleDownloadCard}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="brutal-btn inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl bg-white hover:bg-[#FFF5D6] text-[#18181B] font-display font-bold text-sm sm:text-base cursor-pointer"
                title="Download shareable PNG card"
              >
                <Download className="w-4 h-4" strokeWidth={2.5} />
                <span>Card PNG</span>
              </motion.button>
            </div>
          </div>
        </div>
      </motion.section>

      <TermsFooter />
    </main>
  );
}
