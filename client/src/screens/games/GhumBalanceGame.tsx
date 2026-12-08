import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Coffee, Moon, Timer } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';
import type { MiniGameProps } from './types';

const W = 720;
const H = 390;
const MEETING_SEC = 30;
const FALL_ANGLE = 72; // degrees

const BORING_WORDS = [
  'SYNERGY...',
  'ECOSYSTEM...',
  'Q4 ROADMAP...',
  'ALIGNMENT...',
  'DELIVERABLES...',
  'BANDWIDTH...',
  'CIRCLE BACK...',
];

interface SleepBubble {
  x: number;
  y: number;
  vx: number;
  text: string;
}

export function GhumBalanceGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: MiniGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(MEETING_SEC);
  const [coffeeReady, setCoffeeReady] = useState(false);
  const [status, setStatus] = useState('বড় সাহেবের বোরিং মিটিং চলছে—মাথা সোজা রাখো, ঘুমিয়ে পোড়ো না!');
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const holdRef = useRef({ left: false, right: false });
  const stRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'ended',
    angle: 0, // -72 .. +72 deg
    angVel: 0,
    score: 0,
    timeLeft: MEETING_SEC,
    gustTimer: 1.4,
    coffeeTimer: 5.5,
    coffeeReady: false,
    bubbles: [] as SleepBubble[],
    fellAsleep: false,
  });

  const host = CHARACTERS[0];

  const finishGame = useCallback(
    (fellAsleep: boolean) => {
      const st = stRef.current;
      if (st.phase === 'ended') return;
      st.phase = 'ended';
      st.fellAsleep = fellAsleep;
      soundEngine.stopAllSfx();
      const total = Math.round(st.score + (fellAsleep ? 0 : 180));
      setScore(total);
      setIsNewBest(total > bestScore);
      const xp = Math.max(40, Math.round(total * 0.35));
      const pts = Math.max(15, Math.round(total / 5));
      const summary = onComplete(total, xp, pts);
      setReward(summary);
      setPhase('ended');
      soundEngine.playClip(!fellAsleep ? 'yay_cheer' : 'sad_fail', 0.9, 0);
    },
    [bestScore, onComplete]
  );

  useEffect(() => {
    return () => soundEngine.stopAllSfx();
  }, []);

  const sipCoffee = useCallback(() => {
    const st = stRef.current;
    if (st.phase !== 'playing' || !st.coffeeReady) return;
    st.coffeeReady = false;
    st.angle *= 0.12;
    st.angVel = 0;
    st.score += 85;
    setCoffeeReady(false);
    setScore(Math.round(st.score));
    setStatus('☕ ব্ল্যাক কফি শট!! চোখ একদম খোলা! (+85 PTS)');
    soundEngine.playClip('ding', 0.9, 0);
  }, []);

  useEffect(() => {
    const dn = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') holdRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') holdRef.current.right = true;
      if (e.code === 'Space' && stRef.current.phase === 'playing') {
        e.preventDefault();
        sipCoffee();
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
  }, [sipCoffee]);

  const startGame = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    holdRef.current = { left: false, right: false };
    stRef.current = {
      phase: 'playing',
      angle: 6,
      angVel: 14,
      score: 0,
      timeLeft: MEETING_SEC,
      gustTimer: 1.5,
      coffeeTimer: 5.5,
      coffeeReady: false,
      bubbles: [],
      fellAsleep: false,
    };
    setScore(0);
    setTimeLeft(MEETING_SEC);
    setCoffeeReady(false);
    setStatus('← → বা বাম/ডান বাটন চেপে মাথা সোজা রাখো! ব্ল্যাক কফি এলে SPACE চাপো!');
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

      // Gravity pulls nodding head further off balance!
      const elapsed = MEETING_SEC - st.timeLeft;
      const gravityStrength = 2.4 + elapsed * 0.055;
      st.angVel += st.angle * gravityStrength * dt;

      // Subtle random drowsy drift
      st.gustTimer -= dt;
      if (st.gustTimer <= 0) {
        st.gustTimer = Math.max(0.95, 1.9 - elapsed * 0.025);
        const dir = Math.random() > 0.5 ? 1 : -1;
        const push = (26 + elapsed * 0.9) * dir;
        st.angVel += push;
        const word = BORING_WORDS[Math.floor(Math.random() * BORING_WORDS.length)];
        st.bubbles.push({
          x: dir > 0 ? 40 : W - 40,
          y: 75 + Math.random() * 110,
          vx: dir * 130,
          text: word,
        });
      }

      // Coffee recharge
      if (!st.coffeeReady) {
        st.coffeeTimer -= dt;
        if (st.coffeeTimer <= 0) {
          st.coffeeReady = true;
          st.coffeeTimer = 6.5;
          setCoffeeReady(true);
          soundEngine.playClip('bubble_pop', 0.7, 0);
        }
      }

      // Player counter-balance torque
      if (holdRef.current.left) st.angVel -= 185 * dt;
      if (holdRef.current.right) st.angVel += 185 * dt;

      st.angVel *= Math.pow(0.32, dt);
      st.angle += st.angVel * dt;

      // Award points for staying centered in Awake Zone!
      const absA = Math.abs(st.angle);
      if (absA < 18) st.score += dt * 28;
      else if (absA < 38) st.score += dt * 15;
      else st.score += dt * 5;

      if (absA >= FALL_ANGLE) {
        finishGame(true);
        return;
      }

      for (let i = st.bubbles.length - 1; i >= 0; i--) {
        st.bubbles[i].x += st.bubbles[i].vx * dt;
        if (st.bubbles[i].x < -160 || st.bubbles[i].x > W + 160) st.bubbles.splice(i, 1);
      }

      uiTick += dt;
      if (uiTick >= 0.12) {
        uiTick = 0;
        setScore(Math.round(st.score));
        setTimeLeft(Math.ceil(st.timeLeft));
      }

      // Render Conference Room & Nodding Designer!
      const cvs = canvasRef.current;
      const ctx = cvs?.getContext('2d');
      if (cvs && ctx) {
        ctx.fillStyle = absA > 46 ? '#3B0764' : '#1E1B4B';
        ctx.fillRect(0, 0, W, H);

        // Meeting whiteboard background
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(110, 26, W - 220, 120);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('3-HOUR STRATEGY MEETING · SLIDE 94 / 180', W / 2, 52);

        // Floating boring buzzword bubbles
        for (const b of st.bubbles) {
          ctx.fillStyle = 'rgba(255,201,60,0.92)';
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(b.x - 66, b.y - 16, 132, 32, 16);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#18181B';
          ctx.font = 'bold 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(b.text, b.x, b.y + 4);
        }

        // Balance Arc Meter
        const pivotX = W / 2;
        const pivotY = H - 72;
        const arcR = 165;
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        // Red danger zone
        ctx.strokeStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, arcR, -Math.PI / 2 - 1.25, -Math.PI / 2 + 1.25);
        ctx.stroke();
        // Green awake center zone
        ctx.strokeStyle = '#B8EA14';
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, arcR, -Math.PI / 2 - 0.36, -Math.PI / 2 + 0.36);
        ctx.stroke();

        // Shoulders & Conference Table
        ctx.fillStyle = '#312E81';
        ctx.strokeStyle = '#18181B';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(pivotX - 68, pivotY - 12, 136, 75, 24);
        ctx.fill();
        ctx.stroke();

        // Pivoting Neck & Cartoon Head!
        ctx.save();
        ctx.translate(pivotX, pivotY);
        ctx.rotate((st.angle * Math.PI) / 180);

        // Neck
        ctx.fillStyle = '#FDBA74';
        ctx.fillRect(-13, -55, 26, 55);

        // Head
        ctx.fillStyle = '#FED7AA';
        ctx.strokeStyle = '#18181B';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, -108, 56, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Hair
        ctx.fillStyle = '#18181B';
        ctx.beginPath();
        ctx.arc(0, -122, 54, Math.PI, Math.PI * 2);
        ctx.fill();

        // Droopy eyes based on tilt!
        const droop = Math.min(1, absA / 55);
        const eyeH = Math.max(2, 12 * (1 - droop));
        ctx.fillStyle = '#18181B';
        ctx.beginPath();
        ctx.ellipse(-18, -106, 7, eyeH, 0, 0, Math.PI * 2);
        ctx.ellipse(18, -106, 7, eyeH, 0, 0, Math.PI * 2);
        ctx.fill();

        // Mouth (yawn when sleepy!)
        ctx.beginPath();
        if (absA > 40) {
          ctx.ellipse(0, -78, 12, 14, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 3;
          ctx.arc(0, -86, 12, 0.2, Math.PI - 0.2);
          ctx.stroke();
        }

        // Sleep Zzz warning!
        if (absA > 38) {
          ctx.fillStyle = '#38BDF8';
          ctx.font = 'bold 20px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('Zzz...', 56, -152);
        }
        ctx.restore();

        // Table front edge
        ctx.fillStyle = '#78350F';
        ctx.fillRect(0, H - 36, W, 36);
        ctx.fillStyle = '#FFC93C';
        ctx.fillRect(0, H - 36, W, 4);
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [phase, finishGame]);

  if (phase === 'ended') {
    const won = !stRef.current.fellAsleep;
    return (
      <main className="w-full max-w-3xl mx-auto px-4 py-4 flex-1 flex items-center justify-center">
        <MiniGameResultCard
          gameTitle="GHUM-BALANCE: মিটিংয়ে ঘুম সামলাও!"
          headline={won ? 'Survived the 3-Hour Synergy Meeting!' : 'Caught Snoring on Zoom & Table!'}
          roastQuote={
            won
              ? `পুরো ৩০ সেকেন্ড চোখ খুলে মাথা নেড়ে বড় সাহেবকে বোকা বানিয়েছিস (${score} PTS)! প্রো মিটিং অভিনেতা!`
              : `মিটিংয়ের মাঝেই টেবিলে মাথা ঠুকে নাক ডাকা শুরু করে দিয়েছিস (${score} PTS)! বড় সাহেব ভিডিও তুলে নিয়েছে!`
          }
          boss={host}
          bossExpression={won ? 'clapping_sarcastic' : 'laughing'}
          scoreLabel="AWAKE SCORE"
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
          <span className="px-3 py-1.5 rounded-xl bg-[#B8EA14] text-[#18181B] border-2 border-[#18181B]">
            {score} PTS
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
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#6D28D9] text-white font-mono text-[11px] font-black">
                <Moon className="w-3.5 h-3.5" />
                <span>PHYSICS HEAD-NOD BALANCER · 30S</span>
              </span>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-[#18181B]">
                Ghum-Balance: মিটিংয়ে ঘুম সামলাও!
              </h1>
              <p className="text-sm text-[#3F3F46] max-w-lg mx-auto">
                ৩ ঘণ্টার বোরিং স্ট্র্যাটেজি মিটিংয়ে চোখ বুজে আসছে! বাম-ডান ব্যালেন্স করে মাথা{' '}
                <b>সবুজ Awake Zone</b>-এ ধরে রাখো—আর ☕ <b>Black Coffee</b> রেডি হলেই চাপ দাও!
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn px-8 py-3 rounded-2xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-display font-black text-base cursor-pointer"
            >
              Stay Awake!
            </button>
          </div>
        ) : (
          <>
            <div className="px-3 py-2 rounded-xl bg-[#18181B] text-white text-xs sm:text-sm font-display font-bold text-center">
              {status}
            </div>
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              className="w-full aspect-[72/39] rounded-2xl border-[2.5px] border-[#18181B] block"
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
                ← LEAN LEFT (A)
              </button>
              <button
                type="button"
                disabled={!coffeeReady}
                onClick={sipCoffee}
                className={`brutal-btn py-3 rounded-2xl inline-flex items-center justify-center gap-1.5 font-display font-black text-sm cursor-pointer transition-all ${
                  coffeeReady
                    ? 'bg-[#B8EA14] text-[#18181B] animate-bounce'
                    : 'bg-[#E4E4E7] text-[#71717A] opacity-60 cursor-not-allowed'
                }`}
              >
                <Coffee className="w-4 h-4" />
                <span>{coffeeReady ? 'SIP COFFEE!' : 'BREWING...'}</span>
              </button>
              <button
                type="button"
                onPointerDown={() => (holdRef.current.right = true)}
                onPointerUp={() => (holdRef.current.right = false)}
                onPointerLeave={() => (holdRef.current.right = false)}
                style={{ touchAction: 'none' }}
                className="brutal-btn py-3 rounded-2xl bg-white active:bg-[#FFC93C] text-[#18181B] font-display font-black text-sm cursor-pointer select-none"
              >
                LEAN RIGHT (D) →
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
