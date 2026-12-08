import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Coffee, Wind } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';
import type { MiniGameProps } from './types';

const W = 760;
const H = 400;
const SLING_X = 118;
const SLING_Y = 278;
const MAX_PULL = 108;
const GRAVITY = 680;
const TOTAL_ROUNDS = 6;

interface Barrier {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  color: string;
}

interface RoundConfig {
  targetX: number;
  targetY: number;
  targetR: number;
  wind: number; // px/s^2 horizontal push
  bossIdx: number;
  itemEmoji: string;
  itemName: string;
  barriers: Barrier[];
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

function makeRounds(): RoundConfig[] {
  return [
    {
      targetX: 605,
      targetY: 292,
      targetR: 34,
      wind: 0,
      bossIdx: 0,
      itemEmoji: '☕',
      itemName: 'গরম দুধ-চা',
      barriers: [{ x: 365, y: 265, w: 46, h: 95, label: 'CPU', color: '#3F3F46' }],
    },
    {
      targetX: 640,
      targetY: 235,
      targetR: 32,
      wind: -45,
      bossIdx: 1,
      itemEmoji: '🥟',
      itemName: 'ভাজা সিঙ্গাড়া',
      barriers: [
        { x: 350, y: 235, w: 44, h: 125, label: 'FILE', color: '#4F46E5' },
        { x: 590, y: 270, w: 96, h: 90, label: 'DESK', color: '#78350F' },
      ],
    },
    {
      targetX: 560,
      targetY: 185,
      targetR: 30,
      wind: 65,
      bossIdx: 2,
      itemEmoji: '☕',
      itemName: 'রং-চা স্পেশাল',
      barriers: [
        { x: 390, y: 215, w: 42, h: 145, label: 'MAC', color: '#1E293B' },
        { x: 515, y: 222, w: 92, h: 138, label: 'SHELF', color: '#92400E' },
      ],
    },
    {
      targetX: 668,
      targetY: 300,
      targetR: 30,
      wind: -85,
      bossIdx: 3,
      itemEmoji: '🥟',
      itemName: 'মিনি সমুচা',
      barriers: [
        { x: 320, y: 175, w: 38, h: 185, label: 'WALL', color: '#E11D48' },
        { x: 485, y: 255, w: 44, h: 105, label: 'CAT', color: '#F59E0B' },
      ],
    },
    {
      targetX: 622,
      targetY: 155,
      targetR: 28,
      wind: 95,
      bossIdx: 0,
      itemEmoji: '🍛',
      itemName: 'বক্স কাচ্চি',
      barriers: [
        { x: 410, y: 165, w: 40, h: 195, label: 'SERVER', color: '#0F172A' },
        { x: 575, y: 190, w: 95, h: 170, label: 'CABIN', color: '#4338CA' },
      ],
    },
    {
      targetX: 685,
      targetY: 220,
      targetR: 27,
      wind: -115,
      bossIdx: 2,
      itemEmoji: '☕',
      itemName: 'স্পেশাল আদা-চা',
      barriers: [
        { x: 315, y: 215, w: 36, h: 145, label: 'STACK', color: '#EA580C' },
        { x: 478, y: 150, w: 36, h: 120, label: 'AC', color: '#0284C7' },
        { x: 640, y: 255, w: 92, h: 105, label: 'BOSS', color: '#18181B' },
      ],
    },
  ];
}

export function ChaFlingGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: MiniGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [roundIdx, setRoundIdx] = useState(0);
  const [shotsLeft, setShotsLeft] = useState(2);
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [banner, setBanner] = useState<string>('টেনে ছেড়ে দে! বড় সাহেবের মগে চা ফেল!');
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const roundsRef = useRef<RoundConfig[]>(makeRounds());
  const stateRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'ended',
    roundIdx: 0,
    shotsLeft: 2,
    score: 0,
    hits: 0,
    dragging: false,
    pullX: SLING_X,
    pullY: SLING_Y,
    proj: null as null | { x: number; y: number; vx: number; vy: number; bounces: number; rot: number },
    particles: [] as Particle[],
    shake: 0,
    waitAdvanceTimer: 0,
    roundCleared: false,
  });

  const host = CHARACTERS[0];

  const finishGame = useCallback(() => {
    const st = stateRef.current;
    if (st.phase === 'ended') return;
    st.phase = 'ended';
    soundEngine.stopAllSfx();
    const total = st.score;
    setIsNewBest(total > bestScore);
    const xp = Math.max(45, Math.round(total * 0.35));
    const pts = Math.max(15, Math.round(total / 5));
    const summary = onComplete(total, xp, pts);
    setReward(summary);
    setPhase('ended');
    soundEngine.playClip(st.hits >= 4 ? 'yay_cheer' : 'ding', 0.9, 0);
  }, [bestScore, onComplete]);

  useEffect(() => {
    return () => soundEngine.stopAllSfx();
  }, []);

  const spawnBurst = (x: number, y: number, color: string, count = 18) => {
    const st = stateRef.current;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 70 + Math.random() * 210;
      st.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        life: 0.75 + Math.random() * 0.35,
        color,
        size: 4 + Math.random() * 5,
      });
    }
  };

  const startGame = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    roundsRef.current = makeRounds();
    stateRef.current = {
      phase: 'playing',
      roundIdx: 0,
      shotsLeft: 2,
      score: 0,
      hits: 0,
      dragging: false,
      pullX: SLING_X,
      pullY: SLING_Y,
      proj: null,
      particles: [],
      shake: 0,
      waitAdvanceTimer: 0,
      roundCleared: false,
    };
    setRoundIdx(0);
    setShotsLeft(2);
    setScore(0);
    setHits(0);
    setBanner('বাম দিকের গুলতি টেনে ছাড়ো—মগে সরাসরি ফেললে ডাবল পয়েন্ট!');
    setReward(null);
    setIsNewBest(false);
    setPhase('playing');
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;
    let raf = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.035, (now - last) / 1000);
      last = now;
      const st = stateRef.current;
      if (st.phase !== 'playing') return;

      const rd = roundsRef.current[st.roundIdx];

      // Update round transition timer
      if (st.waitAdvanceTimer > 0) {
        st.waitAdvanceTimer -= dt;
        if (st.waitAdvanceTimer <= 0) {
          if (st.roundCleared || st.shotsLeft <= 0) {
            if (st.roundIdx + 1 >= TOTAL_ROUNDS) {
              finishGame();
              return;
            }
            st.roundIdx += 1;
            st.shotsLeft = 2;
            st.roundCleared = false;
            setRoundIdx(st.roundIdx);
            setShotsLeft(2);
            const nextRd = roundsRef.current[st.roundIdx];
            setBanner(
              `রাউন্ড ${st.roundIdx + 1}: ${CHARACTERS[nextRd.bossIdx].satireName}-এর কাছে ${nextRd.itemName} ছুঁড়ে দাও!`
            );
          }
        }
      }

      // Update projectile physics
      if (st.proj) {
        const p = st.proj;
        p.vx += rd.wind * dt;
        p.vy += GRAVITY * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += dt * 7;

        // Barrier collisions (bouncy!)
        for (const b of rd.barriers) {
          if (p.x + 14 > b.x && p.x - 14 < b.x + b.w && p.y + 14 > b.y && p.y - 14 < b.y + b.h) {
            const overlapL = p.x + 14 - b.x;
            const overlapR = b.x + b.w - (p.x - 14);
            const overlapT = p.y + 14 - b.y;
            const overlapB = b.y + b.h - (p.y - 14);
            const minO = Math.min(overlapL, overlapR, overlapT, overlapB);
            if (minO === overlapT || minO === overlapB) {
              p.vy = -p.vy * 0.62;
              p.y = minO === overlapT ? b.y - 15 : b.y + b.h + 15;
            } else {
              p.vx = -p.vx * 0.62;
              p.x = minO === overlapL ? b.x - 15 : b.x + b.w + 15;
            }
            p.bounces += 1;
            st.shake = 6;
            soundEngine.playClip('boing', 0.65, 0);
            spawnBurst(p.x, p.y, '#FFC93C', 8);
          }
        }

        // Target hit detection
        const dist = Math.hypot(p.x - rd.targetX, p.y - rd.targetY);
        if (dist <= rd.targetR + 16) {
          const firstShotBonus = st.shotsLeft === 1 ? 180 : 115;
          const trickBonus = p.bounces > 0 ? 60 : 0;
          const earned = firstShotBonus + trickBonus;
          st.score += earned;
          st.hits += 1;
          st.proj = null;
          st.roundCleared = true;
          st.waitAdvanceTimer = 0.95;
          st.shake = 9;
          setScore(st.score);
          setHits(st.hits);
          setBanner(
            trickBonus > 0
              ? `🎯 বাউন্স ট্রিকশট!! +${earned} PTS!`
              : st.shotsLeft === 1
              ? `🔥 প্রথম শটেই সোজা মগে!! +${earned} PTS!`
              : `✅ দারুণ ক্যাচ! +${earned} PTS!`
          );
          soundEngine.playClip('ding', 0.9, 0);
          spawnBurst(rd.targetX, rd.targetY, '#B8EA14', 24);
          spawnBurst(rd.targetX, rd.targetY, '#FFC93C', 14);
        } else if (p.y > H - 24 || p.x > W + 40 || p.x < -40) {
          // Missed!
          spawnBurst(Math.min(W - 20, Math.max(20, p.x)), H - 30, '#FF5A36', 14);
          st.proj = null;
          st.shake = 7;
          soundEngine.playClip('sad_fail', 0.6, 0);
          if (st.shotsLeft > 0) {
            setBanner('উফ! ডেস্কে পড়ে চা নষ্ট! আরেকটা শেষ সুযোগ আছে—আবার টান দে!');
          } else {
            st.waitAdvanceTimer = 0.95;
            setBanner('ইশ! ২টা শটই মিস! পরের টেবিলে যাচ্ছি...');
          }
        }
      }

      // Particles & shake
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const pt = st.particles[i];
        pt.vy += 420 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) st.particles.splice(i, 1);
      }
      if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 28);

      // Render canvas
      const cvs = canvasRef.current;
      const ctx = cvs?.getContext('2d');
      if (cvs && ctx) {
        ctx.save();
        if (st.shake > 0) {
          ctx.translate((Math.random() - 0.5) * st.shake * 2, (Math.random() - 0.5) * st.shake * 2);
        }

        // Studio warm sky/wall backdrop
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, '#FFF8E7');
        grad.addColorStop(1, '#FDE6C4');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Studio window stripes
        ctx.fillStyle = 'rgba(24,24,27,0.04)';
        for (let gx = 40; gx < W; gx += 60) {
          ctx.fillRect(gx, 0, 2, H - 40);
        }

        // Floor strip
        ctx.fillStyle = '#27272A';
        ctx.fillRect(0, H - 40, W, 40);
        ctx.fillStyle = '#FFC93C';
        ctx.fillRect(0, H - 40, W, 4);

        // AC Wind Banner
        ctx.fillStyle = '#18181B';
        ctx.beginPath();
        ctx.roundRect(W / 2 - 96, 14, 192, 32, 12);
        ctx.fill();
        ctx.fillStyle = rd.wind === 0 ? '#B8EA14' : '#38BDF8';
        ctx.font = 'bold 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        const windLabel =
          rd.wind === 0
            ? 'AC WIND: CALM (0)'
            : rd.wind > 0
            ? `AC WIND: → +${rd.wind}`
            : `AC WIND: ← ${rd.wind}`;
        ctx.fillText(windLabel, W / 2, 35);

        // Barriers
        for (const b of rd.barriers) {
          ctx.fillStyle = b.color;
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(b.x, b.y, b.w, b.h, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 4);
        }

        // Target Boss Zone
        ctx.save();
        ctx.fillStyle = st.roundCleared ? '#B8EA14' : '#FF5A36';
        ctx.strokeStyle = '#18181B';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(rd.targetX, rd.targetY, rd.targetR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner bullseye ring
        ctx.fillStyle = '#FFFBF2';
        ctx.beginPath();
        ctx.arc(rd.targetX, rd.targetY, rd.targetR * 0.68, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(st.roundCleared ? '😋' : '🎯', rd.targetX, rd.targetY + 1);

        ctx.fillStyle = '#18181B';
        ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(CHARACTERS[rd.bossIdx].satireName, rd.targetX, rd.targetY - rd.targetR - 9);
        ctx.restore();

        // Slingshot Stand
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(SLING_X, H - 40);
        ctx.lineTo(SLING_X, SLING_Y + 26);
        ctx.lineTo(SLING_X - 16, SLING_Y - 12);
        ctx.moveTo(SLING_X, SLING_Y + 26);
        ctx.lineTo(SLING_X + 16, SLING_Y - 12);
        ctx.stroke();

        // Dotted trajectory preview when aiming
        if (st.dragging && !st.proj) {
          const vx = (SLING_X - st.pullX) * 8.2;
          const vy = (SLING_Y - st.pullY) * 8.2;
          ctx.fillStyle = 'rgba(24,24,27,0.5)';
          for (let stepIdx = 1; stepIdx <= 14; stepIdx++) {
            const t = stepIdx * 0.065;
            const px = st.pullX + vx * t + 0.5 * rd.wind * t * t;
            const py = st.pullY + vy * t + 0.5 * GRAVITY * t * t;
            ctx.beginPath();
            ctx.arc(px, py, Math.max(2, 5.5 - stepIdx * 0.25), 0, Math.PI * 2);
            ctx.fill();
          }
          // Rubber bands
          ctx.strokeStyle = '#E11D48';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(SLING_X - 14, SLING_Y - 10);
          ctx.lineTo(st.pullX, st.pullY);
          ctx.lineTo(SLING_X + 14, SLING_Y - 10);
          ctx.stroke();
        }

        // Ready cup on slingshot
        if (!st.proj && !st.roundCleared && st.shotsLeft > 0) {
          const cx = st.dragging ? st.pullX : SLING_X;
          const cy = st.dragging ? st.pullY : SLING_Y;
          ctx.fillStyle = '#FFC93C';
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = '20px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(rd.itemEmoji, cx, cy + 1);
        }

        // Flying projectile
        if (st.proj) {
          ctx.save();
          ctx.translate(st.proj.x, st.proj.y);
          ctx.rotate(st.proj.rot);
          ctx.fillStyle = '#FFC93C';
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = '20px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(rd.itemEmoji, 0, 1);
          ctx.restore();
        }

        // Particles
        for (const pt of st.particles) {
          ctx.globalAlpha = Math.max(0, pt.life);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      }

      raf = window.requestAnimationFrame(step);
    };

    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [phase, finishGame]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (st.phase !== 'playing' || st.proj || st.roundCleared || st.shotsLeft <= 0) return;
    const pt = getCanvasPoint(e);
    if (Math.hypot(pt.x - SLING_X, pt.y - SLING_Y) <= 130) {
      e.currentTarget.setPointerCapture(e.pointerId);
      st.dragging = true;
      updatePull(pt.x, pt.y);
    }
  };

  const updatePull = (px: number, py: number) => {
    const st = stateRef.current;
    const dx = px - SLING_X;
    const dy = py - SLING_Y;
    const len = Math.hypot(dx, dy);
    if (len > MAX_PULL) {
      st.pullX = SLING_X + (dx / len) * MAX_PULL;
      st.pullY = SLING_Y + (dy / len) * MAX_PULL;
    } else {
      st.pullX = px;
      st.pullY = py;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (!st.dragging) return;
    const pt = getCanvasPoint(e);
    updatePull(pt.x, pt.y);
  };

  const handlePointerUp = () => {
    const st = stateRef.current;
    if (!st.dragging) return;
    st.dragging = false;
    const dx = SLING_X - st.pullX;
    const dy = SLING_Y - st.pullY;
    if (Math.hypot(dx, dy) < 16) {
      st.pullX = SLING_X;
      st.pullY = SLING_Y;
      return;
    }
    st.shotsLeft -= 1;
    setShotsLeft(st.shotsLeft);
    st.proj = {
      x: st.pullX,
      y: st.pullY,
      vx: dx * 8.2,
      vy: dy * 8.2,
      bounces: 0,
      rot: 0,
    };
    st.pullX = SLING_X;
    st.pullY = SLING_Y;
    soundEngine.playClip('whistle_zing', 0.85, 0);
  };

  if (phase === 'ended') {
    const won = hits >= 4;
    return (
      <main className="w-full max-w-3xl mx-auto px-4 py-4 flex-1 flex items-center justify-center">
        <MiniGameResultCard
          gameTitle="CHA-FLING: টং থেকে টেবিলে!"
          headline={won ? 'Olympic Tong-Cha Sniper!' : 'Office Floor Flooded With Cha!'}
          roastQuote={
            won
              ? `${hits}/${TOTAL_ROUNDS} রাউন্ডে সোজা সাহেবদের মগে চা ফেলেছিস (${score} PTS)! আজকে থেকে টং-ডেলিভারি ডিপার্টমেন্ট তোর!`
              : `মাত্র ${hits}/${TOTAL_ROUNDS} হিট! অর্ধেক চা ফ্লোরে আর বাকিটা মেজো সাহেবের কীবোর্ডে পড়েছে!`
          }
          boss={host}
          bossExpression={won ? 'celebrating_hype' : 'facepalm'}
          scoreLabel="FLING SCORE"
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
            ROUND {roundIdx + 1}/{TOTAL_ROUNDS}
          </span>
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white text-[#18181B] border-2 border-[#18181B]">
            <Coffee className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>SHOTS: {shotsLeft}</span>
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#B8EA14] text-[#18181B] border-2 border-[#18181B]">
            SCORE: {score}
          </span>
        </div>
      </div>

      <div className="brutal-card rounded-3xl p-4 sm:p-5 bg-[#FFFBF2] border-[3px] border-[#18181B] shadow-[6px_6px_0px_#18181B] space-y-3">
        {phase === 'ready' ? (
          <div className="py-6 text-center space-y-4">
            <img
              src={host.expressions.sipping_tea}
              alt={host.satireName}
              draggable={false}
              className="w-28 h-28 mx-auto object-contain"
            />
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#EA580C] text-white font-mono text-[11px] font-black">
                <Wind className="w-3.5 h-3.5" />
                <span>SLINGSHOT PHYSICS · 6 WIND ROUNDS</span>
              </span>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-[#18181B]">
                Cha-Fling: টং থেকে টেবিলে!
              </h1>
              <p className="text-sm text-[#3F3F46] max-w-lg mx-auto">
                বাম দিকের গুলতিতে <b>গরম দুধ-চা ও সিঙ্গাড়া</b> টেনে ছুঁড়ে মারো! এসির বাতাস আর
                ডেস্কের বাধা পেরিয়ে সাহেবদের মগে ফেলো—দেয়ালে বাউন্স করে ফেললে ট্রিকশট বোনাস!
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn px-8 py-3 rounded-2xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-display font-black text-base cursor-pointer"
            >
              Launch Cha Slingshot!
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#18181B] text-white text-xs sm:text-sm font-display font-bold">
              <span>{banner}</span>
              <span className="font-mono text-[11px] text-[#FFC93C] shrink-0">DRAG LEFT → RELEASE</span>
            </div>
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{ touchAction: 'none' }}
              className="w-full aspect-[19/10] rounded-2xl border-[2.5px] border-[#18181B] bg-[#FFF8E7] cursor-grab active:cursor-grabbing block"
            />
          </>
        )}
      </div>
    </main>
  );
}
