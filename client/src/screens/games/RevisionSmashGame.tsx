import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Hammer, Heart } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';
import type { MiniGameProps } from './types';

const W = 740;
const H = 430;

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  color: string;
  label: string;
}

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface PowerUp {
  x: number;
  y: number;
  kind: 'multi' | 'wide';
}

const ROW_SPECS = [
  { color: '#E11D48', labels: ['LOGO 200%', 'COMIC SANS', 'FREE DEMO', 'NEED TODAY', 'URGENT!', 'SUN CALL'] },
  { color: '#F97316', labels: ['MAKE POP!', 'MORE GLOW', 'OPEN FILE', 'DARK RED?', '1 CHANGE', 'V99 FINAL'] },
  { color: '#4F46E5', labels: ['FONT BIG', 'CENTER IT', 'NO BUDGET', 'ASAP PLS', 'MORE GOLD', 'FIX PIXEL'] },
  { color: '#0D9488', labels: ['ZOOM 400%', 'TRY BLUE', 'WAIT NO', 'OLD DRAFT', 'SEND RAW', 'EXPORT!'] },
];

function createWaveBricks(wave: number): Brick[] {
  const bricks: Brick[] = [];
  const cols = 6;
  const padX = 24;
  const gap = 8;
  const bw = (W - padX * 2 - gap * (cols - 1)) / cols;
  const bh = 32;
  ROW_SPECS.forEach((row, rIdx) => {
    for (let c = 0; c < cols; c++) {
      bricks.push({
        x: padX + c * (bw + gap),
        y: 38 + rIdx * (bh + 8),
        w: bw,
        h: bh,
        hp: rIdx === 0 && wave >= 2 ? 2 : 1,
        color: row.color,
        label: row.labels[c % row.labels.length],
      });
    }
  });
  return bricks;
}

export function RevisionSmashGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: MiniGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [wave, setWave] = useState(1);
  const [banner, setBanner] = useState('Wacom পেন দিয়ে ক্লায়েন্টের সব রিভিশন-ইট গুঁড়িয়ে দাও!');
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef({ left: false, right: false });
  const ptrXRef = useRef<number | null>(null);
  const stRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'ended',
    paddleX: W / 2,
    paddleW: 118,
    wideTimer: 0,
    balls: [] as Ball[],
    bricks: [] as Brick[],
    powerups: [] as PowerUp[],
    sparks: [] as { x: number; y: number; vx: number; vy: number; life: number; color: string }[],
    score: 0,
    lives: 3,
    wave: 1,
    shake: 0,
  });

  const host = CHARACTERS[1];

  const finishGame = useCallback(() => {
    const st = stRef.current;
    if (st.phase === 'ended') return;
    st.phase = 'ended';
    soundEngine.stopAllSfx();
    const total = st.score;
    setIsNewBest(total > bestScore);
    const xp = Math.max(40, Math.round(total * 0.32));
    const pts = Math.max(15, Math.round(total / 5));
    const summary = onComplete(total, xp, pts);
    setReward(summary);
    setPhase('ended');
    soundEngine.playClip(total >= 500 ? 'yay_cheer' : 'sad_fail', 0.9, 0);
  }, [bestScore, onComplete]);

  useEffect(() => {
    return () => soundEngine.stopAllSfx();
  }, []);

  useEffect(() => {
    const dn = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
    };
    window.addEventListener('keydown', dn);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', dn);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const startGame = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    ptrXRef.current = null;
    stRef.current = {
      phase: 'playing',
      paddleX: W / 2,
      paddleW: 118,
      wideTimer: 0,
      balls: [{ x: W / 2, y: H - 68, vx: 190, vy: -290 }],
      bricks: createWaveBricks(1),
      powerups: [],
      sparks: [],
      score: 0,
      lives: 3,
      wave: 1,
      shake: 0,
    };
    setScore(0);
    setLives(3);
    setWave(1);
    setBanner('মাউস/টাচ বা ← → দিয়ে Wacom পেন সরাও! 3x বল আর WIDE পাওয়ার-আপ ধরো!');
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

      if (st.wideTimer > 0) {
        st.wideTimer = Math.max(0, st.wideTimer - dt);
        st.paddleW = st.wideTimer > 0 ? 172 : 118;
      }
      if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 28);

      // Paddle movement
      if (keysRef.current.left) st.paddleX -= 510 * dt;
      if (keysRef.current.right) st.paddleX += 510 * dt;
      if (ptrXRef.current !== null) {
        st.paddleX += (ptrXRef.current - st.paddleX) * Math.min(1, dt * 22);
      }
      st.paddleX = Math.max(st.paddleW / 2 + 8, Math.min(W - st.paddleW / 2 - 8, st.paddleX));

      const padY = H - 36;

      // Update balls
      for (let bi = st.balls.length - 1; bi >= 0; bi--) {
        const b = st.balls[bi];
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Wall bounces
        if (b.x < 10) {
          b.x = 10;
          b.vx = Math.abs(b.vx);
        } else if (b.x > W - 10) {
          b.x = W - 10;
          b.vx = -Math.abs(b.vx);
        }
        if (b.y < 10) {
          b.y = 10;
          b.vy = Math.abs(b.vy);
        }

        // Paddle bounce
        if (
          b.vy > 0 &&
          b.y + 10 >= padY &&
          b.y - 10 <= padY + 16 &&
          b.x >= st.paddleX - st.paddleW / 2 - 8 &&
          b.x <= st.paddleX + st.paddleW / 2 + 8
        ) {
          const rel = (b.x - st.paddleX) / (st.paddleW / 2);
          const speed = Math.min(460, Math.hypot(b.vx, b.vy) * 1.015);
          const angle = rel * 1.15 - Math.PI / 2;
          b.vx = Math.cos(angle) * speed;
          b.vy = -Math.abs(Math.sin(angle) * speed);
          b.y = padY - 11;
          soundEngine.playClip('pop_click', 0.65, 0);
        }

        // Brick collisions
        for (let k = st.bricks.length - 1; k >= 0; k--) {
          const br = st.bricks[k];
          if (b.x + 9 > br.x && b.x - 9 < br.x + br.w && b.y + 9 > br.y && b.y - 9 < br.y + br.h) {
            const oL = b.x + 9 - br.x;
            const oR = br.x + br.w - (b.x - 9);
            const oT = b.y + 9 - br.y;
            const oB = br.y + br.h - (b.y - 9);
            if (Math.min(oT, oB) < Math.min(oL, oR)) b.vy = -b.vy;
            else b.vx = -b.vx;

            br.hp -= 1;
            st.shake = 4;
            if (br.hp <= 0) {
              st.score += 30;
              setScore(st.score);
              soundEngine.playClip('bubble_pop', 0.7, 0);
              for (let p = 0; p < 8; p++) {
                st.sparks.push({
                  x: br.x + br.w / 2,
                  y: br.y + br.h / 2,
                  vx: (Math.random() - 0.5) * 240,
                  vy: (Math.random() - 0.5) * 240,
                  life: 0.45,
                  color: br.color,
                });
              }
              if (Math.random() < 0.22) {
                st.powerups.push({
                  x: br.x + br.w / 2,
                  y: br.y + br.h / 2,
                  kind: Math.random() < 0.55 ? 'multi' : 'wide',
                });
              }
              st.bricks.splice(k, 1);
            } else {
              soundEngine.playClip('boing', 0.6, 0);
            }
            break;
          }
        }

        // Ball fell below bottom
        if (b.y > H + 20) {
          st.balls.splice(bi, 1);
        }
      }

      // If all balls lost, deduct life
      if (st.balls.length === 0) {
        st.lives -= 1;
        setLives(st.lives);
        st.shake = 10;
        soundEngine.playClip('sad_fail', 0.75, 0);
        if (st.lives <= 0) {
          finishGame();
          return;
        }
        st.balls.push({ x: st.paddleX, y: padY - 22, vx: 190 * (Math.random() > 0.5 ? 1 : -1), vy: -295 });
        setBanner('উফ! বল পড়ে গেছে—আরেকটা লাইফ দিয়ে রিভিশন ভাঙো!');
      }

      // Powerups fall & catch
      for (let i = st.powerups.length - 1; i >= 0; i--) {
        const pu = st.powerups[i];
        pu.y += 170 * dt;
        if (
          pu.y + 12 >= padY &&
          pu.y - 12 <= padY + 18 &&
          Math.abs(pu.x - st.paddleX) <= st.paddleW / 2 + 12
        ) {
          if (pu.kind === 'multi') {
            const base = st.balls[0] ?? { x: st.paddleX, y: padY - 24, vx: 180, vy: -280 };
            st.balls.push(
              { x: base.x, y: base.y, vx: -Math.abs(base.vx) - 40, vy: -290 },
              { x: base.x, y: base.y, vx: Math.abs(base.vx) + 40, vy: -290 }
            );
            setBanner('🔥 3x DUPLICATE LAYER! মাল্টি-বল ঝড়!');
          } else {
            st.wideTimer = 9;
            st.paddleW = 172;
            setBanner('📏 WACOM PRO XL! পেন বিশাল হয়ে গেছে!');
          }
          soundEngine.playClip('ding', 0.88, 0);
          st.powerups.splice(i, 1);
        } else if (pu.y > H + 20) {
          st.powerups.splice(i, 1);
        }
      }

      // Wave cleared!
      if (st.bricks.length === 0) {
        st.wave += 1;
        st.score += 200;
        setWave(st.wave);
        setScore(st.score);
        st.bricks = createWaveBricks(st.wave);
        setBanner(`🎉 WAVE ${st.wave}! +200 CLEAR BONUS! এবার আরও শক্ত রিভিশন!`);
        soundEngine.playClip('yay_cheer', 0.85, 0);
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
        ctx.save();
        if (st.shake > 0) {
          ctx.translate((Math.random() - 0.5) * st.shake * 2, (Math.random() - 0.5) * st.shake * 2);
        }
        ctx.fillStyle = '#140E24';
        ctx.fillRect(0, 0, W, H);

        // Bricks
        for (const br of st.bricks) {
          ctx.fillStyle = br.color;
          ctx.strokeStyle = br.hp > 1 ? '#FFC93C' : '#18181B';
          ctx.lineWidth = br.hp > 1 ? 3.5 : 2.5;
          ctx.beginPath();
          ctx.roundRect(br.x, br.y, br.w, br.h, 7);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(br.label, br.x + br.w / 2, br.y + br.h / 2 + 1);
        }

        // Powerups
        for (const pu of st.powerups) {
          ctx.fillStyle = pu.kind === 'multi' ? '#B8EA14' : '#38BDF8';
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(pu.x - 24, pu.y - 11, 48, 22, 11);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#18181B';
          ctx.font = 'bold 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(pu.kind === 'multi' ? '3x BALL' : 'WIDE', pu.x, pu.y + 1);
        }

        // Wacom Stylus Paddle
        ctx.fillStyle = '#FFC93C';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(st.paddleX - st.paddleW / 2, padY, st.paddleW, 15, 8);
        ctx.fill();
        ctx.stroke();

        // Vector Orbs
        for (const b of st.balls) {
          ctx.fillStyle = '#B8EA14';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Sparks
        for (const sp of st.sparks) {
          ctx.globalAlpha = Math.max(0, sp.life * 2);
          ctx.fillStyle = sp.color;
          ctx.fillRect(sp.x, sp.y, 5, 5);
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [phase, finishGame]);

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    ptrXRef.current = ((e.clientX - rect.left) / rect.width) * W;
  };

  if (phase === 'ended') {
    const won = score >= 500;
    return (
      <main className="w-full max-w-3xl mx-auto px-4 py-4 flex-1 flex items-center justify-center">
        <MiniGameResultCard
          gameTitle="REVISION-SMASH: ক্লায়েন্টের দেয়াল ভাঙো!"
          headline={won ? 'Revision Wall Obliterated!' : 'Client Feedback Survived!'}
          roastQuote={
            won
              ? `ওয়েভ ${wave} পর্যন্ত ক্লায়েন্টের সব আজগুবি রিভিশন গুঁড়িয়ে দিয়েছিস (${score} PTS)! Wacom যোদ্ধা!`
              : `ওয়েভ ${wave}-এ বল মিস হয়ে গেল (${score} PTS)! আরেকবার মাল্টি-বল নিয়ে ঝাঁপিয়ে পড়!`
          }
          boss={host}
          bossExpression={won ? 'celebrating_hype' : 'sarcastic_smirk'}
          scoreLabel="SMASH SCORE"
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
            WAVE {wave}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white text-[#E11D48] border-2 border-[#18181B]">
            {Array.from({ length: 3 }, (_, i) => (
              <Heart key={i} className={`w-3.5 h-3.5 ${i < lives ? 'fill-[#E11D48]' : 'opacity-25'}`} />
            ))}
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
              src={host.expressions.clapping_sarcastic}
              alt={host.satireName}
              draggable={false}
              className="w-28 h-28 mx-auto object-contain"
            />
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#0D9488] text-white font-mono text-[11px] font-black">
                <Hammer className="w-3.5 h-3.5" />
                <span>WACOM BRICK-BREAKER · 3X MULTI-BALL</span>
              </span>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-[#18181B]">
                Revision-Smash: ক্লায়েন্টের দেয়াল ভাঙো!
              </h1>
              <p className="text-sm text-[#3F3F46] max-w-lg mx-auto">
                নিচের <b>Wacom Stylus</b> প্যাডেল ঘুরিয়ে ক্লায়েন্টের “LOGO 200%”, “COMIC SANS”
                আর “OPEN FILE” রিভিশন দেয়াল গুঁড়িয়ে দাও! <b>3x BALL</b> আর <b>WIDE</b> পাওয়ার-আপ মিস কোরো না!
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn px-8 py-3 rounded-2xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-display font-black text-base cursor-pointer"
            >
              Smash Revision Wall!
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#18181B] text-white text-xs sm:text-sm font-display font-bold">
              <span>{banner}</span>
              <span className="font-mono text-[11px] text-[#B8EA14] shrink-0">MOUSE / TOUCH / ← →</span>
            </div>
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              onPointerDown={handleMove}
              onPointerMove={handleMove}
              style={{ touchAction: 'none' }}
              className="w-full aspect-[74/43] rounded-2xl border-[2.5px] border-[#18181B] cursor-ew-resize block"
            />
          </>
        )}
      </div>
    </main>
  );
}
