import { useState } from 'react';
import { motion, type TargetAndTransition } from 'framer-motion';
import type { CharacterDefinition, ExpressionId } from '../../../shared/types';

interface CharacterStageProps {
  character: CharacterDefinition;
  expression: ExpressionId;
  size?: 'md' | 'lg';
  showBadge?: boolean;
}

/**
 * Super-expressive, lively Framer Motion cartoon animations for ALL 12 poses/behaviours.
 */
function getExpressionLoop(expression: ExpressionId): TargetAndTransition {
  switch (expression) {
    case 'laughing':
      return {
        y: [0, -16, 3, -13, 2, -9, 1, -5, 0],
        rotate: [0, -5, 5, -4.5, 4.5, -3, 3, 0],
        scaleY: [1, 1.07, 0.94, 1.06, 0.95, 1.04, 1],
        scaleX: [1, 0.95, 1.06, 0.96, 1.05, 0.98, 1],
        transition: {
          duration: 1.05,
          repeat: Infinity,
          repeatDelay: 0.2,
          ease: 'easeInOut',
        },
      };
    case 'sarcastic_smirk':
      return {
        rotate: [0, -5, 3, -4, 1.5, 0],
        y: [0, -8, 1, -5, 0],
        scale: [1, 1.04, 0.99, 1.03, 1],
        transition: {
          duration: 2.3,
          repeat: Infinity,
          ease: 'easeInOut',
        },
      };
    case 'shocked':
      return {
        y: [0, -24, 4, -12, 2, -5, 0],
        x: [0, -6, 6, -5, 5, -3, 3, 0],
        scale: [1, 1.1, 0.93, 1.05, 0.98, 1],
        transition: {
          duration: 0.82,
          repeat: Infinity,
          repeatDelay: 0.9,
          ease: 'easeOut',
        },
      };
    case 'funny_angry':
      return {
        x: [0, -9, 9, -8, 8, -6, 6, -3, 3, 0],
        y: [0, -4, 0, -4, 0],
        rotate: [0, -4, 4, -3.5, 3.5, 0],
        scale: [1, 1.06, 0.97, 1.06, 1],
        transition: {
          duration: 0.58,
          repeat: Infinity,
          repeatDelay: 0.55,
          ease: 'easeInOut',
        },
      };
    case 'facepalm':
      return {
        rotate: [0, -9, -5, -8, -3, 0],
        y: [0, 10, 4, 8, 2, 0],
        scaleY: [1, 0.95, 0.98, 0.95, 1],
        transition: {
          duration: 2.0,
          repeat: Infinity,
          ease: 'easeInOut',
        },
      };
    case 'thinking':
      return {
        rotate: [0, 6, -3, 5, -2, 0],
        y: [0, -7, 0, -5, 0],
        scale: [1, 1.035, 1, 1.025, 1],
        transition: {
          duration: 2.5,
          repeat: Infinity,
          ease: 'easeInOut',
        },
      };
    case 'sipping_tea':
      return {
        rotate: [0, -7, -7, 2.5, 0],
        y: [0, -9, -9, 1, 0],
        scale: [1, 1.045, 1.045, 0.99, 1],
        transition: {
          duration: 2.1,
          repeat: Infinity,
          ease: 'easeInOut',
        },
      };
    case 'clapping_sarcastic':
      return {
        scale: [1, 1.08, 0.95, 1.08, 0.95, 1.08, 0.96, 1],
        y: [0, -10, 2, -10, 2, -10, 0],
        rotate: [0, -3.5, 3.5, -3.5, 3.5, -2, 0],
        transition: {
          duration: 1.15,
          repeat: Infinity,
          repeatDelay: 0.35,
          ease: 'easeInOut',
        },
      };
    case 'mic_drop_cool':
      return {
        y: [0, -11, 2, -6, 0],
        rotate: [0, 4.5, -3, 3.5, 0],
        scale: [1, 1.06, 0.98, 1.04, 1],
        transition: {
          duration: 1.8,
          repeat: Infinity,
          ease: 'easeInOut',
        },
      };
    case 'evil_plotting':
      return {
        scale: [1, 1.12, 1.05, 1.13, 1],
        rotate: [0, 4, -4, 5, -3, 0],
        y: [0, -6, 2, -7, 0],
        transition: {
          duration: 2.2,
          repeat: Infinity,
          ease: 'easeInOut',
        },
      };
    case 'checking_watch':
      return {
        x: [0, -5, 5, -5, 5, -3, 3, 0],
        y: [0, -6, 0, -4, 0],
        rotate: [0, -4, 4, -3, 3, 0],
        scale: [1, 1.04, 0.98, 1.04, 1],
        transition: {
          duration: 0.72,
          repeat: Infinity,
          repeatDelay: 0.45,
          ease: 'easeInOut',
        },
      };
    case 'celebrating_hype':
      return {
        y: [0, -20, 3, -15, 2, -9, 0],
        rotate: [0, -6, 6, -5, 5, 0],
        scale: [1, 1.09, 0.94, 1.07, 0.97, 1],
        transition: {
          duration: 1.1,
          repeat: Infinity,
          repeatDelay: 0.25,
          ease: 'easeInOut',
        },
      };
  }
}

/**
 * Dynamic stage pulse/shake & animated comic overlays for ALL 12 poses!
 */
function StageMotionFX({ expression }: { expression: ExpressionId }) {
  if (expression === 'laughing') {
    return (
      <>
        <motion.span
          aria-hidden="true"
          animate={{ opacity: [0, 1, 1, 0], scale: [0.6, 1.2, 1, 0.85], y: [10, -14, -24, -34] }}
          transition={{ duration: 1.25, repeat: Infinity, repeatDelay: 0.25 }}
          className="pointer-events-none absolute top-4 right-3 z-20 font-display font-black text-sm px-2.5 py-0.5 rounded-lg bg-[#FFC93C] border-2 border-[#18181B] rotate-12 shadow-[2px_2px_0px_#18181B]"
        >
          BWAHAHA!
        </motion.span>
        <motion.span
          aria-hidden="true"
          animate={{ opacity: [0, 1, 0], y: [8, -16, -26], rotate: [-14, -4, -18] }}
          transition={{ duration: 1.15, delay: 0.35, repeat: Infinity, repeatDelay: 0.35 }}
          className="pointer-events-none absolute top-11 left-3 z-20 font-display font-black text-xs px-2 py-0.5 rounded-md bg-[#FF5A36] text-white border-2 border-[#18181B]"
        >
          হাহাহা!
        </motion.span>
      </>
    );
  }

  if (expression === 'sarcastic_smirk') {
    return (
      <>
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute top-5 right-5 z-20 w-7 h-7 text-[#FFC93C]"
          animate={{ scale: [0.6, 1.35, 0.6], rotate: [0, 45, 0], opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 1.6, repeat: Infinity }}
        >
          <path d="M12 1L14.8 9.2L23 12L14.8 14.8L12 23L9.2 14.8L1 12L9.2 9.2Z" fill="currentColor" stroke="#18181B" strokeWidth="1.6" />
        </motion.svg>
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute top-14 left-4 z-20 w-5 h-5 text-[#2EC4B6]"
          animate={{ scale: [0.5, 1.3, 0.5], rotate: [0, -45, 0], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, delay: 0.4, repeat: Infinity }}
        >
          <path d="M12 1L14.8 9.2L23 12L14.8 14.8L12 23L9.2 14.8L1 12L9.2 9.2Z" fill="currentColor" stroke="#18181B" strokeWidth="1.8" />
        </motion.svg>
      </>
    );
  }

  if (expression === 'shocked') {
    return (
      <>
        <motion.div
          aria-hidden="true"
          animate={{ scale: [0.85, 1.18, 0.85], opacity: [0.2, 0.55, 0.2] }}
          transition={{ duration: 0.7, repeat: Infinity }}
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background:
              'repeating-conic-gradient(from 0deg, rgba(255,90,54,0.16) 0deg 10deg, transparent 10deg 24deg)',
          }}
        />
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute top-4 left-4 z-20 font-display font-black text-base px-2.5 py-0.5 rounded-lg bg-[#FF5A36] text-white border-2 border-[#18181B] -rotate-12 shadow-[2px_2px_0px_#18181B]"
          animate={{ scale: [0.88, 1.26, 0.92], rotate: [-16, -6, -16] }}
          transition={{ duration: 0.65, repeat: Infinity, repeatDelay: 0.4 }}
        >
          WAIT?!
        </motion.div>
      </>
    );
  }

  if (expression === 'funny_angry') {
    return (
      <>
        <motion.div
          aria-hidden="true"
          animate={{ opacity: [0.1, 0.4, 0.1] }}
          transition={{ duration: 0.55, repeat: Infinity }}
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background: 'radial-gradient(circle, rgba(239,68,68,0.35) 0%, transparent 72%)',
          }}
        />
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute top-5 left-4 z-20 w-6 h-6 rounded-full bg-white border-2 border-[#18181B]"
          animate={{ y: [4, -16, -28], x: [0, -8, -14], opacity: [0, 1, 0], scale: [0.5, 1.2, 1.45] }}
          transition={{ duration: 0.95, repeat: Infinity }}
        />
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute top-7 right-4 z-20 w-5 h-5 rounded-full bg-white border-2 border-[#18181B]"
          animate={{ y: [4, -14, -26], x: [0, 8, 14], opacity: [0, 1, 0], scale: [0.5, 1.15, 1.4] }}
          transition={{ duration: 0.95, delay: 0.3, repeat: Infinity }}
        />
      </>
    );
  }

  if (expression === 'facepalm') {
    return (
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute top-4 left-4 z-20 font-mono font-extrabold text-xs px-2.5 py-0.5 rounded-lg bg-[#EDE9FE] text-[#18181B] border-2 border-[#18181B] -rotate-6 shadow-[2px_2px_0px_#18181B]"
        animate={{ y: [0, 6, 0], rotate: [-8, -3, -8] }}
        transition={{ duration: 1.8, repeat: Infinity }}
      >
        *facepalm*
      </motion.span>
    );
  }

  if (expression === 'sipping_tea') {
    return (
      <>
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute top-4 left-4 z-20 font-mono font-extrabold text-xs px-2.5 py-0.5 rounded-lg bg-[#FFF3CC] text-[#18181B] border-2 border-[#18181B] -rotate-6 shadow-[2px_2px_0px_#18181B]"
          animate={{ y: [0, -7, 0], opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 1.7, repeat: Infinity }}
        >
          *slurp* ☕
        </motion.span>
        {[0, 1].map((i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            animate={{ y: [10, -24], x: [0, i === 0 ? -5 : 5, 0], opacity: [0, 0.85, 0] }}
            transition={{ duration: 1.6, delay: i * 0.6, repeat: Infinity }}
            className="pointer-events-none absolute bottom-28 right-10 z-20 w-3 h-3 rounded-full bg-white/90 border border-[#18181B]"
          />
        ))}
      </>
    );
  }

  if (expression === 'clapping_sarcastic') {
    return (
      <>
        <motion.div
          aria-hidden="true"
          animate={{ scale: [0.85, 1.25], opacity: [0.55, 0] }}
          transition={{ duration: 0.65, repeat: Infinity }}
          className="pointer-events-none absolute inset-6 rounded-full border-[3px] border-[#FFC93C] z-0"
        />
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute top-4 right-4 z-20 font-display font-black text-xs px-2.5 py-0.5 rounded-lg bg-[#FFC93C] text-[#18181B] border-2 border-[#18181B] rotate-6 shadow-[2px_2px_0px_#18181B]"
          animate={{ scale: [0.88, 1.22, 0.9] }}
          transition={{ duration: 0.58, repeat: Infinity }}
        >
          BRAVO!! 👏
        </motion.span>
      </>
    );
  }

  if (expression === 'mic_drop_cool') {
    return (
      <>
        {/* Diagonal glossy sunglasses shimmer sweep */}
        <motion.div
          aria-hidden="true"
          animate={{ x: ['-140%', '220%'] }}
          transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 1.2, ease: 'easeInOut' }}
          className="pointer-events-none absolute inset-y-0 w-16 bg-white/45 -skew-x-25 z-20"
        />
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute top-4 right-4 z-20 font-mono font-black text-[11px] px-2.5 py-0.5 rounded-lg bg-[#18181B] text-[#FFC93C] border-2 border-[#18181B] rotate-6"
          animate={{ y: [0, -6, 0], scale: [0.94, 1.1, 0.94] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          DEAL WITH IT
        </motion.span>
      </>
    );
  }

  if (expression === 'evil_plotting') {
    return (
      <>
        <motion.div
          aria-hidden="true"
          animate={{ opacity: [0.15, 0.45, 0.15] }}
          transition={{ duration: 1.4, repeat: Infinity }}
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background: 'radial-gradient(circle, rgba(139,92,246,0.38) 0%, transparent 72%)',
          }}
        />
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute top-4 left-4 z-20 font-mono font-extrabold text-xs px-2.5 py-0.5 rounded-lg bg-[#581C87] text-[#FEF08A] border-2 border-[#18181B] -rotate-6 shadow-[2px_2px_0px_#18181B]"
          animate={{ scale: [0.9, 1.14, 0.9], rotate: [-8, -2, -8] }}
          transition={{ duration: 1.3, repeat: Infinity }}
        >
          hehehe...
        </motion.span>
      </>
    );
  }

  if (expression === 'checking_watch') {
    return (
      <>
        <motion.div
          aria-hidden="true"
          animate={{ opacity: [0.08, 0.34, 0.08] }}
          transition={{ duration: 0.75, repeat: Infinity }}
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background: 'radial-gradient(circle, rgba(255,90,54,0.32) 0%, transparent 70%)',
          }}
        />
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute top-4 right-4 z-20 font-mono font-black text-[11px] px-2.5 py-0.5 rounded-lg bg-[#FEE2E2] text-[#B91C1C] border-2 border-[#18181B] rotate-6 shadow-[2px_2px_0px_#18181B]"
          animate={{ x: [-4, 4, -4], scale: [0.95, 1.08, 0.95] }}
          transition={{ duration: 0.36, repeat: Infinity }}
        >
          TICK TOCK!
        </motion.span>
      </>
    );
  }

  if (expression === 'celebrating_hype') {
    const pieces = [
      { left: '12%', color: '#FF5A36', delay: 0 },
      { left: '28%', color: '#FFC93C', delay: 0.3 },
      { left: '72%', color: '#2EC4B6', delay: 0.15 },
      { left: '86%', color: '#3B82F6', delay: 0.45 },
    ];
    return (
      <>
        {pieces.map((p, i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            animate={{ y: [-12, 190], rotate: [0, 260], opacity: [0, 1, 1, 0] }}
            transition={{ duration: 1.6, delay: p.delay, repeat: Infinity, ease: 'linear' }}
            className="pointer-events-none absolute top-0 z-20 w-3 h-3 rounded-xs border border-[#18181B]"
            style={{ left: p.left, backgroundColor: p.color }}
          />
        ))}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute top-4 right-4 z-20 font-display font-black text-xs px-2.5 py-0.5 rounded-lg bg-[#2EC4B6] text-[#18181B] border-2 border-[#18181B] rotate-8 shadow-[2px_2px_0px_#18181B]"
          animate={{ y: [0, -8, 0], rotate: [4, 14, 4], scale: [0.95, 1.12, 0.95] }}
          transition={{ duration: 0.9, repeat: Infinity }}
        >
          WOOHOO!
        </motion.span>
      </>
    );
  }

  return (
    <motion.span
      aria-hidden="true"
      className="pointer-events-none absolute top-4 left-4 z-20 font-mono font-extrabold text-xs px-2.5 py-0.5 rounded-lg bg-[#EFF6FF] text-[#18181B] border-2 border-[#18181B] -rotate-6 shadow-[2px_2px_0px_#18181B]"
      animate={{ y: [0, -7, 0], scale: [0.95, 1.08, 0.95] }}
      transition={{ duration: 1.8, repeat: Infinity }}
    >
      hmm...
    </motion.span>
  );
}

export function CharacterStage({
  character,
  expression,
  size = 'lg',
  showBadge = true,
}: CharacterStageProps) {
  const [fallbackSrc, setFallbackSrc] = useState<string | null>(null);
  const imgSrc = fallbackSrc ?? character.expressions[expression];
  const stageSizeClass =
    size === 'lg'
      ? 'w-56 h-56 sm:w-64 sm:h-64 md:w-72 md:h-72'
      : 'w-44 h-44 sm:w-52 sm:h-52';

  const stageBg =
    expression === 'evil_plotting'
      ? '#F3E8FF'
      : expression === 'mic_drop_cool'
        ? '#FEF9C3'
        : character.surfaceTint;

  // Stage container subtle impact shake on high-energy reactions
  const stageShake =
    expression === 'shocked' || expression === 'funny_angry'
      ? { x: [0, -4, 4, -3, 3, 0] }
      : { x: 0 };

  return (
    <div className="relative flex flex-col items-center select-none">
      <motion.div
        key={`${character.id}-${expression}-stage`}
        initial={{ scale: 0.65, y: 34, opacity: 0, rotate: -5 }}
        animate={{ scale: 1, y: 0, opacity: 1, rotate: 0, ...stageShake }}
        transition={{ type: 'spring', stiffness: 380, damping: 20 }}
        className={`relative ${stageSizeClass} rounded-3xl border-[2.5px] border-[#18181B] shadow-[6px_6px_0px_#18181B] overflow-hidden flex items-end justify-center`}
        style={{ backgroundColor: stageBg }}
      >
        {/* Rotating subtle studio aura behind character */}
        <motion.div
          aria-hidden="true"
          animate={{ scale: [0.92, 1.08, 0.92], opacity: [0.22, 0.36, 0.22] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-4 rounded-full pointer-events-none"
          style={{
            background: `radial-gradient(circle, ${character.accentColor} 0%, transparent 72%)`,
          }}
        />

        {/* Animated comic FX overlays */}
        <StageMotionFX expression={expression} />

        {/* Expressively animated character sprite */}
        <motion.div
          key={`${character.id}-${expression}-pose`}
          initial={{ y: 54, scale: 0.7, opacity: 0 }}
          animate={{ y: 0, scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 430, damping: 18, delay: 0.04 }}
          className="relative z-10 w-[92%] h-[92%] flex items-end justify-center"
        >
          <motion.img
            src={imgSrc}
            alt={character.satireName}
            animate={getExpressionLoop(expression)}
            onError={() => {
              if (!fallbackSrc) {
                setFallbackSrc(character.expressions.sarcastic_smirk);
              }
            }}
            draggable={false}
            className="w-full h-full object-contain object-bottom drop-shadow-[0_6px_0_rgba(24,24,27,0.14)] origin-bottom"
          />
        </motion.div>
      </motion.div>

      {/* Clean Satirical Nameplate ONLY */}
      {showBadge && (
        <motion.div
          initial={{ opacity: 0, y: 8, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.14, type: 'spring', stiffness: 380, damping: 24 }}
          className="-mt-4 z-20 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border-2 border-[#18181B] shadow-[3px_3px_0px_#18181B]"
        >
          <span
            className="w-2.5 h-2.5 rounded-full border border-[#18181B]"
            style={{ backgroundColor: character.accentColor }}
          />
          <span className="font-display font-bold text-sm text-[#18181B]">
            {character.satireName}
          </span>
        </motion.div>
      )}
    </div>
  );
}
