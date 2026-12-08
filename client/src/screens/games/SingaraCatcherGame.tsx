import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Heart, Timer, Utensils } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';

interface SingaraCatcherGameProps {
  bestScore: number;
  onComplete: (score: number, xpEarned: number, pointsDelta: number) => XpAwardSummary;
  onBackToHub: () => void;
  onOpenProfile: () => void;
}

type DropKind = 'singara' | 'cha' | 'kacchi' | 'revision_bomb' | 'voice_bomb';

interface FallingItem {
  id: number;
  kind: DropKind;
  x: number; // 8 .. 92 (%)
  y: number; // 0 .. 100 (%)
  speed: number; // % per second
  emoji: string;
  label: string;
  points: number;
  isDanger: boolean;
}

const GAME_SECONDS = 30;

export function SingaraCatcherGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: SingaraCatcherGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [trayX, setTrayX] = useState(50); // 10 .. 90 (%)
  const [items, setItems] = useState<FallingItem[]>([]);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);
  const [caughtSnacks, setCaughtSnacks] = useState(0);
  const [flashText, setFlashText] = useState<{ text: string; ok: boolean } | null>(null);
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const trayXRef = useRef(50);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const timeRef = useRef(GAME_SECONDS);
  const phaseRef = useRef<'ready' | 'playing' | 'ended'>('ready');
  const itemsRef = useRef<FallingItem[]>([]);
  const nextIdRef = useRef(1);
  const keysRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });

  const finishGame = useCallback(() => {
    if (phaseRef.current === 'ended') return;
    phaseRef.current = 'ended';
    setPhase('ended');
    itemsRef.current = [];
    setItems([]);
    soundEngine.stopAllSfx();

    const final = Math.max(0, scoreRef.current);
    const xp = 95 + Math.min(260, Math.round(final * 0.48));
    const pts = final >= 180 ? Math.min(240, Math.round(final * 0.38)) : final >= 80 ? 50 : -20;

    if (final >= 180) {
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
    trayXRef.current = 50;
    scoreRef.current = 0;
    livesRef.current = 3;
    timeRef.current = GAME_SECONDS;
    itemsRef.current = [];
    phaseRef.current = 'playing';

    setTrayX(50);
    setScore(0);
    setLives(3);
    setTimeLeft(GAME_SECONDS);
    setCaughtSnacks(0);
    setItems([]);
    setFlashText(null);
    setReward(null);
    setPhase('playing');
  };

  useEffect(() => {
    return () => {
      phaseRef.current = 'ended';
      soundEngine.stopAllSfx();
    };
  }, []);

  // Keyboard controls (Left / Right or A / D)
  useEffect(() => {
    if (phase !== 'playing') return;
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') keysRef.current.right = true;
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') keysRef.current.right = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      keysRef.current = { left: false, right: false };
    };
  }, [phase]);

  // Smooth 60fps arcade loop (movement, spawning, collision)
  useEffect(() => {
    if (phase !== 'playing') return;
    let rafId = 0;
    let lastTs = performance.now();
    let spawnAcc = 0;

    const loop = (ts: number) => {
      if (phaseRef.current !== 'playing') return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      // Countdown
      timeRef.current = Math.max(0, timeRef.current - dt);
      setTimeLeft(+timeRef.current.toFixed(1));
      if (timeRef.current <= 0) {
        finishGame();
        return;
      }

      // Keyboard tray steering
      if (keysRef.current.left) trayXRef.current = Math.max(10, trayXRef.current - 78 * dt);
      if (keysRef.current.right) trayXRef.current = Math.min(90, trayXRef.current + 78 * dt);
      setTrayX(trayXRef.current);

      // Spawn new falling canteen snacks / revision bombs
      spawnAcc += dt;
      const spawnInterval = Math.max(0.36, 0.68 - (GAME_SECONDS - timeRef.current) * 0.01);
      if (spawnAcc >= spawnInterval) {
        spawnAcc = 0;
        const r = Math.random();
        let kind: DropKind = 'singara';
        let emoji = '🥟';
        let label = 'সিঙ্গাড়া';
        let points = 25;
        let isDanger = false;
        let speed = 38 + Math.random() * 18;

        if (r < 0.34) {
          kind = 'singara';
          emoji = '🥟';
          label = 'সিঙ্গাড়া';
          points = 25;
        } else if (r < 0.62) {
          kind = 'cha';
          emoji = '☕';
          label = 'দুধ-চা';
          points = 20;
        } else if (r < 0.72) {
          kind = 'kacchi';
          emoji = '🍛';
          label = 'কাচ্চি!';
          points = 60;
          speed = 50 + Math.random() * 14;
        } else if (r < 0.87) {
          kind = 'revision_bomb';
          emoji = '📄';
          label = 'v99 রিভিশন';
          points = -30;
          isDanger = true;
          speed = 44 + Math.random() * 18;
        } else {
          kind = 'voice_bomb';
          emoji = '🎤';
          label = '7m ভয়েস!';
          points = -30;
          isDanger = true;
          speed = 48 + Math.random() * 16;
        }

        itemsRef.current.push({
          id: nextIdRef.current++,
          kind,
          x: 10 + Math.random() * 80,
          y: -4,
          speed,
          emoji,
          label,
          points,
          isDanger,
        });
      }

      // Advance items & detect catches near tray line (y: 80..92%)
      const surviving: FallingItem[] = [];
      for (const item of itemsRef.current) {
        const nextY = item.y + item.speed * dt;
        const hitTray = nextY >= 79 && nextY <= 92 && Math.abs(item.x - trayXRef.current) <= 13;

        if (hitTray) {
          if (item.isDanger) {
            scoreRef.current = Math.max(0, scoreRef.current + item.points);
            livesRef.current = Math.max(0, livesRef.current - 1);
            setScore(scoreRef.current);
            setLives(livesRef.current);
            setFlashText({ text: `💥 ${item.label} মাথায় পড়ল! (-1 ❤️)`, ok: false });
            soundEngine.playClip('vine_boom', 0.88, 0);
            if (livesRef.current <= 0) {
              finishGame();
              return;
            }
          } else {
            scoreRef.current += item.points;
            setScore(scoreRef.current);
            setCaughtSnacks((n) => n + 1);
            setFlashText({ text: `${item.emoji} +${item.points} (${item.label})`, ok: true });
            soundEngine.playClip(item.kind === 'kacchi' ? 'yay_cheer' : 'ding', 0.85, 0);
          }
          continue;
        }

        if (nextY < 104) {
          surviving.push({ ...item, y: nextY });
        }
      }

      itemsRef.current = surviving;
      setItems([...surviving]);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [phase, finishGame]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== 'playing' || !arenaRef.current) return;
    const rect = arenaRef.current.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    trayXRef.current = Math.max(10, Math.min(90, pct));
    setTrayX(trayXRef.current);
  };

  if (phase === 'ended') {
    const final = Math.max(0, score);
    return (
      <main className="w-full max-w-4xl mx-auto px-4 py-4 flex-1 flex flex-col justify-center">
        <MiniGameResultCard
          gameTitle="SINGARA & CHA CATCHER"
          headline={
            final >= 320
              ? 'ক্যান্টিন কিং! ট্রে ভরে সিঙ্গাড়া-কাচ্চি তুলেছিস!'
              : final >= 160
                ? 'পেট ভরেছে! এখন ডেস্কে গিয়ে রিসাইজ কর!'
                : 'রিভিশন বোমার নিচে চাপা পড়ে গেছিস!'
          }
          roastQuote={
            final >= 320
              ? `মোট ${caughtSnacks}টা ফ্রি খাবার ধরেছিস! বড় সাহেব বলছে তোর ইনক্রিমেন্ট এই মাসের সিঙ্গাড়া বিল থেকেই কাটা হয়ে গেছে!`
              : `${caughtSnacks}টা চা-সিঙ্গাড়া ধরেছিস—পরের চা-ব্রেকে আরও ফাস্ট হবি!`
          }
          boss={CHARACTERS[1]}
          bossExpression={final >= 280 ? 'shocked' : 'laughing'}
          scoreLabel="CANTEEN SCORE"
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
          <span className="px-3 py-1.5 rounded-xl bg-[#18181B] text-[#FFC93C] inline-flex items-center gap-1">
            <Timer className="w-3.5 h-3.5" />
            <span>{timeLeft.toFixed(1)}s</span>
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#FEF3C7] border-2 border-[#18181B] text-[#18181B]">
            SCORE: {score}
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

      <section className="brutal-card rounded-3xl p-4 sm:p-6">
        {phase === 'ready' ? (
          <div className="py-5 text-center space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-[#EA580C] text-white border-2 border-[#18181B] font-mono text-xs font-black">
              🥟 OFFICE CANTEEN ARCADE CATCHER
            </span>
            <h1 className="font-display font-black text-2xl sm:text-4xl text-[#18181B]">
              Singara &amp; Cha Catcher
            </h1>
            <p className="text-sm sm:text-base text-[#52525B] max-w-xl mx-auto leading-relaxed">
              মাউস / টাচ (অথবা <kbd className="px-1.5 py-0.5 rounded bg-[#F4F4F5] border border-[#18181B] font-mono text-xs">←</kbd> <kbd className="px-1.5 py-0.5 rounded bg-[#F4F4F5] border border-[#18181B] font-mono text-xs">→</kbd>) দিয়ে অফিস ট্রে সরাও!
              আকাশ থেকে পড়া <strong>🥟 সিঙ্গাড়া, ☕ দুধ-চা ও 🍛 কাচ্চি</strong> ধরো, আর{' '}
              <strong className="text-[#E11D48]">📄 v99 রিভিশন ও 🎤 ৭ মিনিট ভয়েস নোট</strong> এড়িয়ে চলো!
            </p>
            <div className="flex justify-center">
              <img
                src={CHARACTERS[0].expressions.sipping_tea}
                alt="বড় সাহেব"
                className="w-32 h-32 object-contain"
              />
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-display font-black text-lg cursor-pointer"
            >
              <Utensils className="w-5 h-5" />
              <span>ট্রে নিয়ে নামো! (Start 30s)</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="h-7 flex items-center justify-center">
              {flashText ? (
                <span
                  className={`px-3 py-0.5 rounded-full border-2 border-[#18181B] font-mono text-xs font-black ${
                    flashText.ok ? 'bg-[#ECFCCB] text-[#18181B]' : 'bg-[#FFE4E6] text-[#E11D48]'
                  }`}
                >
                  {flashText.text}
                </span>
              ) : (
                <span className="font-mono text-xs font-bold text-[#71717A]">
                  মাউস/আঙুল বা ← → দিয়ে ট্রে সরাও!
                </span>
              )}
            </div>

            {/* Interactive Catcher Arena */}
            <div
              ref={arenaRef}
              onPointerMove={handlePointerMove}
              onPointerDown={handlePointerMove}
              className="relative w-full h-[370px] sm:h-[420px] rounded-2xl border-[3px] border-[#18181B] bg-gradient-to-b from-[#1E1438] via-[#2C1B54] to-[#140E24] overflow-hidden select-none touch-none cursor-ew-resize"
            >
              {/* Falling Items */}
              {items.map((item) => (
                <div
                  key={item.id}
                  style={{ left: `${item.x}%`, top: `${item.y}%` }}
                  className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 rounded-xl border-2 border-[#18181B] flex flex-col items-center shadow-md ${
                    item.isDanger
                      ? 'bg-[#FFE4E6] text-[#B91C1C]'
                      : item.kind === 'kacchi'
                        ? 'bg-[#FEF08A] text-[#18181B]'
                        : 'bg-[#FFFBF2] text-[#18181B]'
                  }`}
                >
                  <span className="text-xl sm:text-2xl leading-none">{item.emoji}</span>
                  <span className="font-display font-black text-[9px] leading-tight mt-0.5 whitespace-nowrap">
                    {item.label}
                  </span>
                </div>
              ))}

              {/* Player Sliding Office Canteen Tray */}
              <div
                style={{ left: `${trayX}%` }}
                className="pointer-events-none absolute bottom-4 -translate-x-1/2 w-28 sm:w-32 h-11 rounded-2xl bg-gradient-to-b from-[#FFD43B] to-[#F59E0B] border-[3px] border-[#18181B] shadow-[0_6px_0_#FF2E7E] flex items-center justify-center"
              >
                <span className="font-mono font-black text-xs text-[#18181B] tracking-wider">
                  V&amp;C TRAY
                </span>
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
