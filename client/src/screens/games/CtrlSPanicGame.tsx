import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, ArrowLeft, Flame, Heart, Keyboard, Save } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';

interface CtrlSPanicGameProps {
  bestScore: number;
  onComplete: (score: number, xpEarned: number, pointsDelta: number) => XpAwardSummary;
  onBackToHub: () => void;
  onOpenProfile: () => void;
}

interface ShortcutTask {
  key: 'S' | 'Z' | 'T' | 'G' | 'D' | 'C';
  comboLabel: string;
  actionBn: string;
  panicPrompt: string;
  color: string;
}

const SHORTCUTS: ShortcutTask[] = [
  {
    key: 'S',
    comboLabel: 'Ctrl + S',
    actionBn: 'ফাইল সেভ করো!',
    panicPrompt: 'লোডশেডিং আসছে!! ৪ ঘণ্টার PSD এখনই সেভ করো!',
    color: '#22C55E',
  },
  {
    key: 'Z',
    comboLabel: 'Ctrl + Z',
    actionBn: 'আন্ডু মারো!',
    panicPrompt: 'ভুল করে ব্যাকগ্রাউন্ড লেয়ার ডিলিট করে ফেলেছিস—আন্ডু মারো!',
    color: '#3B82F6',
  },
  {
    key: 'T',
    comboLabel: 'Ctrl + T',
    actionBn: 'ফ্রি ট্রান্সফর্ম!',
    panicPrompt: 'মেজো সাহেব চিৎকার করছে—“লোগো বড় করো!” ট্রান্সফর্ম ওপেন করো!',
    color: '#F59E0B',
  },
  {
    key: 'G',
    comboLabel: 'Ctrl + G',
    actionBn: 'লেয়ার গ্রুপ!',
    panicPrompt: 'Layer 999 copy 42 ছড়িয়ে আছে—তাড়াতাড়ি গ্রুপ করো!',
    color: '#8B5CF6',
  },
  {
    key: 'D',
    comboLabel: 'Ctrl + D',
    actionBn: 'ডিসিলেক্ট করো!',
    panicPrompt: 'ম্যাজিক ওয়ান্ড আটকে গেছে—দ্রুত ডিসিলেক্ট করো!',
    color: '#EC4899',
  },
  {
    key: 'C',
    comboLabel: 'Ctrl + C',
    actionBn: 'কপি মারো!',
    panicPrompt: 'Freepik ভেক্টর রেডি—কপি করে আর্টবোর্ডে আনো!',
    color: '#0D9488',
  },
];

const TOTAL_WAVES = 16;

function pickRandomTask(prevKey?: string): ShortcutTask {
  const pool = SHORTCUTS.filter((s) => s.key !== prevKey);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function CtrlSPanicGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: CtrlSPanicGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [wave, setWave] = useState(0);
  const [task, setTask] = useState<ShortcutTask>(SHORTCUTS[0]);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [ramDangerPct, setRamDangerPct] = useState(0); // 0 -> 100% crash!
  const [statusNote, setStatusNote] = useState<{ text: string; ok: boolean } | null>(null);
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const streakRef = useRef(0);
  const waveRef = useRef(0);
  const taskRef = useRef<ShortcutTask>(SHORTCUTS[0]);
  const phaseRef = useRef<'ready' | 'playing' | 'ended'>('ready');

  const finishGame = useCallback(() => {
    if (phaseRef.current === 'ended') return;
    phaseRef.current = 'ended';
    setPhase('ended');
    soundEngine.stopAllSfx();

    const final = Math.max(0, scoreRef.current);
    const xp = 100 + Math.round(final * 0.42);
    const pts = final >= 280 ? Math.min(250, Math.round(final * 0.38)) : final >= 140 ? 65 : -25;

    if (livesRef.current > 0 && final >= 280) {
      soundEngine.playAchievement();
    } else {
      soundEngine.playClip('oh_no_sting', 0.92, 0, true);
    }

    setIsNewBest(final > bestScore);
    const awarded = onComplete(final, xp, pts);
    setReward(awarded);
  }, [bestScore, onComplete]);

  const startGame = () => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    const first = pickRandomTask();
    scoreRef.current = 0;
    livesRef.current = 3;
    streakRef.current = 0;
    waveRef.current = 0;
    taskRef.current = first;
    phaseRef.current = 'playing';

    setScore(0);
    setLives(3);
    setStreak(0);
    setWave(0);
    setTask(first);
    setRamDangerPct(0);
    setStatusNote(null);
    setReward(null);
    setPhase('playing');
  };

  useEffect(() => {
    return () => {
      phaseRef.current = 'ended';
      soundEngine.stopAllSfx();
    };
  }, []);

  const advanceWave = useCallback(
    (wasCorrect: boolean, msg: string) => {
      if (phaseRef.current !== 'playing') return;
      soundEngine.stopAllSfx();

      if (wasCorrect) {
        streakRef.current += 1;
        const speedBonus = Math.round((100 - ramDangerPct) * 0.25);
        const gain = 20 + speedBonus + Math.min(25, streakRef.current * 4);
        scoreRef.current += gain;
        setScore(scoreRef.current);
        setStreak(streakRef.current);
        setStatusNote({ text: `✅ ${msg} (+${gain})`, ok: true });
        soundEngine.playClip('ding', 0.9, 0);
      } else {
        streakRef.current = 0;
        livesRef.current = Math.max(0, livesRef.current - 1);
        setStreak(0);
        setLives(livesRef.current);
        setStatusNote({ text: `💥 ${msg}`, ok: false });
        soundEngine.playClip('oh_no_sting', 0.92, 0);
      }

      if (livesRef.current <= 0 || waveRef.current + 1 >= TOTAL_WAVES) {
        window.setTimeout(() => finishGame(), 450);
        return;
      }

      waveRef.current += 1;
      const next = pickRandomTask(taskRef.current.key);
      taskRef.current = next;
      setWave(waveRef.current);
      setTask(next);
      setRamDangerPct(0);
    },
    [finishGame, ramDangerPct]
  );

  const handleShortcutPress = useCallback(
    (pressedKey: ShortcutTask['key']) => {
      if (phaseRef.current !== 'playing') return;
      if (pressedKey === taskRef.current.key) {
        advanceWave(true, `${taskRef.current.comboLabel} SAVED!`);
      } else {
        advanceWave(false, `ভুল শর্টকাট! দরকার ছিল ${taskRef.current.comboLabel}!`);
      }
    },
    [advanceWave]
  );

  // Escalating Photoshop RAM Crash Timer per wave
  useEffect(() => {
    if (phase !== 'playing') return;
    const durationMs = Math.max(1750, 3400 - wave * 105);
    const start = performance.now();

    const interval = window.setInterval(() => {
      if (phaseRef.current !== 'playing') return;
      const pct = Math.min(100, ((performance.now() - start) / durationMs) * 100);
      setRamDangerPct(pct);
      if (pct >= 100) {
        window.clearInterval(interval);
        advanceWave(false, 'PHOTOSHOP CRASHED!! ফাইল উধাও!');
      }
    }, 40);

    return () => window.clearInterval(interval);
  }, [phase, wave, advanceWave]);

  // Real keyboard shortcuts (press S, Z, T, G, D, C — with or without Ctrl!)
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toUpperCase();
      if (['S', 'Z', 'T', 'G', 'D', 'C'].includes(k)) {
        e.preventDefault();
        handleShortcutPress(k as ShortcutTask['key']);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, handleShortcutPress]);

  if (phase === 'ended') {
    const final = Math.max(0, score);
    const survived = lives > 0;
    return (
      <main className="w-full max-w-4xl mx-auto px-4 py-4 flex-1 flex flex-col justify-center">
        <MiniGameResultCard
          gameTitle="CTRL+S CRASH SURVIVOR"
          headline={
            survived
              ? '৩.৮ জিবি PSD ফাইল বাঁচিয়ে দিয়েছিস!!'
              : 'Photoshop Has Stopped Working!!'
          }
          roastQuote={
            survived
              ? `দুর্দান্ত রিফ্লেক্স! বড় সাহেব বলছে তোর এত ভালো হাত দেখে আমাদের আর নতুন র‍্যাম কিনতে হবে না!`
              : '৪ ঘণ্টার কাজ উধাও! এখন “Recovering...” স্ক্রিনের দিকে তাকিয়ে চোখের পানি ফেল!'
          }
          boss={CHARACTERS[2]}
          bossExpression={survived ? 'celebrating_hype' : 'shocked'}
          scoreLabel="SAVE SCORE"
          scoreValue={`${final}`}
          bestValue={`${Math.max(bestScore, final)}`}
          isNewBest={isNewBest}
          reward={reward}
          onPlayAgain={startGame}
          onBackToHub={onBackToHub}
          onOpenProfile={onOpenProfile}
        />
      </main>
    );
  }

  return (
    <main className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-3 flex-1 flex flex-col justify-center gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            soundEngine.stopAllSfx();
            soundEngine.playClick();
            onBackToHub();
          }}
          className="brutal-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#18181B] font-display font-bold text-xs sm:text-sm cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Game Hub</span>
        </button>

        <div className="flex items-center gap-2 font-mono text-xs font-black">
          <span className="px-2.5 py-1.5 rounded-xl bg-[#18181B] text-[#FFC93C]">
            WAVE {wave + 1}/{TOTAL_WAVES}
          </span>
          <span className="px-2.5 py-1.5 rounded-xl bg-[#B8EA14] border-2 border-[#18181B] text-[#18181B]">
            {score} PTS
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border-2 border-[#18181B]">
            {Array.from({ length: 3 }).map((_, i) => (
              <Heart
                key={i}
                className={`w-4 h-4 ${i < lives ? 'fill-[#E11D48] text-[#E11D48]' : 'text-[#D4D4D8]'}`}
              />
            ))}
          </span>
        </div>
      </div>

      <section className="brutal-card rounded-3xl p-5 sm:p-7">
        {phase === 'ready' ? (
          <div className="py-4 text-center space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-[#2563EB] text-white border-2 border-[#18181B] font-mono text-xs font-black">
              ⌨️ PHOTOSHOP PANIC HOTKEY SURVIVAL
            </span>
            <h1 className="font-display font-black text-2xl sm:text-4xl text-[#18181B]">
              Ctrl+S Crash Survivor
            </h1>
            <p className="text-sm sm:text-base text-[#52525B] max-w-xl mx-auto leading-relaxed">
              ফটোশপের RAM ৯৯%-এ পৌঁছে গেছে! স্ক্রিনে যেই ইমার্জেন্সি শর্টকাট আসবে (যেমন <strong>Ctrl+S</strong> বা <strong>Ctrl+Z</strong>),
              ক্র্যাশ মিটার ১০০% হওয়ার আগেই কিবোর্ডের ওই অক্ষর চাপো অথবা নিচের বাটনে ক্লিক করো!
            </p>
            <div className="flex justify-center">
              <img
                src={CHARACTERS[2].expressions.shocked}
                alt="মেজো সাহেব"
                className="w-32 h-32 object-contain"
              />
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-display font-black text-lg cursor-pointer"
            >
              <Save className="w-5 h-5" />
              <span>ফাইল বাঁচাও! (Start 16 Waves)</span>
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Photoshop Not Responding Window Header */}
            <div className="rounded-2xl bg-[#111827] text-white border-2 border-[#18181B] p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-mono font-bold">
                <span className="inline-flex items-center gap-2 text-[#FCA5A5]">
                  <AlertTriangle className="w-4 h-4 text-[#EF4444] animate-pulse" />
                  <span>Adobe Photoshop (Not Responding · 3.8 GB Unsaved)</span>
                </span>
                {streak >= 2 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FF5A36] text-white text-[10px]">
                    <Flame className="w-3 h-3" /> {streak}x
                  </span>
                )}
              </div>

              {/* RAM Crash Danger Bar */}
              <div className="space-y-1">
                <div className="flex justify-between font-mono text-[10px] font-bold text-white/70">
                  <span>CRASH RISK</span>
                  <span className={ramDangerPct > 70 ? 'text-[#EF4444]' : 'text-[#FFC93C]'}>
                    {Math.round(ramDangerPct)}% RAM FULL
                  </span>
                </div>
                <div className="w-full h-3.5 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-75 ${
                      ramDangerPct > 75
                        ? 'bg-[#EF4444]'
                        : ramDangerPct > 45
                          ? 'bg-[#FFC93C]'
                          : 'bg-[#22C55E]'
                    }`}
                    style={{ width: `${ramDangerPct}%` }}
                  />
                </div>
              </div>

              {/* Active Panic Prompt */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${wave}-${task.key}`}
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.14 }}
                  className="rounded-xl bg-white/8 border border-white/15 p-4 text-center space-y-2"
                >
                  <p className="font-display font-bold text-sm sm:text-base text-[#FEF08A]">
                    {task.panicPrompt}
                  </p>
                  <div
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl border-2 border-[#18181B] font-mono font-black text-2xl sm:text-3xl text-[#18181B]"
                    style={{ backgroundColor: task.color }}
                  >
                    <Keyboard className="w-6 h-6" />
                    <span>{task.comboLabel}</span>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {statusNote && (
              <div className="text-center">
                <span
                  className={`inline-block px-3.5 py-1 rounded-full border-2 border-[#18181B] font-mono text-xs font-black ${
                    statusNote.ok ? 'bg-[#ECFCCB] text-[#18181B]' : 'bg-[#FFE4E6] text-[#E11D48]'
                  }`}
                >
                  {statusNote.text}
                </span>
              </div>
            )}

            {/* 6 Tactile Clickable / Keyboard-Mapped Shortcut Keycaps */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {SHORTCUTS.map((sc) => (
                <button
                  key={sc.key}
                  type="button"
                  onClick={() => handleShortcutPress(sc.key)}
                  className="brutal-btn rounded-2xl bg-[#FFFBF2] hover:bg-[#FFC93C] p-3.5 flex flex-col items-center gap-1 cursor-pointer active:scale-95 transition-transform"
                >
                  <span
                    className="px-2.5 py-0.5 rounded-lg border-2 border-[#18181B] font-mono font-black text-sm text-[#18181B]"
                    style={{ backgroundColor: sc.color }}
                  >
                    {sc.comboLabel}
                  </span>
                  <span className="font-display font-extrabold text-xs text-[#18181B]">
                    {sc.actionBn}
                  </span>
                  <span className="font-mono text-[10px] font-bold text-[#71717A]">
                    Press [{sc.key}]
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
