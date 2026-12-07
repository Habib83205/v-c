import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface SpeechBubbleProps {
  dialogue: string;
  speakerName: string;
  accentColor: string;
  tailPosition?: 'top' | 'left';
}

export function SpeechBubble({
  dialogue,
  speakerName,
  accentColor,
  tailPosition = 'top',
}: SpeechBubbleProps) {
  const words = dialogue.split(' ');
  const [visibleWordCount, setVisibleWordCount] = useState(1);

  useEffect(() => {
    setVisibleWordCount(1);
    if (words.length <= 1) return;

    const timer = window.setInterval(() => {
      setVisibleWordCount((prev) => {
        if (prev >= words.length) {
          window.clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, 52);

    return () => window.clearInterval(timer);
  }, [dialogue, words.length]);

  const isRevealing = visibleWordCount < words.length;
  const shownText = words.slice(0, visibleWordCount).join(' ');

  return (
    <motion.div
      key={dialogue}
      initial={{ opacity: 0, scale: 0.9, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 24, delay: 0.12 }}
      onClick={() => setVisibleWordCount(words.length)}
      className="relative speech-bubble rounded-2xl px-5 py-4 sm:px-6 sm:py-5 cursor-pointer select-text"
      title={isRevealing ? 'Click to reveal full line' : undefined}
    >
      {/* Speech Bubble Pointer Tail */}
      {tailPosition === 'top' ? (
        <div
          aria-hidden="true"
          className="absolute -top-[13px] left-1/2 -translate-x-1/2 w-6 h-4 overflow-hidden"
        >
          <div className="w-4 h-4 bg-white border-l-[2.5px] border-t-[2.5px] border-[#18181B] rotate-45 translate-y-2 mx-auto" />
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="hidden md:block absolute top-8 -left-[13px] w-4 h-6 overflow-hidden"
        >
          <div className="w-4 h-4 bg-white border-l-[2.5px] border-b-[2.5px] border-[#18181B] rotate-45 translate-x-2 mt-1" />
        </div>
      )}

      <div className="flex items-center gap-2 mb-1.5">
        <span
          className="inline-block w-2 h-2 rounded-full border border-[#18181B]"
          style={{ backgroundColor: accentColor }}
        />
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
          {speakerName} says
        </span>
      </div>

      <p className="text-lg sm:text-xl md:text-[22px] font-semibold leading-relaxed text-[#18181B]">
        “{shownText}
        {isRevealing ? (
          <span className="inline-block w-2 h-5 ml-1 bg-[#FF5A36] align-middle animate-pulse" />
        ) : (
          '”'
        )}
      </p>
    </motion.div>
  );
}
