import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bug, ShieldAlert, Timer } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';
import type { MiniGameProps } from './types';

const W = 740;
const H = 430;
const GAME_SEC = 30;
const MAX_VIRUS_WINDOWS = 10;

interface PopupWin {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  title: string;
  body: string;
  isSafe: boolean;
  life: number; // safe windows auto-fade after 3.2s
}

const BAD_POPUPS = [
  { title: 'ADOBE CRACK EXPIRED!', body: 'Pay ৳99,999 in 3 sec!' },
  { title: 'HOT SINGARA 2KM AWAY', body: 'Click Here Free Chutney!' },
  { title: 'CLIENT VOICE NOTE (9m)', body: '“Bhai 1ta choto change…”' },
  { title: 'WIN IPHONE 29 PRO!', body: 'You are 999th Designer!' },
  { title: 'RAM 99.9% FULL!!', body: 'Download More RAM.exe' },
  { title: 'FONT MISSING ERROR', body: 'Replacing with Comic Sans!' },
];

export function PopupBhootGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: MiniGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_SEC);
  const [virusCount, setVirusCount] = useState(0);
  const [closedCount, setClosedCount] = useState(0);
  const [status, setStatus] = useState('লাল পপ-আপের ✕ মেরে উড়িয়ে দাও—সবুজ SAVE উইন্ডোতে হাত দিও না!');
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'ended',
    wins: [] as PopupWin[],
    sparks: [] as { x: number; y: number; vx: number; vy: number; life: number; color: string }[],
    score: 0,
    closed: 0,
    timeLeft: GAME_SEC,
    spawnTimer: 0.25,
    nextId: 1,
    shake: 0,
    crashed: false,
  });

  const host = CHARACTERS[2];

  const finishGame = useCallback(
    (crashed: boolean) => {
      const st = stRef.current;
      if (st.phase === 'ended') return;
      st.phase = 'ended';
      st.crashed = crashed;
      soundEngine.stopAllSfx();
      const total = Math.max(0, st.score + (crashed ? 0 : 120));
      setScore(total);
      setIsNewBest(total > bestScore);
      const xp = Math.max(40, Math.round(total * 0.36));
      const pts = Math.max(15, Math.round(total / 5));
      const summary = onComplete(total, xp, pts);
      setReward(summary);
      setPhase('ended');
      soundEngine.playClip(!crashed ? 'yay_cheer' : 'sad_fail', 0.9, 0);
    },
    [bestScore, onComplete]
  );

  useEffect(() => {
    return () => soundEngine.stopAllSfx();
  }, []);

  const startGame = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    stRef.current = {
      phase: 'playing',
      wins: [],
      sparks: [],
      score: 0,
      closed: 0,
      timeLeft: GAME_SEC,
      spawnTimer: 0.15,
      nextId: 1,
      shake: 0,
      crashed: false,
    };
    setScore(0);
    setTimeLeft(GAME_SEC);
    setVirusCount(0);
    setClosedCount(0);
    setStatus('লাল ভুয়া অ্যাড পপ-আপের ✕ বা বডিতে ক্লিক করো! সবুজ SAVE উইন্ডো ক্লিক করলে জরিমানা!');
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
        finishGame(false);
        return;
      }

      st.spawnTimer -= dt;
      if (st.spawnTimer <= 0) {
        st.spawnTimer = Math.max(0.42, 0.92 - (GAME_SEC - st.timeLeft) * 0.017);
        const isSafe = Math.random() < 0.17;
        const w = 186;
        const h = 84;
        const x = 18 + Math.random() * (W - w - 36);
        const y = 34 + Math.random() * (H - h - 54);
        const spd = 45 + Math.random() * 85;
        const ang = Math.random() * Math.PI * 2;
        const tpl = BAD_POPUPS[Math.floor(Math.random() * BAD_POPUPS.length)];
        st.wins.push({
          id: st.nextId++,
          x,
          y,
          w,
          h,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          title: isSafe ? 'SAVING FINAL.PSD' : tpl.title,
          body: isSafe ? 'DO NOT CLOSE! (SAFE)' : tpl.body,
          isSafe,
          life: isSafe ? 3.3 : 99,
        });
      }

      let activeBad = 0;
      for (let i = st.wins.length - 1; i >= 0; i--) {
        const win = st.wins[i];
        win.x += win.vx * dt;
        win.y += win.vy * dt;
        if (win.x < 8) {
          win.x = 8;
          win.vx = Math.abs(win.vx);
        } else if (win.x + win.w > W - 8) {
          win.x = W - 8 - win.w;
          win.vx = -Math.abs(win.vx);
        }
        if (win.y < 32) {
          win.y = 32;
          win.vy = Math.abs(win.vy);
        } else if (win.y + win.h > H - 10) {
          win.y = H - 10 - win.h;
          win.vy = -Math.abs(win.vy);
        }
        if (win.isSafe) {
          win.life -= dt;
          if (win.life <= 0) {
            st.wins.splice(i, 1);
            continue;
          }
        } else {
          activeBad += 1;
        }
      }

      if (activeBad >= MAX_VIRUS_WINDOWS) {
        finishGame(true);
        return;
      }

      for (let i = st.sparks.length - 1; i >= 0; i--) {
        const sp = st.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) st.sparks.splice(i, 1);
      }
      if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 28);

      uiTick += dt;
      if (uiTick >= 0.1) {
        uiTick = 0;
        setTimeLeft(Math.ceil(st.timeLeft));
        setVirusCount(activeBad);
      }

      // Render Fake Retro OS Desktop
      const cvs = canvasRef.current;
      const ctx = cvs?.getContext('2d');
      if (cvs && ctx) {
        ctx.save();
        if (st.shake > 0) {
          ctx.translate((Math.random() - 0.5) * st.shake * 2, (Math.random() - 0.5) * st.shake * 2);
        }

        // Classic teal/indigo desktop wallpaper
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 0, W, H);

        // Top OS menu bar
        ctx.fillStyle = '#18181B';
        ctx.fillRect(0, 0, W, 28);
        ctx.fillStyle = '#B8EA14';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText('V&C OS 98 · EXPORTING_FINAL_v99.MP4', 12, 18);
        ctx.fillStyle = activeBad >= 7 ? '#EF4444' : '#FFC93C';
        ctx.textAlign = 'right';
        ctx.fillText(`POP-UP OVERLOAD: ${activeBad}/${MAX_VIRUS_WINDOWS}`, W - 12, 18);

        // Render Pop-Up Windows
        for (const win of st.wins) {
          // Drop shadow
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.fillRect(win.x + 5, win.y + 5, win.w, win.h);

          // Window body
          ctx.fillStyle = win.isSafe ? '#DCFCE7' : '#FFFBF2';
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 2.5;
          ctx.fillRect(win.x, win.y, win.w, win.h);
          ctx.strokeRect(win.x, win.y, win.w, win.h);

          // Title bar
          ctx.fillStyle = win.isSafe ? '#16A34A' : '#E11D48';
          ctx.fillRect(win.x + 1, win.y + 1, win.w - 2, 24);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText(win.title.slice(0, 21), win.x + 7, win.y + 16);

          // Red/White X close box top-right
          if (!win.isSafe) {
            ctx.fillStyle = '#FFC93C';
            ctx.fillRect(win.x + win.w - 24, win.y + 3, 20, 19);
            ctx.strokeStyle = '#18181B';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(win.x + win.w - 24, win.y + 3, 20, 19);
            ctx.fillStyle = '#18181B';
            ctx.font = 'bold 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('✕', win.x + win.w - 14, win.y + 17);
          }

          // Body text
          ctx.fillStyle = '#18181B';
          ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(win.body, win.x + win.w / 2, win.y + 56);
        }

        // Particles
        for (const sp of st.sparks) {
          ctx.globalAlpha = Math.max(0, sp.life * 2);
          ctx.fillStyle = sp.color;
          ctx.fillRect(sp.x, sp.y, 6, 6);
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [phase, finishGame]);

  const handleCanvasDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stRef.current;
    if (st.phase !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;

    // Check top-most window first
    for (let i = st.wins.length - 1; i >= 0; i--) {
      const w = st.wins[i];
      if (px >= w.x && px <= w.x + w.w && py >= w.y && py <= w.y + w.h) {
        if (w.isSafe) {
          st.score = Math.max(0, st.score - 50);
          st.shake = 9;
          setScore(st.score);
          setStatus('😱 হায়! আসল FINAL.PSD সেভ উইন্ডো কেটে দিয়েছিস! (-50 PTS)');
          soundEngine.playClip('vine_boom', 0.85, 0);
          st.wins.splice(i, 1);
          return;
        }
        const hitXBtn = px >= w.x + w.w - 28 && py <= w.y + 28;
        const pts = hitXBtn ? 45 : 25;
        st.score += pts;
        st.closed += 1;
        setScore(st.score);
        setClosedCount(st.closed);
        setStatus(hitXBtn ? `🎯 ✕ স্নাইপ শট!! +${pts} PTS!` : `💥 পপ-আপ ভূত উড়েছে! +${pts} PTS!`);
        soundEngine.playClip(hitXBtn ? 'ding' : 'slap', 0.8, 0);

        for (let k = 0; k < 12; k++) {
          st.sparks.push({
            x: px,
            y: py,
            vx: (Math.random() - 0.5) * 260,
            vy: (Math.random() - 0.5) * 260,
            life: 0.45,
            color: hitXBtn ? '#B8EA14' : '#FFC93C',
          });
        }
        st.wins.splice(i, 1);
        return;
      }
    }
  };

  if (phase === 'ended') {
    const won = !stRef.current.crashed;
    return (
      <main className="w-full max-w-3xl mx-auto px-4 py-4 flex-1 flex items-center justify-center">
        <MiniGameResultCard
          gameTitle="POP-UP BHOOT: ভুয়া অ্যাড শুটার!"
          headline={won ? 'Export Saved! Zero Viruses!' : 'BLUE SCREEN OF DEATH!!'}
          roastQuote={
            won
              ? `${closedCount}টা ক্র্যাকড-সফটওয়্যার পপ-আপ ধ্বংস করে ফাইনাল ভিডিও এক্সপোর্ট বাঁচিয়েছিস (${score} PTS)!`
              : `১০টা ভুয়া অ্যাড একসাথে ঢুকে অফিসের পিসি ক্র্যাশ হয়ে গেছে! মেজো সাহেব ফায়ার হচ্ছে (${score} PTS)!`
          }
          boss={host}
          bossExpression={won ? 'mic_drop_cool' : 'funny_angry'}
          scoreLabel="SWAT SCORE"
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
          <span
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border-2 border-[#18181B] ${
              virusCount >= 7 ? 'bg-[#EF4444] text-white animate-pulse' : 'bg-white text-[#E11D48]'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>VIRUS: {virusCount}/{MAX_VIRUS_WINDOWS}</span>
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
              src={host.expressions.funny_angry}
              alt={host.satireName}
              draggable={false}
              className="w-28 h-28 mx-auto object-contain"
            />
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#E11D48] text-white font-mono text-[11px] font-black">
                <Bug className="w-3.5 h-3.5" />
                <span>CRACKED-PC POP-UP SHOOTER · 30S</span>
              </span>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-[#18181B]">
                Pop-Up Bhoot: ভুয়া অ্যাড শুটার!
              </h1>
              <p className="text-sm text-[#3F3F46] max-w-lg mx-auto">
                অফিসের ক্র্যাকড পিসিতে উড়ন্ত লাল <b>ভুয়া অ্যাড পপ-আপ</b> ঝড়ের গতিতে ক্লিক করে
                উড়িয়ে দাও! হলুদ <b>✕</b> বাটনে স্নাইপ করলে ডাবল পয়েন্ট—তবে সবুজ <b>SAVING FINAL.PSD</b>{' '}
                উইন্ডোতে ভুলেও ক্লিক কোরো না!
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn px-8 py-3 rounded-2xl bg-[#E11D48] hover:bg-[#BE123C] text-white font-display font-black text-base cursor-pointer"
            >
              Defend The Export!
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#18181B] text-white text-xs sm:text-sm font-display font-bold">
              <span>{status}</span>
              <span className="font-mono text-[11px] text-[#FFC93C] shrink-0">SNIPE ✕ = +45</span>
            </div>
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              onPointerDown={handleCanvasDown}
              style={{ touchAction: 'none' }}
              className="w-full aspect-[74/43] rounded-2xl border-[2.5px] border-[#18181B] cursor-crosshair block"
            />
          </>
        )}
      </div>
    </main>
  );
}
