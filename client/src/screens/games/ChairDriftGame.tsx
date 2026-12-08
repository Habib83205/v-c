import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Flame, Heart, Timer } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';
import type { MiniGameProps } from './types';

const W = 720;
const H = 430;
const ROAD_L = 110;
const ROAD_R = 610;
const RACE_SEC = 35;

interface RoadObj {
  id: number;
  kind: 'coffee' | 'boss' | 'cable' | 'envelope' | 'singara';
  x: number;
  y: number;
  r: number;
  vx: number;
  emoji: string;
  label: string;
  nearMissed?: boolean;
}

interface SkidMark {
  x: number;
  y: number;
  life: number;
}

export function ChairDriftGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: MiniGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(RACE_SEC);
  const [lives, setLives] = useState(3);
  const [turboActive, setTurboActive] = useState(false);
  const [popup, setPopup] = useState<string>('');
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef({ left: false, right: false });
  const pointerXRef = useRef<number | null>(null);
  const stRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'ended',
    x: W / 2,
    vx: 0,
    tilt: 0,
    score: 0,
    lives: 3,
    timeLeft: RACE_SEC,
    speed: 255,
    scroll: 0,
    spawnTimer: 0.4,
    invuln: 0,
    turbo: 0,
    shake: 0,
    objs: [] as RoadObj[],
    skids: [] as SkidMark[],
    nextId: 1,
    drifts: 0,
  });

  const host = CHARACTERS[1];

  const finishGame = useCallback(() => {
    const st = stRef.current;
    if (st.phase === 'ended') return;
    st.phase = 'ended';
    soundEngine.stopAllSfx();
    const total = Math.round(st.score);
    setIsNewBest(total > bestScore);
    const xp = Math.max(40, Math.round(total * 0.34));
    const pts = Math.max(15, Math.round(total / 5));
    const summary = onComplete(total, xp, pts);
    setReward(summary);
    setPhase('ended');
    soundEngine.playClip(st.lives > 0 ? 'yay_cheer' : 'sad_fail', 0.88, 0);
  }, [bestScore, onComplete]);

  useEffect(() => {
    return () => soundEngine.stopAllSfx();
  }, []);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  const startGame = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    pointerXRef.current = null;
    stRef.current = {
      phase: 'playing',
      x: W / 2,
      vx: 0,
      tilt: 0,
      score: 0,
      lives: 3,
      timeLeft: RACE_SEC,
      speed: 265,
      scroll: 0,
      spawnTimer: 0.4,
      invuln: 0,
      turbo: 0,
      shake: 0,
      objs: [],
      skids: [],
      nextId: 1,
      drifts: 0,
    };
    setScore(0);
    setTimeLeft(RACE_SEC);
    setLives(3);
    setTurboActive(false);
    setPopup('ড্রিফট মেরে কফি আর বস কাটিয়ে এগিয়ে যাও!');
    setReward(null);
    setIsNewBest(false);
    setPhase('playing');
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;
    let raf = 0;
    let last = performance.now();
    let uiTick = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const st = stRef.current;
      if (st.phase !== 'playing') return;

      st.timeLeft = Math.max(0, st.timeLeft - dt);
      if (st.timeLeft <= 0) {
        finishGame();
        return;
      }

      // Speed escalates + turbo boost
      const baseSpeed = 265 + (RACE_SEC - st.timeLeft) * 6.5;
      st.speed = st.turbo > 0 ? baseSpeed * 1.45 : baseSpeed;
      if (st.turbo > 0) {
        st.turbo = Math.max(0, st.turbo - dt);
        if (st.turbo === 0) setTurboActive(false);
      }
      if (st.invuln > 0) st.invuln = Math.max(0, st.invuln - dt);
      if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 28);

      // Swivel-chair drift steering with inertia!
      let accel = 0;
      if (keysRef.current.left) accel -= 1650;
      if (keysRef.current.right) accel += 1650;
      if (pointerXRef.current !== null) {
        const diff = pointerXRef.current - st.x;
        accel += Math.max(-1850, Math.min(1850, diff * 18));
      }
      st.vx += accel * dt;
      st.vx *= Math.pow(0.06, dt); // drift friction
      st.x += st.vx * dt;
      if (st.x < ROAD_L + 28) {
        st.x = ROAD_L + 28;
        st.vx = Math.abs(st.vx) * 0.35;
      } else if (st.x > ROAD_R - 28) {
        st.x = ROAD_R - 28;
        st.vx = -Math.abs(st.vx) * 0.35;
      }
      st.tilt = Math.max(-0.45, Math.min(0.45, st.vx / 480));

      // Leave caster wheel drift marks when drifting hard
      if (Math.abs(st.vx) > 120) {
        st.skids.push({ x: st.x - 10, y: H - 72, life: 0.55 });
        st.skids.push({ x: st.x + 10, y: H - 72, life: 0.55 });
      }
      for (let i = st.skids.length - 1; i >= 0; i--) {
        st.skids[i].y += st.speed * dt;
        st.skids[i].life -= dt;
        if (st.skids[i].life <= 0) st.skids.splice(i, 1);
      }

      st.scroll = (st.scroll + st.speed * dt) % 64;
      st.score += dt * (st.turbo > 0 ? 18 : 10);

      // Spawn obstacles & pickups
      st.spawnTimer -= dt;
      if (st.spawnTimer <= 0) {
        st.spawnTimer = Math.max(0.32, 0.72 - (RACE_SEC - st.timeLeft) * 0.01);
        const r = Math.random();
        const x = ROAD_L + 42 + Math.random() * (ROAD_R - ROAD_L - 84);
        let obj: RoadObj;
        if (r < 0.28) {
          obj = { id: st.nextId++, kind: 'coffee', x, y: -35, r: 24, vx: 0, emoji: '☕', label: 'SPILL' };
        } else if (r < 0.52) {
          obj = {
            id: st.nextId++,
            kind: 'boss',
            x,
            y: -38,
            r: 25,
            vx: (Math.random() > 0.5 ? 1 : -1) * (55 + Math.random() * 55),
            emoji: '🕶️',
            label: 'BOSS',
          };
        } else if (r < 0.68) {
          obj = { id: st.nextId++, kind: 'cable', x, y: -32, r: 22, vx: 0, emoji: '🔌', label: 'WIRE' };
        } else if (r < 0.87) {
          obj = { id: st.nextId++, kind: 'envelope', x, y: -32, r: 22, vx: 0, emoji: '💵', label: '+60' };
        } else {
          obj = { id: st.nextId++, kind: 'singara', x, y: -32, r: 23, vx: 0, emoji: '🥟', label: 'NITRO' };
        }
        st.objs.push(obj);
      }

      const playerY = H - 78;
      for (let i = st.objs.length - 1; i >= 0; i--) {
        const o = st.objs[i];
        o.y += st.speed * dt;
        o.x += o.vx * dt;
        if (o.x < ROAD_L + 30 || o.x > ROAD_R - 30) o.vx = -o.vx;

        const dist = Math.hypot(o.x - st.x, o.y - playerY);
        const isGood = o.kind === 'envelope' || o.kind === 'singara';

        if (dist < o.r + 22) {
          if (isGood) {
            if (o.kind === 'singara') {
              st.score += 90;
              st.turbo = 3.2;
              setTurboActive(true);
              setPopup('🔥 SINGARA NITRO TURBO!! +90 PTS!');
              soundEngine.playClip('yay_cheer', 0.7, 0);
            } else {
              st.score += 60;
              setPopup('💵 স্যালারি খাম কুড়িয়েছিস! +60 PTS!');
              soundEngine.playClip('ding', 0.8, 0);
            }
            st.objs.splice(i, 1);
            continue;
          } else if (st.invuln <= 0) {
            if (st.turbo > 0) {
              // Turbo smashes through!
              st.score += 45;
              st.shake = 5;
              setPopup('💥 TURBO SMASH! বস সাইডে ছিটকে গেছে! +45 PTS!');
              soundEngine.playClip('boing', 0.8, 0);
              st.objs.splice(i, 1);
              continue;
            }
            st.lives -= 1;
            st.invuln = 1.15;
            st.shake = 10;
            setLives(st.lives);
            setPopup('💥 ধাক্কা লেগে চেয়ার উল্টে গেছে! সাবধান!');
            soundEngine.playClip('vine_boom', 0.85, 0);
            st.objs.splice(i, 1);
            if (st.lives <= 0) {
              finishGame();
              return;
            }
            continue;
          }
        } else if (!isGood && !o.nearMissed && o.y > playerY + 12 && Math.abs(o.x - st.x) < 62) {
          o.nearMissed = true;
          st.drifts += 1;
          st.score += 35;
          setPopup(`⚡ NEAR-MISS DRIFT! +35 PTS (x${st.drifts})`);
          soundEngine.playClip('bubble_pop', 0.7, 0);
        }

        if (o.y > H + 50) st.objs.splice(i, 1);
      }

      uiTick += dt;
      if (uiTick >= 0.12) {
        uiTick = 0;
        setScore(Math.round(st.score));
        setTimeLeft(Math.ceil(st.timeLeft));
      }

      // Draw
      const cvs = canvasRef.current;
      const ctx = cvs?.getContext('2d');
      if (cvs && ctx) {
        ctx.save();
        if (st.shake > 0) {
          ctx.translate((Math.random() - 0.5) * st.shake * 2, (Math.random() - 0.5) * st.shake * 2);
        }

        // Side cubicle walls
        ctx.fillStyle = '#1E1B4B';
        ctx.fillRect(0, 0, W, H);

        // Office Corridor Floor
        ctx.fillStyle = st.turbo > 0 ? '#FEF3C7' : '#F4F4F5';
        ctx.fillRect(ROAD_L, 0, ROAD_R - ROAD_L, H);

        // Animated corridor tiles & lane lines
        ctx.strokeStyle = '#D4D4D8';
        ctx.lineWidth = 2;
        for (let y = -64 + st.scroll; y < H; y += 64) {
          ctx.beginPath();
          ctx.moveTo(ROAD_L, y);
          ctx.lineTo(ROAD_R, y);
          ctx.stroke();
        }
        ctx.strokeStyle = '#18181B';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(ROAD_L, 0);
        ctx.lineTo(ROAD_L, H);
        ctx.moveTo(ROAD_R, 0);
        ctx.lineTo(ROAD_R, H);
        ctx.stroke();

        // Side cubicle decorations
        for (let y = -64 + st.scroll; y < H + 64; y += 128) {
          ctx.fillStyle = '#312E81';
          ctx.fillRect(16, y, 76, 86);
          ctx.fillRect(ROAD_R + 18, y + 32, 76, 86);
          ctx.fillStyle = '#FFC93C';
          ctx.fillRect(26, y + 14, 24, 14);
          ctx.fillRect(ROAD_R + 28, y + 46, 24, 14);
        }

        // Drift skid marks
        for (const sk of st.skids) {
          ctx.fillStyle = `rgba(24,24,27,${Math.max(0, sk.life * 0.45)})`;
          ctx.beginPath();
          ctx.arc(sk.x, sk.y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Objects
        for (const o of st.objs) {
          const isGood = o.kind === 'envelope' || o.kind === 'singara';
          ctx.fillStyle = isGood ? '#B8EA14' : o.kind === 'boss' ? '#FF5A36' : '#FCA5A5';
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.font = '22px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(o.emoji, o.x, o.y - 1);

          ctx.fillStyle = '#18181B';
          ctx.font = 'bold 9px "JetBrains Mono", monospace';
          ctx.fillText(o.label, o.x, o.y + o.r + 10);
        }

        // Player Swivel-Chair Racer
        if (st.invuln <= 0 || Math.floor(now / 80) % 2 === 0) {
          ctx.save();
          ctx.translate(st.x, playerY);
          ctx.rotate(st.tilt);

          // Turbo flame
          if (st.turbo > 0) {
            ctx.fillStyle = '#FF5A36';
            ctx.beginPath();
            ctx.moveTo(-12, 22);
            ctx.lineTo(12, 22);
            ctx.lineTo(0, 48 + Math.random() * 14);
            ctx.closePath();
            ctx.fill();
          }

          // Chair base casters
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-22, -16);
          ctx.lineTo(22, 16);
          ctx.moveTo(22, -16);
          ctx.lineTo(-22, 16);
          ctx.stroke();

          // Seat cushion
          ctx.fillStyle = st.turbo > 0 ? '#FF5A36' : '#FFC93C';
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-22, -22, 44, 44, 14);
          ctx.fill();
          ctx.stroke();

          ctx.font = '24px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🪑', 0, 1);
          ctx.restore();
        }

        ctx.restore();
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [phase, finishGame]);

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerXRef.current = ((e.clientX - rect.left) / rect.width) * W;
  };

  if (phase === 'ended') {
    const survived = lives > 0;
    return (
      <main className="w-full max-w-3xl mx-auto px-4 py-4 flex-1 flex items-center justify-center">
        <MiniGameResultCard
          gameTitle="CHAIR-DRIFT: অফিসে চাকা-রেস!"
          headline={survived ? 'Fast & Furious: Banani Drift King!' : 'Swivel Chair Wheel Broke!'}
          roastQuote={
            survived
              ? `${score} PTS! অফিসের করিডোরে এমন চাকা-ড্রিফট মারলি যে ছোট সাহেবের সানগ্লাস উড়ে গেছে!`
              : `করিডোরে কফির ওপর স্লিপ করে চেয়ারের চাকা খুলে গেছে! মোট স্কোর ${score} PTS!`
          }
          boss={host}
          bossExpression={survived ? 'mic_drop_cool' : 'laughing'}
          scoreLabel="DRIFT SCORE"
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
            <Timer className="w-3.5 h-3.5" />
            <span>{timeLeft}s</span>
          </span>
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white text-[#E11D48] border-2 border-[#18181B]">
            {Array.from({ length: 3 }, (_, i) => (
              <Heart key={i} className={`w-3.5 h-3.5 ${i < lives ? 'fill-[#E11D48]' : 'opacity-25'}`} />
            ))}
          </span>
          {turboActive && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FF5A36] text-white border-2 border-[#18181B] animate-pulse">
              <Flame className="w-3.5 h-3.5" />
              <span>NITRO!</span>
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
              src={host.expressions.checking_watch}
              alt={host.satireName}
              draggable={false}
              className="w-28 h-28 mx-auto object-contain"
            />
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#4F46E5] text-white font-mono text-[11px] font-black">
                <span>HALLWAY SWIVEL-CHAIR RACER · 35S</span>
              </span>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-[#18181B]">
                Chair-Drift: অফিসে চাকা-রেস!
              </h1>
              <p className="text-sm text-[#3F3F46] max-w-lg mx-auto">
                চাকাওয়ালা অফিস চেয়ারে বসে করিডোরে রেস! কফির দাগ, তার আর বসদের কাছ ঘেঁষে{' '}
                <b>Near-Miss Drift</b> মারো, 💵 স্যালারি খাম আর 🥟 <b>Singara Nitro</b> ধরে ঝড়ের গতিতে ছুটো!
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn px-8 py-3 rounded-2xl bg-[#4F46E5] hover:bg-[#4338CA] text-white font-display font-black text-base cursor-pointer"
            >
              Start Hallway Drift!
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#18181B] text-white text-xs sm:text-sm font-display font-bold">
              <span>{popup}</span>
              <span className="font-mono text-[11px] text-[#B8EA14] shrink-0">← → / DRAG</span>
            </div>
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              onPointerDown={handlePointer}
              onPointerMove={(e) => {
                if (e.buttons > 0 || e.pointerType === 'touch') handlePointer(e);
              }}
              onPointerUp={() => {
                pointerXRef.current = null;
              }}
              onPointerLeave={() => {
                pointerXRef.current = null;
              }}
              style={{ touchAction: 'none' }}
              className="w-full aspect-[72/43] rounded-2xl border-[2.5px] border-[#18181B] cursor-ew-resize block"
            />
          </>
        )}
      </div>
    </main>
  );
}
