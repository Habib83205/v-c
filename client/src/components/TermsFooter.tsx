import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Flame, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { TERMS_ROAST_CLAUSES, TERMS_SHORT_TEXT } from '../data/characters';
import { soundEngine } from '../utils/sound';

type RejectPhase = 'idle' | 'glitching' | 'roasting' | 'accepted';

const REJECT_ROAST_LINES = [
  'মেনে নিতে পারলি না?! তোর হাতে কি "না" বলার অপশন আছে ভাবছিস? এজেন্সি সিস্টেম তোর হয়ে অটোমেটিক "মেনে নিলাম ভাই" চাপিয়ে দিয়েছে—এখন ৫:১৫-র স্বপ্ন ভুলে কাজে বস!',
  'ERROR 403! "না" বাটনটা শুধু ডেকোরেশনের জন্য রাখা হইছে ভাই! ছোট সাহেবের অর্ডার বাইপাস করার চেষ্টা ব্যর্থ—সিস্টেম অটোমেটিক Accept করে নিয়েছে!',
  'হাহাহা! এই এজেন্সিতে "মেনে নিতে পারলাম না" বলে কোনো ফিচার নেই—অটো-রোস্ট প্রোটোকল তোর হয়ে "মেনে নিলাম ভাই" সাইন করে দিয়েছে!',
];

export function TermsFooter() {
  const [open, setOpen] = useState(false);
  const [rejectPhase, setRejectPhase] = useState<RejectPhase>('idle');
  const [roastIndex, setRoastIndex] = useState(0);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  const closeModal = () => {
    clearAllTimers();
    setRejectPhase('idle');
    setOpen(false);
  };

  const handleRejectClick = () => {
    if (rejectPhase !== 'idle') return;
    clearAllTimers();

    // 1. Trigger intense glitch effect + Vine Boom + shout SFX
    setRejectPhase('glitching');
    soundEngine.playClip('vine_boom', 1.0, 0, true);
    soundEngine.playClip('aye_shout', 0.9, 180);

    // 2. Pop up auto-roast modal with loud haha laugh
    const t1 = window.setTimeout(() => {
      setRejectPhase('roasting');
      soundEngine.playClip('haha', 1.15, 0, true);
    }, 680);

    // 3. Flip to officially auto-accepted with crisp ding
    const t2 = window.setTimeout(() => {
      setRejectPhase('accepted');
      soundEngine.playClip('ding', 0.96, 0);
    }, 3200);

    // 4. Auto-close modal after showing the accepted stamp
    const t3 = window.setTimeout(() => {
      setRoastIndex((prev) => (prev + 1) % REJECT_ROAST_LINES.length);
      closeModal();
    }, 4200);

    timersRef.current = [t1, t2, t3];
  };

  const isGlitching = rejectPhase === 'glitching';
  const showRoastPopup = rejectPhase === 'roasting' || rejectPhase === 'accepted';

  return (
    <>
      <footer className="max-w-3xl mx-auto text-center px-2 pt-1">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setRejectPhase('idle');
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
            onClick={() => {
              if (rejectPhase === 'idle') closeModal();
            }}
            className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-colors ${
              isGlitching
                ? 'bg-[#FF5A36]/25 backdrop-blur-[3px]'
                : 'bg-[#18181B]/55 backdrop-blur-[2px]'
            }`}
          >
            {/* Full-screen brief scanline flash during glitch */}
            {isGlitching && (
              <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 z-40 vnc-glitch-scanlines"
              />
            )}

            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 380, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              className={`relative w-full max-w-lg brutal-card rounded-3xl p-5 sm:p-6 text-left max-h-[88vh] overflow-y-auto ${
                isGlitching ? 'vnc-glitch-active' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFC93C] border-2 border-[#18181B]">
                  <Flame className="w-3.5 h-3.5 text-[#FF5A36]" strokeWidth={2.75} />
                  <span className="font-mono font-extrabold text-xs uppercase tracking-wider text-[#18181B]">
                    {isGlitching
                      ? 'ERR_403 :: REJECT_BLOCKED.EXE'
                      : 'Agency Terms & Roast Conditions'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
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

              {/* Clean Dual-Button Action Row (no footer disclaimer text!) */}
              <div className="mt-5 pt-3.5 border-t border-dashed border-[#D4D4D8] flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  disabled={rejectPhase !== 'idle'}
                  onClick={handleRejectClick}
                  className={`brutal-btn px-4 py-2 rounded-xl font-display font-bold text-xs sm:text-sm cursor-pointer ${
                    isGlitching
                      ? 'bg-[#18181B] text-[#FF5A36]'
                      : 'bg-white hover:bg-[#FFF1F2] text-[#18181B]'
                  }`}
                >
                  {isGlitching ? 'ERR://NO_ESCAPE!' : 'মেনে নিতে পারলাম না'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClip('ding', 0.9);
                    closeModal();
                  }}
                  className="brutal-btn px-5 py-2 rounded-xl bg-[#FF5A36] hover:bg-[#FF461F] text-white font-display font-bold text-xs sm:text-sm cursor-pointer"
                >
                  মেনে নিলাম ভাই
                </button>
              </div>

              {/* Auto-Roast & Auto-Accept Override Popup */}
              <AnimatePresence>
                {showRoastPopup && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.85, rotate: -2 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                    className="absolute inset-0 z-20 bg-[#18181B]/92 backdrop-blur-sm rounded-[22px] p-5 sm:p-6 flex flex-col items-center justify-center text-center"
                  >
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF5A36] border-2 border-white text-white font-mono text-[11px] font-extrabold uppercase tracking-wider shadow-[3px_3px_0px_#FFC93C]">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>SYSTEM OVERRIDE · AUTO-ROAST.EXE</span>
                    </div>

                    <motion.img
                      src="/assets/characters/assistant_manager/laughing.png?v2"
                      alt="ছোট সাহেব"
                      initial={{ y: 16, scale: 0.85 }}
                      animate={{ y: [0, -6, 0], scale: 1 }}
                      transition={{
                        scale: { type: 'spring', stiffness: 360, damping: 20 },
                        y: { duration: 0.7, repeat: Infinity, ease: 'easeInOut' },
                      }}
                      className="w-32 h-32 sm:w-36 sm:h-36 object-contain mt-3 drop-shadow-[0_6px_0_rgba(255,201,60,0.45)]"
                    />

                    <span className="mt-1 px-2.5 py-0.5 rounded-full bg-[#FFC93C] border-2 border-[#18181B] font-display font-extrabold text-xs text-[#18181B]">
                      ছোট সাহেব বলছে:
                    </span>

                    <p className="mt-3 max-w-md text-sm sm:text-base font-bold text-white leading-relaxed">
                      “{REJECT_ROAST_LINES[roastIndex]}”
                    </p>

                    {/* Auto-Accept Progress / Confirmed Stamp */}
                    <div className="mt-5 w-full max-w-xs">
                      {rejectPhase === 'roasting' ? (
                        <div className="space-y-1.5">
                          <div className="w-full h-3 rounded-full bg-white/15 border border-white/30 overflow-hidden p-0.5">
                            <motion.div
                              initial={{ width: '0%' }}
                              animate={{ width: '100%' }}
                              transition={{ duration: 2.45, ease: 'linear' }}
                              className="h-full rounded-full bg-gradient-to-r from-[#FFC93C] to-[#2EC4B6]"
                            />
                          </div>
                          <p className="font-mono text-[11px] font-bold text-[#FFC93C]">
                            অটোমেটিক "মেনে নিলাম ভাই" অ্যাক্সেপ্ট হচ্ছে...
                          </p>
                        </div>
                      ) : (
                        <motion.div
                          initial={{ scale: 0.75, rotate: -6 }}
                          animate={{ scale: 1, rotate: -1 }}
                          transition={{ type: 'spring', stiffness: 450, damping: 18 }}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2EC4B6] border-2 border-white text-[#18181B] font-display font-black text-sm shadow-[4px_4px_0px_#FFC93C]"
                        >
                          <CheckCircle2 className="w-4 h-4" strokeWidth={3} />
                          <span>অফিশিয়ালি ACCEPTED! ✅</span>
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
