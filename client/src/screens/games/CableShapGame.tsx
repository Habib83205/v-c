import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Cable, Wifi } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';
import type { MiniGameProps } from './types';

const COLS = 22;
const ROWS = 14;
const CELL = 32;
const W = COLS * CELL;
const H = ROWS * CELL;

type Dir = 'U' | 'D' | 'L' | 'R';
interface Pt {
  x: number;
  y: number;
}

export function CableShapGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: MiniGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [score, setScore] = useState(0);
  const [plugged, setPlugged] = useState(0);
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const stRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'ended',
    snake: [] as Pt[],
    dir: 'R' as Dir,
    queue: [] as Dir[],
    food: { x: 15, y: 7, bonus: false },
    spills: [] as { x: number; y: number; ttl: number }[],
    score: 0,
    plugged: 0,
    stepAccum: 0,
  });

  const host = CHARACTERS[3];

  const randomFreeCell = (snake: Pt[], spills: { x: number; y: number }[], avoid?: Pt): Pt => {
    for (let tries = 0; tries < 200; tries++) {
      const x = Math.floor(Math.random() * COLS);
      const y = Math.floor(Math.random() * ROWS);
      const hitSnake = snake.some((s) => s.x === x && s.y === y);
      const hitSpill = spills.some((s) => s.x === x && s.y === y);
      const hitAvoid = avoid && avoid.x === x && avoid.y === y;
      if (!hitSnake && !hitSpill && !hitAvoid) return { x, y };
    }
    return { x: 1, y: 1 };
  };

  const finishGame = useCallback(() => {
    const st = stRef.current;
    if (st.phase === 'ended') return;
    st.phase = 'ended';
    soundEngine.stopAllSfx();
    const total = st.score;
    setIsNewBest(total > bestScore);
    const xp = Math.max(35, Math.round(total * 0.36));
    const pts = Math.max(12, Math.round(total / 5));
    const summary = onComplete(total, xp, pts);
    setReward(summary);
    setPhase('ended');
    soundEngine.playClip(st.plugged >= 12 ? 'yay_cheer' : 'sad_fail', 0.88, 0);
  }, [bestScore, onComplete]);

  useEffect(() => {
    return () => soundEngine.stopAllSfx();
  }, []);

  const pushDir = useCallback((next: Dir) => {
    const st = stRef.current;
    if (st.phase !== 'playing') return;
    const last = st.queue.length > 0 ? st.queue[st.queue.length - 1] : st.dir;
    const opp =
      (last === 'U' && next === 'D') ||
      (last === 'D' && next === 'U') ||
      (last === 'L' && next === 'R') ||
      (last === 'R' && next === 'L');
    if (!opp && last !== next && st.queue.length < 2) {
      st.queue.push(next);
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (stRef.current.phase !== 'playing') return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        pushDir('U');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        pushDir('D');
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        pushDir('L');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        pushDir('R');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pushDir]);

  const startGame = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    const initSnake: Pt[] = [
      { x: 6, y: 7 },
      { x: 5, y: 7 },
      { x: 4, y: 7 },
      { x: 3, y: 7 },
    ];
    stRef.current = {
      phase: 'playing',
      snake: initSnake,
      dir: 'R',
      queue: [],
      food: { ...randomFreeCell(initSnake, []), bonus: false },
      spills: [],
      score: 0,
      plugged: 0,
      stepAccum: 0,
    };
    setScore(0);
    setPlugged(0);
    setReward(null);
    setIsNewBest(false);
    setPhase('playing');
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stRef.current;
      if (st.phase !== 'playing') return;

      const stepTime = Math.max(0.072, 0.145 - st.plugged * 0.003);
      st.stepAccum += dt;

      if (st.stepAccum >= stepTime) {
        st.stepAccum -= stepTime;
        if (st.queue.length > 0) {
          st.dir = st.queue.shift()!;
        }

        const head = st.snake[0];
        const nx = head.x + (st.dir === 'R' ? 1 : st.dir === 'L' ? -1 : 0);
        const ny = head.y + (st.dir === 'D' ? 1 : st.dir === 'U' ? -1 : 0);

        // Wall, self, or spilled cha short-circuit check
        if (
          nx < 0 ||
          nx >= COLS ||
          ny < 0 ||
          ny >= ROWS ||
          st.snake.some((s) => s.x === nx && s.y === ny) ||
          st.spills.some((sp) => sp.x === nx && sp.y === ny)
        ) {
          finishGame();
          return;
        }

        st.snake.unshift({ x: nx, y: ny });

        // Decrement spills
        for (let i = st.spills.length - 1; i >= 0; i--) {
          st.spills[i].ttl -= 1;
          if (st.spills[i].ttl <= 0) st.spills.splice(i, 1);
        }

        if (nx === st.food.x && ny === st.food.y) {
          const pts = st.food.bonus ? 90 : 40;
          st.score += pts;
          st.plugged += 1;
          setScore(st.score);
          setPlugged(st.plugged);
          soundEngine.playClip(st.food.bonus ? 'yay_cheer' : 'ding', 0.8, 0);

          // Every 4 plugs, spawn a temporary coffee spill hazard!
          if (st.plugged % 4 === 0 && st.spills.length < 4) {
            const spot = randomFreeCell(st.snake, st.spills, { x: nx, y: ny });
            st.spills.push({ ...spot, ttl: 48 });
          }

          const nextCell = randomFreeCell(st.snake, st.spills);
          st.food = { ...nextCell, bonus: st.plugged % 5 === 4 };
        } else {
          st.snake.pop();
        }
      }

      // Draw circuit board
      const cvs = canvasRef.current;
      const ctx = cvs?.getContext('2d');
      if (cvs && ctx) {
        ctx.fillStyle = '#0B1120';
        ctx.fillRect(0, 0, W, H);

        // Grid dots
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        for (let gx = 0; gx < COLS; gx++) {
          for (let gy = 0; gy < ROWS; gy++) {
            ctx.fillRect(gx * CELL + CELL / 2 - 1, gy * CELL + CELL / 2 - 1, 2, 2);
          }
        }

        // Spilled Cha Hazards
        for (const sp of st.spills) {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
          ctx.strokeStyle = '#EF4444';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(sp.x * CELL + 3, sp.y * CELL + 3, CELL - 6, CELL - 6, 8);
          ctx.fill();
          ctx.stroke();
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('☕', sp.x * CELL + CELL / 2, sp.y * CELL + CELL / 2 + 1);
        }

        // Wi-Fi Router / Fiber Food
        ctx.fillStyle = st.food.bonus ? '#FFC93C' : '#B8EA14';
        ctx.strokeStyle = '#18181B';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(st.food.x * CELL + 3, st.food.y * CELL + 3, CELL - 6, CELL - 6, 9);
        ctx.fill();
        ctx.stroke();
        ctx.font = '18px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(st.food.bonus ? '⚡' : '📡', st.food.x * CELL + CELL / 2, st.food.y * CELL + CELL / 2 + 1);

        // Glowing Neon LAN Cable Snake
        for (let i = st.snake.length - 1; i >= 0; i--) {
          const seg = st.snake[i];
          const isHead = i === 0;
          ctx.fillStyle = isHead ? '#38BDF8' : i % 2 === 0 ? '#0284C7' : '#0EA5E9';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = isHead ? 2.5 : 1.5;
          ctx.beginPath();
          ctx.roundRect(
            seg.x * CELL + (isHead ? 2 : 4),
            seg.y * CELL + (isHead ? 2 : 4),
            CELL - (isHead ? 4 : 8),
            CELL - (isHead ? 4 : 8),
            isHead ? 9 : 7
          );
          ctx.fill();
          ctx.stroke();
          if (isHead) {
            ctx.font = '15px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🔌', seg.x * CELL + CELL / 2, seg.y * CELL + CELL / 2 + 1);
          }
        }
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [phase, finishGame]);

  if (phase === 'ended') {
    const won = plugged >= 10;
    return (
      <main className="w-full max-w-3xl mx-auto px-4 py-4 flex-1 flex items-center justify-center">
        <MiniGameResultCard
          gameTitle="CABLE-SHAP: ল্যান-তারের সাপ!"
          headline={won ? 'Fiber-Optic Studio Savior!' : 'LAN Cable Short-Circuited!'}
          roastQuote={
            won
              ? `${plugged}টা রাউটারে কানেকশন লাগিয়ে পুরো অফিসের ওয়াই-ফাই বাঁচিয়েছিস (${score} PTS)! আইটি টিম স্যালুট দিচ্ছে!`
              : `কফির মধ্যে ল্যান-তার ঢুকে পুরো এজেন্সির নেট চলে গেছে! মোট ${plugged} কানেকশন (${score} PTS)!`
          }
          boss={host}
          bossExpression={won ? 'mic_drop_cool' : 'shocked'}
          scoreLabel="CABLE SCORE"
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
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#18181B] text-[#38BDF8] border-2 border-[#18181B]">
            <Wifi className="w-3.5 h-3.5" />
            <span>ROUTERS: {plugged}</span>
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
              src={host.expressions.sarcastic_smirk}
              alt={host.satireName}
              draggable={false}
              className="w-28 h-28 mx-auto object-contain"
            />
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#0284C7] text-white font-mono text-[11px] font-black">
                <Cable className="w-3.5 h-3.5" />
                <span>NEON LAN-CABLE SNAKE · STUDIO CIRCUIT</span>
              </span>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-[#18181B]">
                Cable-Shap: ল্যান-তারের সাপ!
              </h1>
              <p className="text-sm text-[#3F3F46] max-w-lg mx-auto">
                অফিসের ওয়াই-ফাই পড়ে গেছে! নীল <b>LAN Cable</b> ঘুরিয়ে 📡 রাউটার আর ⚡ সুপার-ফাইবার
                প্লাগ-ইন করো—তবে দেয়াল, নিজের তার আর পড়ে থাকা ☕ কফি স্পিল থেকে সাবধান!
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn px-8 py-3 rounded-2xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-display font-black text-base cursor-pointer"
            >
              Plug In Cable!
            </button>
          </div>
        ) : (
          <>
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              onPointerDown={(e) => {
                swipeStartRef.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerUp={(e) => {
                if (!swipeStartRef.current) return;
                const dx = e.clientX - swipeStartRef.current.x;
                const dy = e.clientY - swipeStartRef.current.y;
                swipeStartRef.current = null;
                if (Math.hypot(dx, dy) < 18) return;
                if (Math.abs(dx) > Math.abs(dy)) pushDir(dx > 0 ? 'R' : 'L');
                else pushDir(dy > 0 ? 'D' : 'U');
              }}
              style={{ touchAction: 'none' }}
              className="w-full aspect-[22/14] rounded-2xl border-[2.5px] border-[#18181B] block"
            />
            {/* Compact Arcade D-Pad for mouse/mobile */}
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] font-bold text-[#52525B]">
                Use Arrow Keys / WASD / Swipe or D-Pad →
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => pushDir('L')}
                  className="p-2 rounded-xl bg-white border-2 border-[#18181B] hover:bg-[#FFC93C] cursor-pointer"
                  aria-label="Turn Left"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => pushDir('U')}
                  className="p-2 rounded-xl bg-white border-2 border-[#18181B] hover:bg-[#FFC93C] cursor-pointer"
                  aria-label="Turn Up"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => pushDir('D')}
                  className="p-2 rounded-xl bg-white border-2 border-[#18181B] hover:bg-[#FFC93C] cursor-pointer"
                  aria-label="Turn Down"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => pushDir('R')}
                  className="p-2 rounded-xl bg-white border-2 border-[#18181B] hover:bg-[#FFC93C] cursor-pointer"
                  aria-label="Turn Right"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
