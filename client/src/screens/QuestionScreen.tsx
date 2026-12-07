import { useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  CATEGORY_LABELS,
  OPTION_IDS,
  type OptionId,
  type QuizQuestion,
} from '../../../shared/types';

interface QuestionScreenProps {
  question: QuizQuestion;
  questionNumber: number;
  totalQuestions: number;
  onSelectOption: (optionId: OptionId) => void;
}

const OPTION_BADGE_COLORS: Record<OptionId, string> = {
  A: 'bg-[#FF5A36] text-white',
  B: 'bg-[#FFC93C] text-[#18181B]',
  C: 'bg-[#2EC4B6] text-[#18181B]',
  D: 'bg-[#3B82F6] text-white',
};

export function QuestionScreen({
  question,
  questionNumber,
  totalQuestions,
  onSelectOption,
}: QuestionScreenProps) {
  // Keyboard shortcuts: A/B/C/D or 1/2/3/4 for crisp desktop gameplay
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toUpperCase();
      if (key === 'A' || key === '1') onSelectOption('A');
      else if (key === 'B' || key === '2') onSelectOption('B');
      else if (key === 'C' || key === '3') onSelectOption('C');
      else if (key === 'D' || key === '4') onSelectOption('D');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onSelectOption]);

  return (
    <main className="w-full max-w-4xl mx-auto px-4 sm:px-6 flex-1 flex flex-col justify-center py-4 sm:py-6">
      {/* Mobile Progress Indicator */}
      <div className="sm:hidden flex items-center gap-2.5 mb-3">
        <div className="flex-1 h-3 bg-white border-2 border-[#18181B] rounded-full overflow-hidden p-0.5">
          <div
            className="h-full rounded-full bg-[#FF5A36] transition-all duration-300"
            style={{ width: `${Math.round((questionNumber / totalQuestions) * 100)}%` }}
          />
        </div>
        <span className="font-mono font-bold text-xs">
          {String(questionNumber).padStart(2, '0')}/{String(totalQuestions).padStart(2, '0')}
        </span>
      </div>

      {/* Question Card — intentionally clean, NO large management character shown before answer */}
      <motion.section
        key={question.id}
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="brutal-card rounded-3xl p-6 sm:p-8 md:p-10"
      >
        {/* Meta row */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF3CC] border-2 border-[#18181B] font-mono text-xs font-bold uppercase tracking-wide text-[#18181B]">
            {CATEGORY_LABELS[question.category] ?? 'Office Logic'}
          </span>
          <span className="font-mono text-xs font-bold text-[#71717A]">
            QUESTION {String(questionNumber).padStart(2, '0')} OF{' '}
            {String(totalQuestions).padStart(2, '0')}
          </span>
        </div>

        {/* Main Banglish Question */}
        <h2 className="text-2xl sm:text-[28px] md:text-[32px] font-bold text-[#18181B] leading-snug tracking-tight">
          {question.question}
        </h2>

        {/* 4 Answer Option Cards (2x2 on desktop, stacked on mobile) */}
        <div className="mt-7 sm:mt-8 grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
          {question.options.map((option, idx) => {
            const optionId = OPTION_IDS.includes(option.id) ? option.id : OPTION_IDS[idx];
            return (
              <motion.button
                key={option.id}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06 + idx * 0.05, duration: 0.25 }}
                onClick={() => onSelectOption(option.id)}
                className="brutal-btn group w-full text-left rounded-2xl bg-[#FFFBF2] hover:bg-[#FFF5D6] px-4 py-4 sm:px-5 sm:py-5 flex items-start gap-3.5 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF5A36]/40"
              >
                <span
                  className={`shrink-0 w-9 h-9 rounded-xl border-2 border-[#18181B] shadow-[2px_2px_0px_#18181B] flex items-center justify-center font-display font-extrabold text-sm transition-transform group-hover:scale-105 ${OPTION_BADGE_COLORS[optionId]}`}
                >
                  {option.id}
                </span>
                <span className="flex-1 text-base sm:text-lg font-semibold text-[#18181B] leading-snug pt-0.5">
                  {option.text}
                </span>
              </motion.button>
            );
          })}
        </div>

        <p className="mt-5 hidden md:block text-center font-mono text-[11px] font-medium text-[#71717A]">
          Tip: Click an option or press <kbd className="px-1.5 py-0.5 rounded bg-[#F4F4F5] border border-[#D4D4D8] text-[#18181B]">A</kbd>–<kbd className="px-1.5 py-0.5 rounded bg-[#F4F4F5] border border-[#D4D4D8] text-[#18181B]">D</kbd>
        </p>
      </motion.section>
    </main>
  );
}
