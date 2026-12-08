import { motion } from 'framer-motion';
import { Award, Gamepad2, RotateCcw, Trophy } from 'lucide-react';
import type { CharacterDefinition, ExpressionId } from '../../../shared/types';
import type { XpAwardSummary } from '../utils/progression';
import { getMilestoneFrameSpec } from '../utils/milestoneFrames';
import { soundEngine } from '../utils/sound';

export interface MiniGameResultCardProps {
  gameTitle: string;
  headline: string;
  roastQuote: string;
  boss: CharacterDefinition;
  bossExpression: ExpressionId;
  scoreLabel: string;
  scoreValue: string;
  bestValue: string;
  isNewBest: boolean;
  reward: XpAwardSummary | null;
  onPlayAgain: () => void;
  onBackToHub: () => void;
  onOpenProfile: () => void;
}

export function MiniGameResultCard({
  gameTitle,
  headline,
  roastQuote,
  boss,
  bossExpression,
  scoreLabel,
  scoreValue,
  bestValue,
  isNewBest,
  reward,
  onPlayAgain,
  onBackToHub,
  onOpenProfile,
}: MiniGameResultCardProps) {
  const newBadge =
    reward && reward.newlyUnlockedBadges.length > 0
      ? reward.newlyUnlockedBadges[reward.newlyUnlockedBadges.length - 1]
      : null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 14 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      className="w-full max-w-2xl mx-auto brutal-card rounded-3xl p-5 sm:p-7 text-left space-y-5"
    >
      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-dashed border-[#E4E4E7]">
        <span className="font-mono text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-[#18181B] text-[#FFC93C]">
          {gameTitle} · RESULT
        </span>
        {isNewBest && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#B8EA14] border-2 border-[#18181B] font-mono text-[11px] font-black text-[#18181B]">
            <Trophy className="w-3.5 h-3.5" />
            <span>NEW HIGH SCORE!</span>
          </span>
        )}
      </div>

      {/* Boss Sprite + Roast Verdict */}
      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div
          className="w-32 h-32 rounded-2xl border-2 border-[#18181B] shadow-[4px_4px_0px_#18181B] shrink-0 flex items-end justify-center overflow-hidden"
          style={{ backgroundColor: boss.surfaceTint }}
        >
          <img
            src={boss.expressions[bossExpression]}
            alt={boss.satireName}
            draggable={false}
            className="w-[94%] h-[94%] object-contain object-bottom"
          />
        </div>

        <div className="flex-1 text-center sm:text-left">
          <span
            className="inline-block px-2.5 py-0.5 rounded-full border border-[#18181B] text-[11px] font-display font-extrabold text-[#18181B]"
            style={{ backgroundColor: boss.surfaceTint }}
          >
            {boss.satireName} SAYS
          </span>
          <h2 className="mt-1.5 font-display font-black text-2xl sm:text-3xl text-[#18181B] leading-tight">
            {headline}
          </h2>
          <p className="mt-1.5 text-sm font-semibold text-[#3F3F46] leading-relaxed">
            “{roastQuote}”
          </p>
        </div>
      </div>

      {/* Score + XP + Agency Points Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono">
        <div className="rounded-xl bg-[#FFFBF2] border-2 border-[#18181B] p-3">
          <span className="block text-[10px] font-bold text-[#71717A] uppercase">{scoreLabel}</span>
          <span className="font-display font-black text-xl text-[#18181B]">{scoreValue}</span>
        </div>
        <div className="rounded-xl bg-[#FFFBF2] border-2 border-[#18181B] p-3">
          <span className="block text-[10px] font-bold text-[#71717A] uppercase">BEST</span>
          <span className="font-display font-black text-xl text-[#18181B]">{bestValue}</span>
        </div>
        <div className="rounded-xl bg-[#FFF9E5] border-2 border-[#18181B] p-3">
          <span className="block text-[10px] font-bold text-[#71717A] uppercase">XP EARNED</span>
          <span className="font-display font-black text-xl text-[#18181B]">
            +{reward?.xpEarned ?? 0} XP
          </span>
        </div>
        <div
          className={`rounded-xl border-2 border-[#18181B] p-3 ${
            (reward?.pointsDelta ?? 0) >= 0 ? 'bg-[#ECFCCB]' : 'bg-[#FFE4E6]'
          }`}
        >
          <span className="block text-[10px] font-bold text-[#71717A] uppercase">AGENCY PTS</span>
          <span
            className={`font-display font-black text-xl ${
              (reward?.pointsDelta ?? 0) >= 0 ? 'text-[#18181B]' : 'text-[#E11D48]'
            }`}
          >
            {(reward?.pointsDelta ?? 0) >= 0
              ? `+${reward?.pointsDelta ?? 0}`
              : `${reward?.pointsDelta ?? 0}`}{' '}
            PTS
          </span>
        </div>
      </div>

      {/* Newly Unlocked Milestone Frame Celebration */}
      {newBadge && (
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onOpenProfile();
          }}
          className="w-full rounded-2xl bg-[#18181B] text-white border-2 border-[#18181B] shadow-[4px_4px_0px_#B8EA14] px-4 py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#27272A] transition-colors"
        >
          <div className="flex items-center gap-2.5 text-left">
            <Award className="w-6 h-6 text-[#FFC93C] shrink-0" />
            <div>
              <div className="font-mono text-[10px] font-extrabold text-[#B8EA14] uppercase">
                🎉 New Milestone Frame Unlocked (Lv.{newBadge.level})!
              </div>
              <div className="font-display font-extrabold text-sm">
                {getMilestoneFrameSpec(newBadge.level).frameName}
              </div>
            </div>
          </div>
          <span className="font-mono text-xs font-extrabold text-[#FFC93C] shrink-0">
            Equip →
          </span>
        </button>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => {
            soundEngine.stopAllSfx();
            soundEngine.playClick();
            onPlayAgain();
          }}
          className="flex-1 brutal-btn inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#FF5A36] hover:bg-[#FF461F] text-white font-display font-extrabold text-sm sm:text-base cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" strokeWidth={2.5} />
          <span>আবার খেলো (Play Again)</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.stopAllSfx();
            soundEngine.playClick();
            onBackToHub();
          }}
          className="flex-1 brutal-btn inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#FFC93C] hover:bg-[#FBBF24] text-[#18181B] font-display font-extrabold text-sm sm:text-base cursor-pointer"
        >
          <Gamepad2 className="w-4 h-4" strokeWidth={2.5} />
          <span>সব গেম দেখো (Game Hub)</span>
        </button>
      </div>
    </motion.div>
  );
}
