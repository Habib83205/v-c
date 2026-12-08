import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Layers, Sparkles } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';
import type { MiniGameProps } from './types';

const W = 720;
const H = 430;
const BLOCK_H = 34;

interface StackedBlock {
  x: number;
  w: number;
  y: number; // world y (0 at base, increasing upward)
  color: string;
  emoji: string;
  label: string;
}

interface FallingSlice {
  x: number;
  y: number;
  w: number;
  vy: number;
  vx: number;
  color: string;
}

const SNACK_STYLES = [
  { color: '#F59E0B', emoji: '🥟', label: 'SINGARA' },
  { color: '#EA580C', emoji: '☕', label: 'DUDH-CHA' },
  { color: '#10B981', emoji: '🍛', label: 'KACCHI' },
  { color: '#8B5CF6', emoji: '🥯', label: 'SAMUCHA' },
  { color: '#EC4899', emoji: '🍩', label: 'DONUT' },
  { color: '#0EA5E9', emoji: '🥤', label: 'LASSI' },
];

export function SingaraTowerGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: MiniGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [score, setScore] = useState(0);
  const [floors, setFloors] = useState(0);
  const [streak, setStreak] = useState(0);
  const [callout, setCallout] = useState('সঠিক টাইমে ট্যাপ বা SPACE চেপে ফ্রি নাস্তার পাহাড় বানাও!');
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'ended',
    stack: [] as StackedBlock[],
    mover: { x: 100, w: 220, vx: 215, styleIdx: 0 },
    cameraY: 0,
    score: 0,
    streak: 0,
    slices: [] as FallingSlice[],
    particles: [] as { x: number; y: number; vx: number; vy: number; life: number; color: string }[],
    shake: 0,
  });

  const host = CHARACTERS[3];

  const finishGame = useCallback(() => {
    const st = stRef.current;
    if (st.phase === 'ended') return;
    st.phase = 'ended';
    soundEngine.stopAllSfx();
    const total = st.score;
    setIsNewBest(total > bestScore);
    const xp = Math.max(40, Math.round(total * 0.36));
    const pts = Math.max(15, Math.round(total / 5));
    const summary = onComplete(total, xp, pts);
    setReward(summary);
    setPhase('ended');
    soundEngine.playClip(st.stack.length >= 12 ? 'yay_cheer' : 'sad_fail', 0.88, 0);
  }, [bestScore, onComplete]);

  useEffect(() => {
    return () => soundEngine.stopAllSfx();
  }, []);

  const dropBlock = useCallback(() => {
    const st = stRef.current;
    if (st.phase !== 'playing') return;

    const top = st.stack[st.stack.length - 1];
    const m = st.mover;
    const style = SNACK_STYLES[m.styleIdx % SNACK_STYLES.length];
    const nextWorldY = top.y + BLOCK_H;

    const diff = m.x - top.x;
    if (Math.abs(diff) <= 8) {
      // PERFECT DROP! Snap & slightly grow width!
      const nextW = Math.min(240, top.w + 6);
      const nextX = top.x - (nextW - top.w) / 2;
      st.streak += 1;
      const gain = 50 + st.streak * 15;
      st.score += gain;
      st.stack.push({ x: nextX, w: nextW, y: nextWorldY, ...style });
      st.shake = 5;
      setScore(st.score);
      setFloors(st.stack.length - 1);
      setStreak(st.streak);
      setCallout(`🔥 PERFECT STACK x${st.streak}! +${gain} PTS (+ট্রে চওড়া হয়েছে!)`);
      soundEngine.playClip('ding', 0.9, 0);

      for (let i = 0; i < 16; i++) {
        st.particles.push({
          x: nextX + Math.random() * nextW,
          y: nextWorldY,
          vx: (Math.random() - 0.5) * 220,
          vy: 90 + Math.random() * 140,
          life: 0.65,
          color: i % 2 === 0 ? '#B8EA14' : '#FFC93C',
        });
      }
    } else {
      const overlapL = Math.max(m.x, top.x);
      const overlapR = Math.min(m.x + m.w, top.x + top.w);
      const overlapW = overlapR - overlapL;

      if (overlapW <= 10) {
        // Missed completely!
        st.slices.push({
          x: m.x,
          y: nextWorldY,
          w: m.w,
          vx: m.vx * 0.35,
          vy: -40,
          color: style.color,
        });
        st.shake = 10;
        finishGame();
        return;
      }

      // Slice overhang
      const cutW = m.w - overlapW;
      const cutX = diff < 0 ? m.x : overlapR;
      st.slices.push({
        x: cutX,
        y: nextWorldY,
        w: cutW,
        vx: diff < 0 ? -90 : 90,
        vy: 30,
        color: style.color,
      });

      st.streak = 0;
      st.score += 30;
      st.stack.push({ x: overlapL, w: overlapW, y: nextWorldY, ...style });
      setScore(st.score);
      setFloors(st.stack.length - 1);
      setStreak(0);
      setCallout(`✅ ${style.label} বসল! +30 PTS (একদম বরাবর ফেললে পারফেক্ট বোনাস!)`);
      soundEngine.playClip('pop_click', 0.85, 0);
    }

    // Spawn next moving crane snack
    const newTop = st.stack[st.stack.length - 1];
    const level = st.stack.length;
    const nextSpeed = Math.min(440, 215 + level * 14);
    const fromLeft = level % 2 === 0;
    st.mover = {
      x: fromLeft ? 30 : W - 30 - newTop.w,
      w: newTop.w,
      vx: fromLeft ? nextSpeed : -nextSpeed,
      styleIdx: level % SNACK_STYLES.length,
    };
  }, [finishGame]);

  const startGame = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    stRef.current = {
      phase: 'playing',
      stack: [
        {
          x: W / 2 - 115,
          w: 230,
          y: 0,
          color: '#18181B',
          emoji: '🍽️',
          label: 'OFFICE PLATE',
        },
      ],
      mover: { x: 40, w: 230, vx: 215, styleIdx: 0 },
      cameraY: 0,
      score: 0,
      streak: 0,
      slices: [],
      particles: [],
      shake: 0,
    };
    setScore(0);
    setFloors(0);
    setStreak(0);
    setCallout('ট্যাপ বা SPACE চেপে ঠিক মাঝখানে সিঙ্গাড়া-ট্রে ফেলো!');
    setReward(null);
    setIsNewBest(false);
    setPhase('playing');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.code === 'Space' || e.key === 'ArrowDown' || e.key === 'Enter') && stRef.current.phase === 'playing') {
        e.preventDefault();
        dropBlock();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dropBlock]);

  useEffect(() => {
    if (phase !== 'playing') return;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.035, (now - last) / 1000);
      last = now;
      const st = stRef.current;
      if (st.phase !== 'playing') return;

      // Move swinging snack block
      const m = st.mover;
      m.x += m.vx * dt;
      if (m.x < 24) {
        m.x = 24;
        m.vx = Math.abs(m.vx);
      } else if (m.x + m.w > W - 24) {
        m.x = W - 24 - m.w;
        m.vx = -Math.abs(m.vx);
      }

      // Smoothly lift camera
      const topY = st.stack[st.stack.length - 1].y;
      const desiredCam = Math.max(0, topY - 140);
      st.cameraY += (desiredCam - st.cameraY) * Math.min(1, dt * 6);

      // Update falling slices & particles
      for (let i = st.slices.length - 1; i >= 0; i--) {
        const s = st.slices[i];
        s.vy -= 560 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.y < st.cameraY - 180) st.slices.splice(i, 1);
      }
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const p = st.particles[i];
        p.vy -= 360 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) st.particles.splice(i, 1);
      }
      if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 26);

      // Render
      const cvs = canvasRef.current;
      const ctx = cvs?.getContext('2d');
      if (cvs && ctx) {
        ctx.save();
        if (st.shake > 0) {
          ctx.translate((Math.random() - 0.5) * st.shake * 2, (Math.random() - 0.5) * st.shake * 2);
        }

        // Dynamic sky color shifts as tower gets higher!
        const altRatio = Math.min(1, st.cameraY / 700);
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, altRatio > 0.5 ? '#140E24' : '#312E81');
        sky.addColorStop(1, altRatio > 0.5 ? '#4C1D95' : '#F59E0B');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        // Altitude marker text
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        const floorNum = Math.max(1, Math.floor(st.cameraY / 100) + 1);
        ctx.fillText(`DHAKA STUDIO · FLOOR ${floorNum}F`, 18, 28);

        const toScreenY = (worldY: number) => H - 56 - (worldY - st.cameraY);

        // Stacked blocks
        for (const b of st.stack) {
          const sy = toScreenY(b.y);
          if (sy > H + 50 || sy < -60) continue;
          ctx.fillStyle = b.color;
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(b.x, sy, b.w, BLOCK_H, 8);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 12px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const txt = b.w > 110 ? `${b.emoji} ${b.label}` : b.emoji;
          ctx.fillText(txt, b.x + b.w / 2, sy + BLOCK_H / 2 + 1);
        }

        // Falling cut slices
        for (const s of st.slices) {
          const sy = toScreenY(s.y);
          ctx.fillStyle = s.color;
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 2;
          ctx.fillRect(s.x, sy, s.w, BLOCK_H);
          ctx.strokeRect(s.x, sy, s.w, BLOCK_H);
        }

        // Swinging crane cable + active block
        const mStyle = SNACK_STYLES[m.styleIdx % SNACK_STYLES.length];
        const moverScreenY = toScreenY(topY + BLOCK_H);
        ctx.strokeStyle = '#FFC93C';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(m.x + m.w / 2, 0);
        ctx.lineTo(m.x + m.w / 2, moverScreenY);
        ctx.stroke();

        ctx.fillStyle = mStyle.color;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(m.x, moverScreenY, m.w, BLOCK_H, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${mStyle.emoji} ${mStyle.label}`, m.x + m.w / 2, moverScreenY + BLOCK_H / 2 + 1);

        // Particles
        for (const p of st.particles) {
          const sy = toScreenY(p.y);
          ctx.globalAlpha = Math.max(0, p.life * 1.5);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, sy, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [phase]);

  if (phase === 'ended') {
    const won = floors >= 10;
    return (
      <main className="w-full max-w-3xl mx-auto px-4 py-4 flex-1 flex items-center justify-center">
        <MiniGameResultCard
          gameTitle="SINGARA-TOWER: ফ্রি নাস্তার পাহাড়!"
          headline={won ? 'Burj-Al-Singara Architect!' : 'Snack Tower Toppled!'}
          roastQuote={
            won
              ? `${floors} তলা ফ্রি সিঙ্গাড়া আর কাচ্চির পাহাড় বানিয়েছিস (${score} PTS)! কচি সাহেব পুরো অফিসের প্লেট তোর কাছে জমা দিল!`
              : `${floors} তলায় গিয়েই প্লেট কাত হয়ে গেল (${score} PTS)! আরেকটু মন দিয়ে স্ট্যাক কর ভাই!`
          }
          boss={host}
          bossExpression={won ? 'celebrating_hype' : 'laughing'}
          scoreLabel="TOWER SCORE"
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
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#18181B] text-[#FFC93C] border-2 border-[#18181B]">
            <Layers className="w-3.5 h-3.5" />
            <span>HEIGHT: {floors}</span>
          </span>
          {streak > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FF5A36] text-white border-2 border-[#18181B]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>PERFECT x{streak}</span>
            </span>
          )}
          <span className="px-3 py-1.5 rounded-xl bg-[#B8EA14] text-[#18181B] border-2 border-[#18181B]">
            {score} PTS
          </span>
        </div>
      </div>

      <div className="brutal-card rounded-3xl p-4 sm:p-5 bg-[#FFFBF2] border-[3px] border-[#18181B] shadow-[6px_6px_0px_#18181B] space-y-3">
        {phase === 'ready' ? (
          <div className="py-6 text-center space-y-4">
            <img
              src={host.expressions.laughing}
              alt={host.satireName}
              draggable={false}
              className="w-28 h-28 mx-auto object-contain"
            />
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#F59E0B] text-[#18181B] font-mono text-[11px] font-black">
                <span>PRECISION SNACK STACKER · STREAK GROW</span>
              </span>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-[#18181B]">
                Singara-Tower: ফ্রি নাস্তার পাহাড়!
              </h1>
              <p className="text-sm text-[#3F3F46] max-w-lg mx-auto">
                ওপরের ক্রেন থেকে ঝোলানো সিঙ্গাড়া, চা আর কাচ্চির ট্রে ঠিক বরাবর ফেলো! পারফেক্ট
                স্ট্যাক করলে <b>COMBO বোনাস</b> আর ট্রে আরও চওড়া হবে!
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn px-8 py-3 rounded-2xl bg-[#F59E0B] hover:bg-[#D97706] text-[#18181B] font-display font-black text-base cursor-pointer"
            >
              Start Stacking Snacks!
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#18181B] text-white text-xs sm:text-sm font-display font-bold">
              <span>{callout}</span>
              <span className="font-mono text-[11px] text-[#FFC93C] shrink-0">SPACE / TAP</span>
            </div>
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              onPointerDown={(e) => {
                e.preventDefault();
                dropBlock();
              }}
              style={{ touchAction: 'none' }}
              className="w-full aspect-[72/43] rounded-2xl border-[2.5px] border-[#18181B] cursor-pointer block"
            />
          </>
        )}
      </div>
    </main>
  );
}
