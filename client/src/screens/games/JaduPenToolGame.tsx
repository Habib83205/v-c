import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, PenTool } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';
import type { MiniGameProps } from './types';

const W = 720;
const H = 390;

interface Pt {
  x: number;
  y: number;
}

interface LogoBrief {
  name: string;
  banglaHint: string;
  color: string;
  guide: Pt[];
}

function interpolatePolyline(vertices: Pt[], samplesPerSeg = 18): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < vertices.length - 1; i++) {
    const a = vertices[i];
    const b = vertices[i + 1];
    for (let s = 0; s < samplesPerSeg; s++) {
      const t = s / samplesPerSeg;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  out.push(vertices[vertices.length - 1]);
  return out;
}

const LOGO_BRIEFS: LogoBrief[] = [
  {
    name: '1/5 · Crispy Singara Triangle',
    banglaHint: '“এক টানে তিনকোনা সিঙ্গাড়া লোগোটা এঁকে দে!”',
    color: '#F59E0B',
    guide: interpolatePolyline([
      { x: 360, y: 72 },
      { x: 520, y: 315 },
      { x: 200, y: 315 },
      { x: 360, y: 72 },
    ]),
  },
  {
    name: '2/5 · Deadline Lightning Bolt',
    banglaHint: '“৫টার ডেডলাইন বজ্রপাতের মতো এক টানে মার!”',
    color: '#38BDF8',
    guide: interpolatePolyline([
      { x: 425, y: 58 },
      { x: 275, y: 195 },
      { x: 390, y: 195 },
      { x: 280, y: 335 },
    ]),
  },
  {
    name: '3/5 · Boro Saheb Golden Crown',
    banglaHint: '“বড় সাহেবের মুকুটটা এক স্ট্রোকে আঁকো!”',
    color: '#FFC93C',
    guide: interpolatePolyline([
      { x: 180, y: 295 },
      { x: 180, y: 120 },
      { x: 280, y: 210 },
      { x: 360, y: 95 },
      { x: 440, y: 210 },
      { x: 540, y: 120 },
      { x: 540, y: 295 },
      { x: 180, y: 295 },
    ]),
  },
  {
    name: '4/5 · Dudh-Cha Steam Wave',
    banglaHint: '“গরম চায়ের ধোঁয়ার ঢেউটা মসৃণ করে আঁকো!”',
    color: '#2EC4B6',
    guide: Array.from({ length: 65 }, (_, i) => {
      const t = i / 64;
      return {
        x: 130 + t * 460,
        y: 195 + Math.sin(t * Math.PI * 3) * 82,
      };
    }),
  },
  {
    name: '5/5 · V&C Diamond Emblem',
    banglaHint: '“ফাইনাল ব্র্যান্ড ডায়মন্ড—একদম পিক্সেল-শার্প!”',
    color: '#EC4899',
    guide: interpolatePolyline([
      { x: 360, y: 55 },
      { x: 540, y: 195 },
      { x: 360, y: 335 },
      { x: 180, y: 195 },
      { x: 360, y: 55 },
    ]),
  },
];

function scoreTrace(userPts: Pt[], guide: Pt[]): number {
  if (userPts.length < 10) return 0;

  // Precision: avg distance from user points to nearest guide point
  let precisionSum = 0;
  for (const u of userPts) {
    let minD = Infinity;
    for (const g of guide) {
      const d = Math.hypot(u.x - g.x, u.y - g.y);
      if (d < minD) minD = d;
    }
    precisionSum += minD;
  }
  const avgErr = precisionSum / userPts.length;

  // Coverage: fraction of guide points within 36px of user's stroke
  let covered = 0;
  for (const g of guide) {
    let minD = Infinity;
    for (const u of userPts) {
      const d = Math.hypot(u.x - g.x, u.y - g.y);
      if (d < minD) minD = d;
    }
    if (minD <= 36) covered++;
  }
  const coverageRatio = covered / guide.length;
  const precisionScore = Math.max(0, 1 - avgErr / 48);
  const combined = (precisionScore * 0.52 + coverageRatio * 0.48) * 100;
  return Math.max(5, Math.min(100, Math.round(combined)));
}

export function JaduPenToolGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: MiniGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [lastPct, setLastPct] = useState<number | null>(null);
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const strokeRef = useRef<Pt[]>([]);

  const host = CHARACTERS[2];
  const brief = LOGO_BRIEFS[roundIdx];

  useEffect(() => {
    return () => soundEngine.stopAllSfx();
  }, []);

  const redraw = useCallback((idx: number, userStroke: Pt[]) => {
    const cvs = canvasRef.current;
    const ctx = cvs?.getContext('2d');
    if (!cvs || !ctx) return;
    const br = LOGO_BRIEFS[idx];

    // Dark Illustrator artboard grid
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Guide Path
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([12, 12]);
    ctx.beginPath();
    br.guide.forEach((pt, i) => {
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
    ctx.restore();

    // Start & End Anchor Dots
    const startPt = br.guide[0];
    ctx.fillStyle = '#B8EA14';
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(startPt.x, startPt.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#B8EA14';
    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('START', startPt.x, startPt.y - 16);

    // User glowing vector stroke
    if (userStroke.length > 1) {
      ctx.strokeStyle = br.color;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = br.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      userStroke.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  }, []);

  useEffect(() => {
    if (phase === 'playing') {
      redraw(roundIdx, strokeRef.current);
    }
  }, [phase, roundIdx, redraw]);

  const startGame = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    strokeRef.current = [];
    drawingRef.current = false;
    setRoundIdx(0);
    setScore(0);
    setLastPct(null);
    setReward(null);
    setIsNewBest(false);
    setPhase('playing');
  }, []);

  const getPt = (e: React.PointerEvent<HTMLCanvasElement>): Pt => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'playing' || lastPct !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    strokeRef.current = [getPt(e)];
    redraw(roundIdx, strokeRef.current);
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const pt = getPt(e);
    const prev = strokeRef.current[strokeRef.current.length - 1];
    if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 4) {
      strokeRef.current.push(pt);
      redraw(roundIdx, strokeRef.current);
    }
  };

  const handleUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const pct = scoreTrace(strokeRef.current, brief.guide);
    setLastPct(pct);
    setScore((s) => s + pct);
    soundEngine.playClip(pct >= 75 ? 'ding' : pct >= 45 ? 'bubble_pop' : 'sad_fail', 0.85, 0);
  };

  const handleNext = () => {
    soundEngine.playClick();
    if (roundIdx + 1 >= LOGO_BRIEFS.length) {
      soundEngine.stopAllSfx();
      const total = score;
      setIsNewBest(total > bestScore);
      const xp = Math.max(45, Math.round(total * 0.45));
      const pts = Math.max(15, Math.round(total / 4));
      const summary = onComplete(total, xp, pts);
      setReward(summary);
      setPhase('ended');
      soundEngine.playClip(total >= 360 ? 'yay_cheer' : 'ding', 0.9, 0);
    } else {
      strokeRef.current = [];
      setLastPct(null);
      setRoundIdx((r) => r + 1);
    }
  };

  if (phase === 'ended') {
    const won = score >= 360;
    return (
      <main className="w-full max-w-3xl mx-auto px-4 py-4 flex-1 flex items-center justify-center">
        <MiniGameResultCard
          gameTitle="JADU-PENTOOL: এক টানে লোগো আঁকো!"
          headline={won ? 'Bezier Vector Picasso!' : 'Client Says: “হাত কাঁপল কেন?!”'}
          roastQuote={
            won
              ? `${score}/500! মাউস না জাদুর কাঠি? এক টানে এমন নিখুঁত ভেক্টর লোগো দেখে মেজো সাহেব বাকরুদ্ধ!`
              : `মোট ${score}/500! এক টানে আঁকতে গিয়ে সিঙ্গাড়া আলুর চপ হয়ে গেছে—আরেকবার ট্রাই কর!`
          }
          boss={host}
          bossExpression={won ? 'celebrating_hype' : 'facepalm'}
          scoreLabel="VECTOR SCORE"
          scoreValue={`${score} / 500`}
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
            LOGO {roundIdx + 1}/{LOGO_BRIEFS.length}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#B8EA14] text-[#18181B] border-2 border-[#18181B]">
            SCORE: {score} / 500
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
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#EC4899] text-white font-mono text-[11px] font-black">
                <PenTool className="w-3.5 h-3.5" />
                <span>ONE-STROKE VECTOR ARTBOARD · 5 LOGOS</span>
              </span>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-[#18181B]">
                Jadu-PenTool: এক টানে লোগো আঁকো!
              </h1>
              <p className="text-sm text-[#3F3F46] max-w-lg mx-auto">
                হাত না তুলে <b>এক টানে</b> নীল ডটেড ভেক্টর লাইনের ওপর দিয়ে ৫টা ফানি ক্লায়েন্ট লোগো
                (সিঙ্গাড়া, বজ্রপাত, ক্রাউন, চায়ের ঢেউ, ডায়মন্ড) এঁকে দেখাও!
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn px-8 py-3 rounded-2xl bg-[#EC4899] hover:bg-[#DB2777] text-white font-display font-black text-base cursor-pointer"
            >
              Grab Magic Pen Tool!
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#18181B] text-white text-xs sm:text-sm font-display font-bold">
              <span>
                {brief.name} — <span className="text-[#FFC93C]">{brief.banglaHint}</span>
              </span>
              <span className="font-mono text-[11px] text-[#38BDF8]">DRAW IN ONE STROKE</span>
            </div>

            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              onPointerDown={handleDown}
              onPointerMove={handleMove}
              onPointerUp={handleUp}
              onPointerCancel={handleUp}
              style={{ touchAction: 'none' }}
              className="w-full aspect-[72/39] rounded-2xl border-[2.5px] border-[#18181B] cursor-crosshair block"
            />

            {lastPct !== null && (
              <div className="rounded-2xl bg-[#18181B] text-white p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 font-display font-black text-base text-[#B8EA14]">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>
                    Accuracy: {lastPct}% (+{lastPct} PTS) —{' '}
                    {lastPct >= 82
                      ? 'একদম ভেক্টর মাস্টার!'
                      : lastPct >= 60
                      ? 'দারুণ হয়েছে!'
                      : 'হাত একটু কেঁপেছে ভাই!'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleNext}
                  className="brutal-btn px-5 py-2 rounded-xl bg-[#FFC93C] hover:bg-[#FBBF24] text-[#18181B] font-display font-black text-sm cursor-pointer"
                >
                  {roundIdx + 1 >= LOGO_BRIEFS.length ? 'See Final Result →' : 'Next Logo →'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
