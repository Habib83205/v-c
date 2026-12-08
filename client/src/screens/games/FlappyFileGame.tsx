import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Rocket, Shield } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';
import type { MiniGameProps } from './types';

const W = 740;
const H = 400;
const BIRD_X = 168;
const GRAVITY = 940;
const FLAP_V = -335;

interface Pipe {
  x: number;
  gapY: number;
  gapH: number;
  passed: boolean;
  label: string;
  orbY: number | null;
  orbTaken: boolean;
}

const PIPE_LABELS = [
  'MAKE LOGO BIG',
  'NEED BY 5PM',
  '1 TINY CHANGE',
  'COMIC SANS?',
  'OPEN FILE PLS',
  'FINAL_v99',
  'MORE POP!',
  'SUNDAY CALL',
];

export function FlappyFileGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: MiniGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [score, setScore] = useState(0);
  const [gates, setGates] = useState(0);
  const [hasShield, setHasShield] = useState(false);
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'ended',
    y: H / 2,
    vy: 0,
    score: 0,
    gates: 0,
    shield: false,
    invuln: 0,
    pipes: [] as Pipe[],
    sparks: [] as { x: number; y: number; vx: number; vy: number; life: number; color: string }[],
    spawnDist: 0,
    labelIdx: 0,
  });

  const host = CHARACTERS[2];

  const finishGame = useCallback(() => {
    const st = stRef.current;
    if (st.phase === 'ended') return;
    st.phase = 'ended';
    soundEngine.stopAllSfx();
    const total = st.score;
    setIsNewBest(total > bestScore);
    const xp = Math.max(35, Math.round(total * 0.42));
    const pts = Math.max(12, Math.round(total / 4));
    const summary = onComplete(total, xp, pts);
    setReward(summary);
    setPhase('ended');
    soundEngine.playClip(st.gates >= 10 ? 'yay_cheer' : 'sad_fail', 0.9, 0);
  }, [bestScore, onComplete]);

  useEffect(() => {
    return () => soundEngine.stopAllSfx();
  }, []);

  const flap = useCallback(() => {
    const st = stRef.current;
    if (st.phase !== 'playing') return;
    st.vy = FLAP_V;
    soundEngine.playClip('bubble_pop', 0.55, 0);
    for (let i = 0; i < 5; i++) {
      st.sparks.push({
        x: BIRD_X - 18,
        y: st.y + (Math.random() - 0.5) * 14,
        vx: -90 - Math.random() * 80,
        vy: 30 + (Math.random() - 0.5) * 60,
        life: 0.4,
        color: st.shield ? '#B8EA14' : '#38BDF8',
      });
    }
  }, []);

  const startGame = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    stRef.current = {
      phase: 'playing',
      y: H / 2 - 15,
      vy: -200,
      score: 0,
      gates: 0,
      shield: false,
      invuln: 0,
      pipes: [],
      sparks: [],
      spawnDist: 230,
      labelIdx: 0,
    };
    setScore(0);
    setGates(0);
    setHasShield(false);
    setReward(null);
    setIsNewBest(false);
    setPhase('playing');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        if (stRef.current.phase === 'playing') {
          e.preventDefault();
          flap();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flap]);

  useEffect(() => {
    if (phase !== 'playing') return;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.035, (now - last) / 1000);
      last = now;
      const st = stRef.current;
      if (st.phase !== 'playing') return;

      const speed = Math.min(325, 205 + st.gates * 4.5);
      st.vy += GRAVITY * dt;
      st.y += st.vy * dt;
      if (st.invuln > 0) st.invuln = Math.max(0, st.invuln - dt);

      // Ceiling / floor crash
      if (st.y < 20) {
        st.y = 20;
        st.vy = 0;
      }
      if (st.y > H - 22) {
        if (st.shield) {
          st.shield = false;
          setHasShield(false);
          st.invuln = 1.0;
          st.y = H / 2;
          st.vy = -260;
          soundEngine.playClip('boing', 0.85, 0);
        } else {
          finishGame();
          return;
        }
      }

      // Spawn revision pillars
      st.spawnDist += speed * dt;
      if (st.spawnDist >= 255) {
        st.spawnDist = 0;
        const gapH = Math.max(122, 152 - st.gates * 1.4);
        const gapY = 88 + Math.random() * (H - 176 - gapH) + gapH / 2;
        const hasOrb = st.labelIdx % 3 === 2;
        st.pipes.push({
          x: W + 45,
          gapY,
          gapH,
          passed: false,
          label: PIPE_LABELS[st.labelIdx % PIPE_LABELS.length],
          orbY: hasOrb ? gapY + (Math.random() - 0.5) * 40 : null,
          orbTaken: false,
        });
        st.labelIdx += 1;
      }

      for (let i = st.pipes.length - 1; i >= 0; i--) {
        const p = st.pipes[i];
        p.x -= speed * dt;

        // Golden Pen-Tool Shield Orb
        if (p.orbY !== null && !p.orbTaken && Math.hypot(BIRD_X - (p.x + 34), st.y - p.orbY) < 28) {
          p.orbTaken = true;
          st.shield = true;
          st.score += 40;
          setHasShield(true);
          setScore(st.score);
          soundEngine.playClip('ding', 0.9, 0);
        }

        // Pass gate
        if (!p.passed && p.x + 68 < BIRD_X) {
          p.passed = true;
          st.gates += 1;
          st.score += 25;
          setGates(st.gates);
          setScore(st.score);
          soundEngine.playClip('pop_click', 0.7, 0);
        }

        // Collision check (forgiving 14px radius)
        const topBottom = p.gapY - p.gapH / 2;
        const botTop = p.gapY + p.gapH / 2;
        if (
          st.invuln <= 0 &&
          BIRD_X + 14 > p.x &&
          BIRD_X - 14 < p.x + 68 &&
          (st.y - 14 < topBottom || st.y + 14 > botTop)
        ) {
          if (st.shield) {
            st.shield = false;
            setHasShield(false);
            st.invuln = 1.1;
            soundEngine.playClip('boing', 0.85, 0);
          } else {
            finishGame();
            return;
          }
        }

        if (p.x < -90) st.pipes.splice(i, 1);
      }

      for (let i = st.sparks.length - 1; i >= 0; i--) {
        const sp = st.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) st.sparks.splice(i, 1);
      }

      // Render
      const cvs = canvasRef.current;
      const ctx = cvs?.getContext('2d');
      if (cvs && ctx) {
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#140E24');
        sky.addColorStop(1, '#312E81');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        // Dhaka city skyline silhouettes
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        for (let bx = 0; bx < W; bx += 74) {
          const bh = 60 + ((bx * 37) % 110);
          ctx.fillRect(bx, H - bh, 56, bh);
        }

        // Sparks
        for (const sp of st.sparks) {
          ctx.globalAlpha = Math.max(0, sp.life * 2);
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Pillars
        for (const p of st.pipes) {
          const topH = p.gapY - p.gapH / 2;
          const botY = p.gapY + p.gapH / 2;
          ctx.fillStyle = '#FF5A36';
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 3;

          ctx.fillRect(p.x, 0, 68, topH);
          ctx.strokeRect(p.x, -2, 68, topH + 2);
          ctx.fillRect(p.x, botY, 68, H - botY);
          ctx.strokeRect(p.x, botY, 68, H - botY + 2);

          // Label tag on bottom pillar
          ctx.fillStyle = '#FFC93C';
          ctx.fillRect(p.x - 4, botY + 6, 76, 22);
          ctx.strokeRect(p.x - 4, botY + 6, 76, 22);
          ctx.fillStyle = '#18181B';
          ctx.font = 'bold 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(p.label, p.x + 34, botY + 20);

          // Golden Shield Orb
          if (p.orbY !== null && !p.orbTaken) {
            ctx.fillStyle = '#B8EA14';
            ctx.strokeStyle = '#18181B';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(p.x + 34, p.orbY, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.font = '14px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('✒️', p.x + 34, p.orbY + 1);
            ctx.textBaseline = 'alphabetic';
          }
        }

        // Flying PSD File
        ctx.save();
        ctx.translate(BIRD_X, st.y);
        ctx.rotate(Math.max(-0.45, Math.min(0.55, st.vy / 580)));
        if (st.shield) {
          ctx.strokeStyle = '#B8EA14';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, 26, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#2563EB';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-21, -18, 42, 36, 9);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('PSD', 0, 1);
        ctx.restore();
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [phase, finishGame]);

  if (phase === 'ended') {
    const won = gates >= 8;
    return (
      <main className="w-full max-w-3xl mx-auto px-4 py-4 flex-1 flex items-center justify-center">
        <MiniGameResultCard
          gameTitle="FLAPPY-FILE: ডেডলাইন উড়াল!"
          headline={won ? 'PSD Exported Before 5:00 PM!' : 'Final_v99.psd Crashed Into Revision!'}
          roastQuote={
            won
              ? `${gates}টা ক্লায়েন্ট-রিভিশন দেয়াল উড়ে পার করেছিস (${score} PTS)! মেজো সাহেব তালি দিচ্ছে!`
              : `মাত্র ${gates}টা গেট পেরিয়েই “MAKE LOGO BIG” পিলারে ধাক্কা! আরেকবার উড়াল দে!`
          }
          boss={host}
          bossExpression={won ? 'celebrating_hype' : 'shocked'}
          scoreLabel="FLIGHT SCORE"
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
            GATES: {gates}
          </span>
          {hasShield && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#B8EA14] text-[#18181B] border-2 border-[#18181B]">
              <Shield className="w-3.5 h-3.5" />
              <span>CTRL+Z SHIELD</span>
            </span>
          )}
          <span className="px-3 py-1.5 rounded-xl bg-[#FFC93C] text-[#18181B] border-2 border-[#18181B]">
            {score} PTS
          </span>
        </div>
      </div>

      <div className="brutal-card rounded-3xl p-4 sm:p-5 bg-[#FFFBF2] border-[3px] border-[#18181B] shadow-[6px_6px_0px_#18181B] space-y-3">
        {phase === 'ready' ? (
          <div className="py-6 text-center space-y-4">
            <img
              src={host.expressions.thinking}
              alt={host.satireName}
              draggable={false}
              className="w-28 h-28 mx-auto object-contain"
            />
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#2563EB] text-white font-mono text-[11px] font-black">
                <Rocket className="w-3.5 h-3.5" />
                <span>ONE-TAP JETPACK FLYER · PEN-TOOL SHIELD</span>
              </span>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-[#18181B]">
                Flappy-File: ডেডলাইন উড়াল!
              </h1>
              <p className="text-sm text-[#3F3F46] max-w-lg mx-auto">
                ট্যাপ বা <b>SPACE</b> চেপে উড়ন্ত <b>PSD</b> ফাইলটাকে ক্লায়েন্টের রিভিশন পিলারের
                ফাঁক দিয়ে পার করো! সোনালি ✒️ Pen-Tool নিলে ১ বার ধাক্কা বাঁচানোর <b>Ctrl+Z Shield</b> পাবে!
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn px-8 py-3 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-display font-black text-base cursor-pointer"
            >
              Launch PSD Flight!
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#18181B] text-white text-xs sm:text-sm font-display font-bold">
              <span>ক্লিক / ট্যাপ বা SPACE চেপে PSD উড়িয়ে নাও!</span>
              <span className="font-mono text-[11px] text-[#38BDF8] shrink-0">SPACE / TAP</span>
            </div>
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              onPointerDown={(e) => {
                e.preventDefault();
                flap();
              }}
              style={{ touchAction: 'none' }}
              className="w-full aspect-[37/20] rounded-2xl border-[2.5px] border-[#18181B] cursor-pointer block"
            />
          </>
        )}
      </div>
    </main>
  );
}
