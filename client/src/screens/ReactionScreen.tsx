import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Flame, Sparkles } from 'lucide-react';
import type {
  CharacterDefinition,
  ExpressionId,
  OptionId,
  QuizQuestion,
} from '../../../shared/types';
import type { XpAwardSummary } from '../utils/progression';
import { CharacterStage } from '../components/CharacterStage';
import { SpeechBubble } from '../components/SpeechBubble';
import { SatireStamp } from '../components/SatireStamp';

interface ReactionScreenProps {
  question: QuizQuestion;
  questionIndex: number;
  totalQuestions: number;
  selectedOptionId: OptionId;
  character: CharacterDefinition;
  isMiracleRight: boolean;
  dialogueOverride?: string;
  expressionOverride?: ExpressionId;
  xpAward: XpAwardSummary | null;
  onNext: () => void;
}

export function ReactionScreen({
  question,
  questionIndex,
  totalQuestions,
  selectedOptionId,
  character,
  isMiracleRight,
  dialogueOverride,
  expressionOverride,
  xpAward,
  onNext,
}: ReactionScreenProps) {
  const selectedOption =
    question.options.find((o) => o.id === selectedOptionId) ?? question.options[0];
  const isLastQuestion = questionIndex === totalQuestions - 1;
  const shownDialogue = dialogueOverride ?? selectedOption.reaction.dialogue;
  const shownExpression = expressionOverride ?? selectedOption.reaction.expression;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onNext();
      }
    };
    const timer = window.setTimeout(() => {
      window.addEventListener('keydown', handleKeyDown);
    }, 320);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onNext]);

  return (
    <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 flex-1 flex flex-col justify-center py-3 sm:py-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-center">
        {/* LEFT SPOTLIGHT: Agency Stamp + Animated Character + Roast Bubble */}
        <section className="lg:col-span-7 flex flex-col items-center gap-5">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <SatireStamp isMiracleRight={isMiracleRight} questionIndex={questionIndex} />
            {xpAward && (
              <>
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.8 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: 0.14, type: 'spring', stiffness: 420, damping: 22 }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#18181B] text-[#FFC93C] border-2 border-[#18181B] shadow-[3px_3px_0px_#2EC4B6] font-mono text-xs font-extrabold"
                >
                  <span>+{xpAward.xpEarned} XP</span>
                  {xpAward.leveledUp && (
                    <span className="px-1.5 py-0.5 rounded bg-[#2EC4B6] text-[#18181B] text-[10px]">
                      LV.{xpAward.newLevel} UP!
                    </span>
                  )}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.8 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: 0.2, type: 'spring', stiffness: 420, damping: 22 }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-[#18181B] font-mono text-xs font-extrabold ${
                    xpAward.outcomeType === 'win'
                      ? 'bg-[#2EC4B6] text-[#18181B] shadow-[3px_3px_0px_#18181B]'
                      : xpAward.outcomeType === 'close_match'
                        ? 'bg-[#B8EA14] text-[#18181B] shadow-[3px_3px_0px_#18181B]'
                        : 'bg-[#FFE4E6] text-[#E11D48] shadow-[3px_3px_0px_#18181B]'
                  }`}
                >
                  <span>
                    {xpAward.pointsDelta >= 0
                      ? `+${xpAward.pointsDelta} PTS`
                      : `${xpAward.pointsDelta} PTS`}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#18181B] text-white text-[10px]">
                    {xpAward.multiplierLabel}
                  </span>
                </motion.div>
              </>
            )}
          </div>

          <CharacterStage
            character={character}
            expression={shownExpression}
            size="lg"
          />

          <div className="w-full max-w-xl">
            <SpeechBubble
              dialogue={shownDialogue}
              speakerName={character.satireName}
              accentColor={character.accentColor}
              tailPosition="top"
            />
          </div>
        </section>

        {/* RIGHT PANEL: Locked Question Recap + Next CTA */}
        <motion.aside
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: 0.08 }}
          className="lg:col-span-5 brutal-card rounded-3xl p-5 sm:p-6 flex flex-col gap-4"
        >
          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#71717A]">
              Question {String(questionIndex + 1).padStart(2, '0')} Recap
            </span>
            <p className="mt-1 text-base sm:text-lg font-bold text-[#18181B] leading-snug">
              {question.question}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            {question.options.map((opt) => {
              const isSelected = opt.id === selectedOptionId;

              let cardStyle = 'bg-[#FAFAFA] border-[#E4E4E7] text-[#71717A] opacity-70';
              if (isSelected && isMiracleRight) {
                cardStyle =
                  'bg-[#D6F7F3] border-[#18181B] text-[#18181B] shadow-[3px_3px_0px_#18181B] opacity-100';
              } else if (isSelected) {
                cardStyle =
                  'bg-[#FFF1EC] border-[#18181B] text-[#18181B] shadow-[3px_3px_0px_#18181B] opacity-100';
              }

              return (
                <div
                  key={opt.id}
                  className={`rounded-xl border-2 px-3 py-2.5 flex items-center gap-2.5 transition-all ${cardStyle}`}
                >
                  <span
                    className={`shrink-0 w-7 h-7 rounded-lg border-[1.5px] border-[#18181B] flex items-center justify-center font-display font-bold text-xs ${
                      isSelected
                        ? isMiracleRight
                          ? 'bg-[#2EC4B6] text-[#18181B]'
                          : 'bg-[#FF5A36] text-white'
                        : 'bg-white text-[#52525B]'
                    }`}
                  >
                    {opt.id}
                  </span>

                  <span className="flex-1 text-sm font-semibold leading-snug">{opt.text}</span>

                  {isSelected && (
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                        isMiracleRight
                          ? 'bg-[#065F46] text-[#A7F3D0]'
                          : xpAward?.outcomeType === 'close_match'
                            ? 'bg-[#B8EA14] text-[#18181B] border border-[#18181B]'
                            : 'bg-[#18181B] text-[#FFC93C]'
                      }`}
                    >
                      {isMiracleRight ? (
                        <>
                          <Sparkles className="w-3 h-3" />
                          3x Win!
                        </>
                      ) : xpAward?.outcomeType === 'close_match' ? (
                        <>
                          <Sparkles className="w-3 h-3" />
                          {xpAward.closenessPercent}% Close · 1.2x
                        </>
                      ) : (
                        <>
                          <Flame className="w-3 h-3 text-[#FF5A36]" />
                          Roasted
                        </>
                      )}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <motion.button
            type="button"
            onClick={onNext}
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.985 }}
            className="brutal-btn mt-1 w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-[#FF5A36] hover:bg-[#FF461F] text-white font-display font-extrabold text-base sm:text-lg cursor-pointer"
          >
            <span>{isLastQuestion ? 'See My Agency Fate' : 'Next Question'}</span>
            <ArrowRight className="w-5 h-5" strokeWidth={2.75} />
          </motion.button>

          <p className="hidden lg:block text-center font-mono text-[11px] text-[#71717A]">
            Press <kbd className="px-1.5 py-0.5 rounded bg-[#F4F4F5] border border-[#D4D4D8] text-[#18181B]">Enter</kbd> to continue
          </p>
        </motion.aside>
      </div>
    </main>
  );
}
