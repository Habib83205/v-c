import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Music, Timer } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';
import type { MiniGameProps } from './types';

const W = 720;
const H = 380;
const HIT_Y = 318;
const JAM_SEC = 32;

const LANES = [
  { key: 'd', label: 'D', color: '#FF5A36', tag: 'CTRL' },
  { key: 'f', label: 'F', color: '#FFC93C', tag: 'SHIFT' },
  { key: 'j', label: 'J', color: '#2EC4B6', tag: 'ALT' },
  { key: 'k', label: 'K', color: '#A855F7', tag: 'ENTER' },
];

interface BeatNote {
  id: number;
  lane: number;
  y: number;
  hit: boolean;
}

export function KeyboardDholGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: MiniGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(JAM_SEC);
  const [judge, setJudge] = useState<{ text: string; color: string } | null>(null);
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'ended',
    notes: [] as BeatNote[],
    laneFlash: [0, 0, 0, 0],
    score: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    timeLeft: JAM_SEC,
    spawnTimer: 0.35,
    nextId: 1,
    fakeWorkPct: 12,
  });

  const host = CHARACTERS[2];

  const finishGame = useCallback(() => {
    const st = stRef.current;
    if (st.phase === 'ended') return;
    st.phase = 'ended';
    soundEngine.stopAllSfx();
    const total = st.score;
    setIsNewBest(total > bestScore);
    const xp = Math.max(40, Math.round(total * 0.25));
    const pts = Math.max(15, Math.round(total / 7));
    const summary = onComplete(total, xp, pts);
    setReward(summary);
    setPhase('ended');
    soundEngine.playClip(st.hits >= 25 ? 'yay_cheer' : 'ding', 0.9, 0);
  }, [bestScore, onComplete]);

  useEffect(() => {
    return () => soundEngine.stopAllSfx();
  }, []);

  const hitLane = useCallback((laneIdx: number) => {
    const st = stRef.current;
    if (st.phase !== 'playing') return;
    st.laneFlash[laneIdx] = 0.22;

    // Find closest unhit note in this lane near HIT_Y
    let bestIdx = -1;
    let bestDist = 999;
    for (let i = 0; i < st.notes.length; i++) {
      const n = st.notes[i];
      if (n.lane === laneIdx && !n.hit) {
        const d = Math.abs(n.y - HIT_Y);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
    }

    if (bestIdx !== -1 && bestDist <= 56) {
      st.notes[bestIdx].hit = true;
      st.notes.splice(bestIdx, 1);
      st.combo += 1;
      st.hits += 1;
      st.maxCombo = Math.max(st.maxCombo, st.combo);
      st.fakeWorkPct = Math.min(100, st.fakeWorkPct + 4);
      const mult = Math.min(4, 1 + Math.floor(st.combo / 8));
      const isPerfect = bestDist <= 24;
      const gain = (isPerfect ? 45 : 25) * mult;
      st.score += gain;
      setScore(st.score);
      setCombo(st.combo);
      setJudge({
        text: isPerfect ? `🔥 PERFECT! +${gain}` : `✨ GREAT! +${gain}`,
        color: isPerfect ? '#B8EA14' : '#FFC93C',
      });
      soundEngine.playClip(isPerfect ? 'ding' : 'pop_click', 0.72, 0);
    } else {
      st.combo = 0;
      st.fakeWorkPct = Math.max(0, st.fakeWorkPct - 6);
      setCombo(0);
      setJudge({ text: '💨 খালি কীবোর্ড টিপছিস!', color: '#EF4444' });
      soundEngine.playClip('boing', 0.5, 0);
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (stRef.current.phase !== 'playing' || e.repeat) return;
      const k = e.key.toLowerCase();
      const idx = LANES.findIndex((l) => l.key === k);
      if (idx !== -1) {
        e.preventDefault();
        hitLane(idx);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hitLane]);

  const startGame = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    stRef.current = {
      phase: 'playing',
      notes: [],
      laneFlash: [0, 0, 0, 0],
      score: 0,
      combo: 0,
      maxCombo: 0,
      hits: 0,
      timeLeft: JAM_SEC,
      spawnTimer: 0.3,
      nextId: 1,
      fakeWorkPct: 25,
    };
    setScore(0);
    setCombo(0);
    setTimeLeft(JAM_SEC);
    setJudge({ text: 'D · F · J · K চাপো বা নিচের কী-গুলো ট্যাপ করো!', color: '#FFC93C' });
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
      const dt = Math.min(0.035, (now - last) / 1000);
      last = now;
      const st = stRef.current;
      if (st.phase !== 'playing') return;

      st.timeLeft = Math.max(0, st.timeLeft - dt);
      if (st.timeLeft <= 0) {
        finishGame();
        return;
      }

      const elapsed = JAM_SEC - st.timeLeft;
      const noteSpeed = 245 + elapsed * 4.5;
      st.spawnTimer -= dt;
      if (st.spawnTimer <= 0) {
        st.spawnTimer = Math.max(0.28, 0.56 - elapsed * 0.008);
        const lane = Math.floor(Math.random() * 4);
        st.notes.push({ id: st.nextId++, lane, y: 58, hit: false });
      }

      for (let i = st.notes.length - 1; i >= 0; i--) {
        const n = st.notes[i];
        n.y += noteSpeed * dt;
        if (n.y > HIT_Y + 52) {
          st.notes.splice(i, 1);
          st.combo = 0;
          st.fakeWorkPct = Math.max(0, st.fakeWorkPct - 5);
          setCombo(0);
          setJudge({ text: '😬 MISS! বস সন্দেহ করছে!', color: '#EF4444' });
        }
      }

      for (let l = 0; l < 4; l++) {
        if (st.laneFlash[l] > 0) st.laneFlash[l] = Math.max(0, st.laneFlash[l] - dt);
      }

      uiTick += dt;
      if (uiTick >= 0.12) {
        uiTick = 0;
        setTimeLeft(Math.ceil(st.timeLeft));
      }

      // Render Rhythm Track
      const cvs = canvasRef.current;
      const ctx = cvs?.getContext('2d');
      if (cvs && ctx) {
        ctx.fillStyle = '#140E24';
        ctx.fillRect(0, 0, W, H);

        // Fake Busy Header Bar
        ctx.fillStyle = '#1E1B4B';
        ctx.fillRect(0, 0, W, 48);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText('FAKE-BUSY METER:', 18, 29);

        ctx.fillStyle = '#3F3F46';
        ctx.fillRect(156, 16, 260, 18);
        ctx.fillStyle = st.fakeWorkPct >= 65 ? '#B8EA14' : '#FFC93C';
        ctx.fillRect(156, 16, (260 * st.fakeWorkPct) / 100, 18);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.strokeRect(156, 16, 260, 18);

        ctx.fillStyle = '#FFC93C';
        ctx.textAlign = 'right';
        ctx.fillText(`COMBO: ${st.combo}x`, W - 18, 29);

        const trackW = 460;
        const startX = (W - trackW) / 2;
        const laneW = trackW / 4;

        // Lanes
        for (let l = 0; l < 4; l++) {
          const lx = startX + l * laneW;
          ctx.fillStyle = st.laneFlash[l] > 0 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.04)';
          ctx.fillRect(lx + 4, 52, laneW - 8, H - 60);
          ctx.strokeStyle = 'rgba(255,255,255,0.14)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(lx + 4, 52, laneW - 8, H - 60);

          // Strike zone button
          ctx.fillStyle = st.laneFlash[l] > 0 ? LANES[l].color : '#27272A';
          ctx.strokeStyle = LANES[l].color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(lx + 12, HIT_Y - 22, laneW - 24, 44, 12);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = st.laneFlash[l] > 0 ? '#18181B' : '#FFFFFF';
          ctx.font = 'bold 18px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(LANES[l].label, lx + laneW / 2, HIT_Y + 1);
        }

        // Falling Rhythm Keys
        for (const n of st.notes) {
          const lx = startX + n.lane * laneW;
          ctx.fillStyle = LANES[n.lane].color;
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(lx + 16, n.y - 16, laneW - 32, 32, 10);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#18181B';
          ctx.font = 'bold 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(LANES[n.lane].tag, lx + laneW / 2, n.y + 1);
        }
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [phase, finishGame]);

  if (phase === 'ended') {
    const won = stRef.current.hits >= 22;
    return (
      <main className="w-full max-w-3xl mx-auto px-4 py-4 flex-1 flex items-center justify-center">
        <MiniGameResultCard
          gameTitle="KEYBOARD-DHOL: বসের সামনে টাইপিং নাটক!"
          headline={won ? '200 WPM Oscar-Winning Busy Actor!' : 'Boss Saw You Playing Solitaire!'}
          roastQuote={
            won
              ? `${stRef.current.hits}টা বিট আর ${stRef.current.maxCombo}x কম্বোতে এমন খটখট টাইপিং নাটক করলি যে মেজো সাহেব তোকে সিনিয়র প্রমোট করে দিল (${score} PTS)!`
              : `তাল হারিয়ে ফেলেছিস (${score} PTS)! বস এসে দেখল স্ক্রিনে খালি Notepad খোলা!`
          }
          boss={host}
          bossExpression={won ? 'celebrating_hype' : 'sarcastic_smirk'}
          scoreLabel="RHYTHM SCORE"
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
          <span className="px-3 py-1.5 rounded-xl bg-[#FF5A36] text-white border-2 border-[#18181B]">
            COMBO {combo}x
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
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#A855F7] text-white font-mono text-[11px] font-black">
                <Music className="w-3.5 h-3.5" />
                <span>4-LANE RHYTHM TYPING · 32S JAM</span>
              </span>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-[#18181B]">
                Keyboard-Dhol: বসের সামনে টাইপিং নাটক!
              </h1>
              <p className="text-sm text-[#3F3F46] max-w-lg mx-auto">
                বড় সাহেব পেছন দিয়ে হেঁটে যাচ্ছে—তালে তালে <b>D · F · J · K</b> (অথবা নিচের ৪টা বাটন)
                বাজিয়ে দুনিয়ার সবচেয়ে ব্যস্ত ডিজাইনারের অভিনয় করো!
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn px-8 py-3 rounded-2xl bg-[#A855F7] hover:bg-[#9333EA] text-white font-display font-black text-base cursor-pointer"
            >
              Start Fake Typing Jam!
            </button>
          </div>
        ) : (
          <>
            <div
              className="px-3 py-2 rounded-xl bg-[#18181B] text-xs sm:text-sm font-display font-black text-center"
              style={{ color: judge?.color ?? '#FFC93C' }}
            >
              {judge?.text ?? 'READY...'}
            </div>
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              className="w-full aspect-[72/38] rounded-2xl border-[2.5px] border-[#18181B] block"
            />
            <div className="grid grid-cols-4 gap-2">
              {LANES.map((lane, i) => (
                <button
                  key={lane.key}
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    hitLane(i);
                  }}
                  style={{ backgroundColor: lane.color, touchAction: 'none' }}
                  className="brutal-btn py-3.5 rounded-2xl text-[#18181B] font-mono font-black text-base cursor-pointer select-none active:scale-95"
                >
                  {lane.label}
                  <span className="block text-[10px] opacity-80">{lane.tag}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
