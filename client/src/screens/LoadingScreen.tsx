import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CHARACTERS, LOADING_QUIPS } from '../data/characters';

interface LoadingScreenProps {
  subtitle?: string;
}

export function LoadingScreen({ subtitle }: LoadingScreenProps) {
  const [quipIndex, setQuipIndex] = useState(0);
  const [mascotIndex, setMascotIndex] = useState(0);

  useEffect(() => {
    const quipTimer = window.setInterval(() => {
      setQuipIndex((prev) => (prev + 1) % LOADING_QUIPS.length);
    }, 2200);

    const mascotTimer = window.setInterval(() => {
      setMascotIndex((prev) => (prev + 1) % CHARACTERS.length);
    }, 900);

    return () => {
      window.clearInterval(quipTimer);
      window.clearInterval(mascotTimer);
    };
  }, []);

  const currentMascot = CHARACTERS[mascotIndex];

  return (
    <main className="w-full max-w-2xl mx-auto px-4 sm:px-6 flex-1 flex items-center justify-center py-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full brutal-card rounded-3xl px-6 py-10 sm:px-10 flex flex-col items-center text-center"
      >
        {/* Bouncing thinking mascot */}
        <div
          className="w-32 h-32 rounded-3xl border-2 border-[#18181B] shadow-[4px_4px_0px_#18181B] flex items-end justify-center overflow-hidden mb-5"
          style={{ backgroundColor: currentMascot.surfaceTint }}
        >
          <motion.img
            key={currentMascot.id}
            src={currentMascot.expressions.thinking}
            alt={currentMascot.satireName}
            initial={{ y: 18, opacity: 0, scale: 0.9 }}
            animate={{ y: [0, -6, 0], opacity: 1, scale: 1 }}
            transition={{ duration: 0.55 }}
            className="w-[90%] h-[90%] object-contain object-bottom"
          />
        </div>

        <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#FFC93C] border-2 border-[#18181B] mb-3">
          <span className="w-2 h-2 rounded-full bg-[#18181B] animate-ping" />
          <span>Running V&amp;C.exe</span>
        </div>

        <div className="min-h-[3.2rem] flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={subtitle ?? LOADING_QUIPS[quipIndex]}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="text-lg sm:text-xl font-bold text-[#18181B]"
            >
              {subtitle ?? LOADING_QUIPS[quipIndex]}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Clean animated loading bar */}
        <div className="w-full max-w-xs h-3.5 mt-5 rounded-full bg-[#F4F4F5] border-2 border-[#18181B] overflow-hidden p-0.5">
          <motion.div
            className="h-full w-2/5 rounded-full bg-[#FF5A36]"
            animate={{ x: ['-100%', '280%'] }}
            transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
      </motion.div>
    </main>
  );
}
