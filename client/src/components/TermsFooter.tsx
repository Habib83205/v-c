import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Flame } from 'lucide-react';
import { TERMS_ROAST_CLAUSES, TERMS_SHORT_TEXT } from '../data/characters';
import { soundEngine } from '../utils/sound';

export function TermsFooter() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <footer className="max-w-3xl mx-auto text-center px-2 pt-1">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setOpen(true);
          }}
          className="text-xs font-medium text-[#71717A] hover:text-[#18181B] underline-offset-4 hover:underline transition-colors cursor-pointer"
        >
          {TERMS_SHORT_TEXT}
        </button>
      </footer>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-50 bg-[#18181B]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 380, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg brutal-card rounded-3xl p-5 sm:p-6 text-left max-h-[88vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFC93C] border-2 border-[#18181B]">
                  <Flame className="w-3.5 h-3.5 text-[#FF5A36]" strokeWidth={2.75} />
                  <span className="font-mono font-extrabold text-xs uppercase tracking-wider text-[#18181B]">
                    Agency Terms &amp; Roast Conditions
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-8 h-8 rounded-xl border-2 border-[#18181B] bg-[#F4F4F5] hover:bg-[#FFC93C] flex items-center justify-center cursor-pointer"
                  aria-label="Close terms"
                >
                  <X className="w-4 h-4" strokeWidth={2.5} />
                </button>
              </div>

              <div className="space-y-3">
                {TERMS_ROAST_CLAUSES.map((clause) => (
                  <div
                    key={clause.code}
                    className="rounded-2xl bg-[#FFFBF2] border-2 border-[#18181B] p-3.5"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-[10px] font-black px-1.5 py-0.5 rounded bg-[#18181B] text-[#FFC93C]">
                        {clause.code}
                      </span>
                      <h3 className="font-display font-extrabold text-sm text-[#18181B]">
                        {clause.title}
                      </h3>
                    </div>
                    <p className="text-sm text-[#3F3F46] leading-relaxed">{clause.body}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-dashed border-[#D4D4D8] flex items-center justify-between gap-3">
                <span className="text-[11px] font-mono text-[#71717A]">
                  100% fictional agency satire · enjoy the roast!
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setOpen(false);
                  }}
                  className="brutal-btn px-4 py-1.5 rounded-xl bg-[#FF5A36] text-white font-display font-bold text-xs cursor-pointer"
                >
                  মেনে নিলাম ভাই
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
