import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, Gift } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';
import type { MiniGameProps } from './types';

const W = 740;
const H = 410;
const TOTAL_DROPS = 6;

interface Prize {
  id: number;
  x: number;
  y: number;
  vx: number;
  r: number;
  emoji: string;
  label: string;
  pts: number;
  color: string;
  isTrap: boolean;
}

function makePrizes(): Prize[] {
  const templates = [
    { emoji: '💵', label: 'EID BONUS', pts: 220, color: '#B8EA14', isTrap: false, r: 24 },
    { emoji: '🏝️', label: 'PAID LEAVE', pts: 180, color: '#38BDF8', isTrap: false, r: 23 },
    { emoji: '🍛', label: 'KACCHI BOX', pts: 140, color: '#F59E0B', isTrap: false, r: 24 },
    { emoji: '🥟', label: 'SINGARA', pts: 90, color: '#FFC93C', isTrap: false, r: 21 },
    { emoji: '💵', label: 'INCREMENT', pts: 240, color: '#4ADE80', isTrap: false, r: 23 },
    { emoji: '☕', label: 'VIP CHA', pts: 110, color: '#FB923C', isTrap: false, r: 22 },
    { emoji: '💣', label: 'SAT WORK', pts: -90, color: '#EF4444', isTrap: true, r: 25 },
    { emoji: '💣', label: 'UNPAID OT', pts: -90, color: '#E11D48', isTrap: true, r: 25 },
  ];
  return templates.map((t, i) => ({
    ...t,
    id: i + 1,
    x: 85 + ((i * 82) % (W - 170)),
    y: 250 + (i % 3) * 44,
    vx: (i % 2 === 0 ? 1 : -1) * (48 + (i % 4) * 26),
  }));
}

export function BonusClawGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: MiniGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [score, setScore] = useState(0);
  const [dropsLeft, setDropsLeft] = useState(TOTAL_DROPS);
  const [banner, setBanner] = useState('ক্রেন বামে-ডানে সরিয়ে DROP CLAW মেরে ঈদ বোনাস তুলে নাও!');
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const holdRef = useRef({ left: false, right: false });
  const stRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'ended',
    clawX: W / 2,
    clawY: 56,
    clawState: 'idle' as 'idle' | 'down' | 'up',
    grabbed: null as Prize | null,
    prizes: makePrizes(),
    score: 0,
    dropsLeft: TOTAL_DROPS,
    grabs: 0,
  });

  const host = CHARACTERS[1];

  const finishGame = useCallback(() => {
    const st = stRef.current;
    if (st.phase === 'ended') return;
    st.phase = 'ended';
    soundEngine.stopAllSfx();
    const total = Math.max(0, st.score);
    setScore(total);
    setIsNewBest(total > bestScore);
    const xp = Math.max(40, Math.round(total * 0.34));
    const pts = Math.max(15, Math.round(total / 5));
    const summary = onComplete(total, xp, pts);
    setReward(summary);
    setPhase('ended');
    soundEngine.playClip(total >= 420 ? 'yay_cheer' : 'ding', 0.9, 0);
  }, [bestScore, onComplete]);

  useEffect(() => {
    return () => soundEngine.stopAllSfx();
  }, []);

  const triggerDrop = useCallback(() => {
    const st = stRef.current;
    if (st.phase !== 'playing' || st.clawState !== 'idle' || st.dropsLeft <= 0) return;
    st.clawState = 'down';
    st.dropsLeft -= 1;
    setDropsLeft(st.dropsLeft);
    soundEngine.playClip('whistle_zing', 0.7, 0);
  }, []);

  useEffect(() => {
    const dn = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') holdRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') holdRef.current.right = true;
      if ((e.code === 'Space' || e.key === 'ArrowDown' || e.key === 'Enter') && stRef.current.phase === 'playing') {
        e.preventDefault();
        triggerDrop();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') holdRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') holdRef.current.right = false;
    };
    window.addEventListener('keydown', dn);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', dn);
      window.removeEventListener('keyup', up);
    };
  }, [triggerDrop]);

  const startGame = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    holdRef.current = { left: false, right: false };
    stRef.current = {
      phase: 'playing',
      clawX: W / 2,
      clawY: 56,
      clawState: 'idle',
      grabbed: null,
      prizes: makePrizes(),
      score: 0,
      dropsLeft: TOTAL_DROPS,
      grabs: 0,
    };
    setScore(0);
    setDropsLeft(TOTAL_DROPS);
    setBanner('৬টা কয়েন আছে! 💵 ঈদ বোনাস আর 🏝️ ছুটি ধরো—💣 শনিবারের ডিউটি এড়াও!');
    setReward(null);
    setIsNewBest(false);
    setPhase('playing');
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.035, (now - last) / 1000);
      last = now;
      const st = stRef.current;
      if (st.phase !== 'playing') return;

      // Move prizes horizontally inside tank
      for (const p of st.prizes) {
        p.x += p.vx * dt;
        if (p.x < 56) {
          p.x = 56;
          p.vx = Math.abs(p.vx);
        } else if (p.x > W - 56) {
          p.x = W - 56;
          p.vx = -Math.abs(p.vx);
        }
      }

      if (st.clawState === 'idle') {
        if (holdRef.current.left) st.clawX -= 320 * dt;
        if (holdRef.current.right) st.clawX += 320 * dt;
        st.clawX = Math.max(58, Math.min(W - 58, st.clawX));
      } else if (st.clawState === 'down') {
        st.clawY += 350 * dt;
        // Check grab!
        for (let i = st.prizes.length - 1; i >= 0; i--) {
          const p = st.prizes[i];
          if (Math.hypot(st.clawX - p.x, st.clawY + 18 - p.y) <= p.r + 16) {
            st.grabbed = p;
            st.prizes.splice(i, 1);
            st.clawState = 'up';
            soundEngine.playClip('pop_click', 0.8, 0);
            break;
          }
        }
        if (st.clawY >= H - 44) {
          st.clawState = 'up';
        }
      } else if (st.clawState === 'up') {
        const liftSpeed = st.grabbed?.isTrap ? 175 : 290;
        st.clawY -= liftSpeed * dt;
        if (st.grabbed) {
          st.grabbed.x = st.clawX;
          st.grabbed.y = st.clawY + 24;
        }
        if (st.clawY <= 56) {
          st.clawY = 56;
          st.clawState = 'idle';
          if (st.grabbed) {
            const g = st.grabbed;
            st.grabbed = null;
            st.score = Math.max(0, st.score + g.pts);
            setScore(st.score);
            if (g.isTrap) {
              setBanner(`💣 হায় হায়! ${g.label} তুলে ফেলেছিস! (${g.pts} PTS)`);
              soundEngine.playClip('vine_boom', 0.85, 0);
            } else {
              st.grabs += 1;
              setBanner(`🎉 জ্যাকপট! ${g.emoji} ${g.label} (+${g.pts} PTS)!`);
              soundEngine.playClip('ding', 0.9, 0);
            }
          } else {
            setBanner('😅 খালি ক্ল উঠে এসেছে! আরেকটু টাইমিং মিলিয়ে ফেলো!');
            soundEngine.playClip('boing', 0.65, 0);
          }

          if (st.dropsLeft <= 0 || st.prizes.filter((p) => !p.isTrap).length === 0) {
            finishGame();
            return;
          }
        }
      }

      // Render Neon Claw Arcade Machine
      const cvs = canvasRef.current;
      const ctx = cvs?.getContext('2d');
      if (cvs && ctx) {
        // Glass interior
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#1E1B4B');
        bg.addColorStop(1, '#312E81');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Top neon gantry rail
        ctx.fillStyle = '#FF5A36';
        ctx.fillRect(0, 0, W, 38);
        ctx.fillStyle = '#FFC93C';
        ctx.fillRect(0, 34, W, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('★ V&C AGENCY BONUS CLAW MACHINE ★', W / 2, 23);

        // Cable
        ctx.strokeStyle = '#E4E4E7';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(st.clawX, 38);
        ctx.lineTo(st.clawX, st.clawY);
        ctx.stroke();

        // Trolley block
        ctx.fillStyle = '#FFC93C';
        ctx.strokeStyle = '#18181B';
        ctx.lineWidth = 2.5;
        ctx.fillRect(st.clawX - 18, 28, 36, 18);
        ctx.strokeRect(st.clawX - 18, 28, 36, 18);

        // Prongs
        const open = st.clawState === 'down' || st.clawState === 'idle';
        ctx.strokeStyle = '#B8EA14';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(st.clawX, st.clawY);
        ctx.lineTo(st.clawX - (open ? 22 : 12), st.clawY + 18);
        ctx.lineTo(st.clawX - (open ? 14 : 6), st.clawY + 34);
        ctx.moveTo(st.clawX, st.clawY);
        ctx.lineTo(st.clawX + (open ? 22 : 12), st.clawY + 18);
        ctx.lineTo(st.clawX + (open ? 14 : 6), st.clawY + 34);
        ctx.stroke();

        // Draw prizes (including grabbed one!)
        const drawPrize = (p: Prize) => {
          ctx.fillStyle = p.color;
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.font = '21px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p.emoji, p.x, p.y - 1);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 9px "JetBrains Mono", monospace';
          ctx.fillText(p.label, p.x, p.y + p.r + 11);
        };

        for (const p of st.prizes) drawPrize(p);
        if (st.grabbed) drawPrize(st.grabbed);

        // Bottom glass tray
        ctx.fillStyle = '#18181B';
        ctx.fillRect(0, H - 18, W, 18);
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [phase, finishGame]);

  if (phase === 'ended') {
    const won = score >= 400;
    return (
      <main className="w-full max-w-3xl mx-auto px-4 py-4 flex-1 flex items-center justify-center">
        <MiniGameResultCard
          gameTitle="BONUS-CLAW: বোনাস ধরার মেশিন!"
          headline={won ? 'Eid Bonus & Paid Leave Jackpot!' : 'Claw Slipped Right Off the Bonus!'}
          roastQuote={
            won
              ? `ক্ল মেশিন থেকে ${score} PTS-এর বোনাস আর কাচ্চি তুলে নিয়েছিস! ছোট সাহেব এখন অ্যাকাউন্টস লক করে দিচ্ছে!`
              : `মাত্র ${score} PTS উঠেছে! ছোট সাহেব হাসতে হাসতে বলছে—“বোনাস ধরা এত সহজ না মামা!”`
          }
          boss={host}
          bossExpression={won ? 'shocked' : 'laughing'}
          scoreLabel="CLAW LOOT"
          scoreValue={`${score} PTS`}
          bestValue={`${Math.max(bestScore, score)} PTS`}
          isNewBest={isNewBest}
          reward={reward}
          onPlayAgain={startGame}
          onBackToHub={() => {
            soundEngine.stopAllSfx();
            onBackToHub();
          }}
          onOpenProfile={onOpenProfile}
        />
      </main>
    );
  }

  return (
    <main className="w-full max-w-4xl mx-auto px-3 sm:px-6 pt-2 pb-8 flex-1 flex flex-col gap-3">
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
          <span>Arcade Hub</span>
        </button>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-black">
          <span className="px-3 py-1.5 rounded-xl bg-[#18181B] text-[#FFC93C] border-2 border-[#18181B]">
            COINS LEFT: {dropsLeft}/{TOTAL_DROPS}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#B8EA14] text-[#18181B] border-2 border-[#18181B]">
            {score} PTS
          </span>
        </div>
      </div>

      <div className="brutal-card rounded-3xl p-4 sm:p-5 bg-[#FFFBF2] border-[3px] border-[#18181B] shadow-[6px_6px_0px_#18181B] space-y-3">
        {phase === 'ready' ? (
          <div className="py-6 text-center space-y-4">
            <img
              src={host.expressions.evil_plotting}
              alt={host.satireName}
              draggable={false}
              className="w-28 h-28 mx-auto object-contain"
            />
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#FF5A36] text-white font-mono text-[11px] font-black">
                <Gift className="w-3.5 h-3.5" />
                <span>ARCADE CLAW GRABBER · 6 DROPS</span>
              </span>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-[#18181B]">
                Bonus-Claw: বোনাস ধরার মেশিন!
              </h1>
              <p className="text-sm text-[#3F3F46] max-w-lg mx-auto">
                ছোট সাহেবের নিয়ন ক্ল মেশিনে ৬টা কয়েন! ক্রেন সরিয়ে 💵 <b>Eid Bonus</b>, 🏝️{' '}
                <b>Paid Leave</b> আর 🍛 <b>Kacchi Box</b> তুলে নাও—💣 <b>Saturday Overtime</b> থেকে সাবধান!
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn px-8 py-3 rounded-2xl bg-[#FF5A36] hover:bg-[#EA4420] text-white font-display font-black text-base cursor-pointer"
            >
              Insert Arcade Coin!
            </button>
          </div>
        ) : (
          <>
            <div className="px-3 py-2 rounded-xl bg-[#18181B] text-white text-xs sm:text-sm font-display font-bold text-center">
              {banner}
            </div>
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              onPointerMove={(e) => {
                if (stRef.current.clawState === 'idle' && (e.buttons > 0 || e.pointerType === 'touch')) {
                  const rect = e.currentTarget.getBoundingClientRect();
                  stRef.current.clawX = Math.max(
                    58,
                    Math.min(W - 58, ((e.clientX - rect.left) / rect.width) * W)
                  );
                }
              }}
              style={{ touchAction: 'none' }}
              className="w-full aspect-[74/41] rounded-2xl border-[2.5px] border-[#18181B] block"
            />
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onPointerDown={() => (holdRef.current.left = true)}
                onPointerUp={() => (holdRef.current.left = false)}
                onPointerLeave={() => (holdRef.current.left = false)}
                style={{ touchAction: 'none' }}
                className="brutal-btn py-3 rounded-2xl bg-white active:bg-[#FFC93C] text-[#18181B] font-display font-black text-sm cursor-pointer select-none"
              >
                ← MOVE LEFT
              </button>
              <button
                type="button"
                onClick={triggerDrop}
                className="brutal-btn py-3 rounded-2xl bg-[#FF5A36] hover:bg-[#EA4420] text-white inline-flex items-center justify-center gap-1.5 font-display font-black text-sm cursor-pointer"
              >
                <ArrowDown className="w-4 h-4" />
                <span>DROP CLAW!</span>
              </button>
              <button
                type="button"
                onPointerDown={() => (holdRef.current.right = true)}
                onPointerUp={() => (holdRef.current.right = false)}
                onPointerLeave={() => (holdRef.current.right = false)}
                style={{ touchAction: 'none' }}
                className="brutal-btn py-3 rounded-2xl bg-white active:bg-[#FFC93C] text-[#18181B] font-display font-black text-sm cursor-pointer select-none"
              >
                MOVE RIGHT →
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
