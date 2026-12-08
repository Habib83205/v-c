import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Coffee, Flame, Hammer, Timer } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';

interface RevisionWhackGameProps {
  bestScore: number;
  onComplete: (score: number, xpEarned: number, pointsDelta: number) => XpAwardSummary;
  onBackToHub: () => void;
  onOpenProfile: () => void;
}

type TileKind = 'revision' | 'cha_bonus' | 'approved_trap';

interface ActiveTile {
  id: number;
  slot: number;
  kind: TileKind;
  bossIdx: number;
  label: string;
  expiresAt: number;
}

const REVISION_LABELS = [
  'লোগো ২০০% বড়!',
  '৩২ সাইজ রিসাইজ!',
  'একটু পপ করুক!',
  '৭ মিনিট ভয়েস নোট!',
  'Final_v99 করো!',
  'রঙটা একটু লালচে!',
];

const GAME_SECONDS = 30;

export function RevisionWhackGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: RevisionWhackGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [smashedCount, setSmashedCount] = useState(0);
  const [tiles, setTiles] = useState<ActiveTile[]>([]);
  const [hitBanner, setHitBanner] = useState<{ text: string; good: boolean } | null>(null);
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const timeRef = useRef(GAME_SECONDS);
  const phaseRef = useRef<'ready' | 'playing' | 'ended'>('ready');
  const nextIdRef = useRef(1);

  const finishGame = useCallback(() => {
    if (phaseRef.current === 'ended') return;
    phaseRef.current = 'ended';
    setPhase('ended');
    setTiles([]);
    soundEngine.stopAllSfx();

    const final = Math.max(0, scoreRef.current);
    const xp = 90 + Math.min(260, Math.round(final * 0.45));
    const pts = final >= 160 ? Math.min(240, Math.round(final * 0.35)) : final >= 70 ? 45 : -25;

    if (final >= 160) {
      soundEngine.playAchievement();
    } else {
      soundEngine.playClip('haha', 0.9, 0, true);
    }

    setIsNewBest(final > bestScore);
    const awarded = onComplete(final, xp, pts);
    setReward(awarded);
  }, [bestScore, onComplete]);

  const startGame = () => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    scoreRef.current = 0;
    comboRef.current = 0;
    timeRef.current = GAME_SECONDS;
    phaseRef.current = 'playing';

    setScore(0);
    setCombo(0);
    setSmashedCount(0);
    setTimeLeft(GAME_SECONDS);
    setTiles([]);
    setHitBanner(null);
    setReward(null);
    setPhase('playing');
  };

  useEffect(() => {
    return () => {
      phaseRef.current = 'ended';
      soundEngine.stopAllSfx();
    };
  }, []);

  // Countdown + tile expiration loop
  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = window.setInterval(() => {
      if (phaseRef.current !== 'playing') return;
      timeRef.current = Math.max(0, +(timeRef.current - 0.1).toFixed(1));
      setTimeLeft(timeRef.current);

      const now = Date.now();
      setTiles((prev) => prev.filter((t) => t.expiresAt > now));

      if (timeRef.current <= 0) {
        finishGame();
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [phase, finishGame]);

  // Spawner loop (gets faster as time drops!)
  useEffect(() => {
    if (phase !== 'playing') return;
    let tid = 0;

    const spawn = () => {
      if (phaseRef.current !== 'playing') return;
      setTiles((prev) => {
        const occupied = new Set(prev.map((t) => t.slot));
        const free = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((s) => !occupied.has(s));
        if (free.length === 0 || prev.length >= 4) return prev;

        const slot = free[Math.floor(Math.random() * free.length)];
        const roll = Math.random();
        const kind: TileKind = roll < 0.7 ? 'revision' : roll < 0.85 ? 'cha_bonus' : 'approved_trap';
        const lifeMs = Math.max(760, 1280 - (GAME_SECONDS - timeRef.current) * 14);

        const nextTile: ActiveTile = {
          id: nextIdRef.current++,
          slot,
          kind,
          bossIdx: Math.floor(Math.random() * CHARACTERS.length),
          label:
            kind === 'revision'
              ? REVISION_LABELS[Math.floor(Math.random() * REVISION_LABELS.length)]
              : kind === 'cha_bonus'
                ? 'ফ্রি দুধ-চা ও সিঙ্গাড়া!'
                : 'APPROVED! ছুঁয়ো না!',
          expiresAt: Date.now() + lifeMs,
        };
        return [...prev, nextTile];
      });

      const delay = Math.max(360, 680 - (GAME_SECONDS - timeRef.current) * 9);
      tid = window.setTimeout(spawn, delay);
    };

    spawn();
    return () => window.clearTimeout(tid);
  }, [phase]);

  const handleTileHit = (tile: ActiveTile) => {
    if (phaseRef.current !== 'playing') return;
    setTiles((prev) => prev.filter((t) => t.id !== tile.id));

    if (tile.kind === 'revision') {
      comboRef.current += 1;
      const mult = Math.min(4, 1 + Math.floor(comboRef.current / 4));
      const gain = 15 * mult;
      scoreRef.current += gain;
      setCombo(comboRef.current);
      setScore(scoreRef.current);
      setSmashedCount((n) => n + 1);
      setHitBanner({ text: `Ctrl+Z SMASH! +${gain} (${mult}x Combo)`, good: true });
      soundEngine.playClip(comboRef.current % 2 === 0 ? 'boing' : 'slap', 0.82, 0);
    } else if (tile.kind === 'cha_bonus') {
      scoreRef.current += 40;
      timeRef.current = Math.min(GAME_SECONDS, +(timeRef.current + 2).toFixed(1));
      setScore(scoreRef.current);
      setTimeLeft(timeRef.current);
      setHitBanner({ text: '☕ ফ্রি চা-সিঙ্গাড়া! +40 PTS & +2s!', good: true });
      soundEngine.playClip('ding', 0.95, 0);
    } else {
      comboRef.current = 0;
      scoreRef.current = Math.max(0, scoreRef.current - 30);
      setCombo(0);
      setScore(scoreRef.current);
      setHitBanner({ text: '💥 অ্যাপ্রুভড ফাইল ক্র্যাশ করালি! -30', good: false });
      soundEngine.playClip('oh_no_sting', 0.9, 0);
    }
  };

  if (phase === 'ended') {
    const final = Math.max(0, score);
    return (
      <main className="w-full max-w-4xl mx-auto px-4 py-4 flex-1 flex flex-col justify-center">
        <MiniGameResultCard
          gameTitle="REVISION WHACK-A-SAHEB"
          headline={
            final >= 320
              ? 'Ctrl+Z গড! একটাও রিভিশন টিকতে দিসনি!'
              : final >= 160
                ? 'দারুণ ফাইট! Final_v29 কোনোমতে সেভ হয়েছে!'
                : 'রিভিশনের বন্যায় আর্টবোর্ড ভেসে গেছে!'
          }
          roastQuote={
            final >= 320
              ? `${smashedCount}টা রিভিশন উড়িয়ে দিয়েছিস! তোর স্পিড দেখে কচি সাহেব ৩২টা নতুন ব্যানার নিয়ে আসছে!`
              : `মোট ${smashedCount}টা রিভিশন ঠেকিয়েছিস—বাকি গুলো মেজো সাহেব রাত ৯টায় হোয়াটসঅ্যাপে পাঠাবে!`
          }
          boss={CHARACTERS[3]}
          bossExpression={final >= 250 ? 'shocked' : 'evil_plotting'}
          scoreLabel="SMASH SCORE"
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

  const slotMap = new Map(tiles.map((t) => [t.slot, t]));

  return (
    <main className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-3 flex-1 flex flex-col justify-center gap-4">
      {/* Top Bar */}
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

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-black">
          <span className="px-3 py-1.5 rounded-xl bg-[#18181B] text-[#FFC93C] inline-flex items-center gap-1.5">
            <Timer className="w-3.5 h-3.5" />
            <span>{timeLeft.toFixed(1)}s</span>
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#B8EA14] border-2 border-[#18181B] text-[#18181B]">
            SCORE: {score}
          </span>
          {combo >= 2 && (
            <span className="px-3 py-1.5 rounded-xl bg-[#FF5A36] border-2 border-[#18181B] text-white inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" />
              <span>{combo} STREAK</span>
            </span>
          )}
        </div>
      </div>

      <section className="brutal-card rounded-3xl p-4 sm:p-6 space-y-4">
        {phase === 'ready' ? (
          <div className="py-5 text-center space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-[#2EC4B6] border-2 border-[#18181B] font-mono text-xs font-black">
              🔨 30-SECOND AGENCY DESK SMASHER
            </span>
            <h1 className="font-display font-black text-2xl sm:text-4xl text-[#18181B]">
              Revision Whack-a-Saheb
            </h1>
            <p className="text-sm sm:text-base text-[#52525B] max-w-xl mx-auto leading-relaxed">
              ৩০ সেকেন্ডে ৯টা ডেস্ক মনিটর থেকে উঁকি দেওয়া <strong>সাহেবদের রিভিশন</strong> ক্লিক করে Ctrl+Z মেরে উড়িয়ে দাও!
              <strong className="text-[#B45309]"> ☕ ফ্রি চা-সিঙ্গাড়া</strong> ধরলে বোনাস +২ সেকেন্ড, আর{' '}
              <strong className="text-[#15803D]">✅ APPROVED ফাইল</strong> ভুলেও ক্লিক কোরো না!
            </p>
            <div className="flex justify-center">
              <img
                src={CHARACTERS[3].expressions.evil_plotting}
                alt="কচি সাহেব"
                className="w-32 h-32 object-contain"
              />
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-[#FF5A36] hover:bg-[#FF461F] text-white font-display font-black text-lg cursor-pointer"
            >
              <Hammer className="w-5 h-5" />
              <span>রিভিশন ঠেকাও! (Start 30s)</span>
            </button>
          </div>
        ) : (
          <>
            {/* Live Feedback Ticker */}
            <div className="h-9 flex items-center justify-center">
              <AnimatePresence mode="wait">
                {hitBanner ? (
                  <motion.span
                    key={hitBanner.text + score}
                    initial={{ opacity: 0, y: 6, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className={`px-3.5 py-1 rounded-full border-2 border-[#18181B] font-mono text-xs font-black ${
                      hitBanner.good ? 'bg-[#ECFCCB] text-[#18181B]' : 'bg-[#FFE4E6] text-[#E11D48]'
                    }`}
                  >
                    {hitBanner.text}
                  </motion.span>
                ) : (
                  <span className="font-mono text-xs font-bold text-[#71717A]">
                    রিভিশন + চা ক্লিক করো · APPROVED ছুঁয়ো না!
                  </span>
                )}
              </AnimatePresence>
            </div>

            {/* 3x3 Interactive Agency Desk Monitor Grid */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
              {Array.from({ length: 9 }).map((_, slot) => {
                const tile = slotMap.get(slot);
                return (
                  <div
                    key={slot}
                    className="relative h-28 sm:h-34 rounded-2xl bg-[#140E24] border-[2.5px] border-[#18181B] overflow-hidden flex items-end justify-center p-2 shadow-inner"
                  >
                    {/* Subtle empty monitor code watermark */}
                    <span className="pointer-events-none absolute top-1.5 left-2 font-mono text-[9px] font-bold text-white/25">
                      DESK-0{slot + 1}
                    </span>

                    <AnimatePresence>
                      {tile && (
                        <motion.button
                          key={tile.id}
                          type="button"
                          initial={{ y: 75, scale: 0.8, opacity: 0 }}
                          animate={{ y: 0, scale: 1, opacity: 1 }}
                          exit={{ y: 70, scale: 0.8, opacity: 0 }}
                          transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                          onClick={() => handleTileHit(tile)}
                          className={`relative w-full h-full rounded-xl border-2 border-[#18181B] flex flex-col items-center justify-between p-1.5 cursor-pointer active:scale-95 ${
                            tile.kind === 'revision'
                              ? 'bg-[#FFF1EC] hover:bg-[#FFC93C]'
                              : tile.kind === 'cha_bonus'
                                ? 'bg-[#FEF3C7] hover:bg-[#FDE047]'
                                : 'bg-[#DCFCE7] hover:bg-[#BBF7D0]'
                          }`}
                        >
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-display font-black leading-tight text-center ${
                              tile.kind === 'revision'
                                ? 'bg-[#FF5A36] text-white'
                                : tile.kind === 'cha_bonus'
                                  ? 'bg-[#B45309] text-white'
                                  : 'bg-[#15803D] text-white'
                            }`}
                          >
                            {tile.label}
                          </span>

                          {tile.kind === 'revision' ? (
                            <img
                              src={CHARACTERS[tile.bossIdx].expressions.funny_angry}
                              alt={CHARACTERS[tile.bossIdx].satireName}
                              draggable={false}
                              className="h-16 sm:h-20 object-contain object-bottom"
                            />
                          ) : tile.kind === 'cha_bonus' ? (
                            <div className="flex-1 flex items-center justify-center text-[#B45309]">
                              <Coffee className="w-10 h-10 sm:w-12 sm:h-12" strokeWidth={2.5} />
                            </div>
                          ) : (
                            <div className="flex-1 flex items-center justify-center text-[#15803D]">
                              <CheckCircle2 className="w-10 h-10 sm:w-12 sm:h-12" strokeWidth={2.5} />
                            </div>
                          )}
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
