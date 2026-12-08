import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Crosshair, Maximize2, Sparkles } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';

interface LogoScalerGameProps {
  bestScore: number;
  onComplete: (score: number, xpEarned: number, pointsDelta: number) => XpAwardSummary;
  onBackToHub: () => void;
  onOpenProfile: () => void;
}

interface ScalerRound {
  id: number;
  bossIdx: number;
  brief: string;
  metricLabel: string;
  unit: string;
  min: number;
  max: number;
  target: number;
  tolerance: number;
  speed: number;
  mode: 'logo_scale' | 'drop_shadow' | 'offer_badges' | 'color_pop' | 'mega_headline';
}

const ROUNDS: ScalerRound[] = [
  {
    id: 1,
    bossIdx: 2,
    brief: '“ভাই ডিজাইন সুন্দর, তবে লোগোটা একদম দেখা যাচ্ছে না! ঠিক ২১৫%-এর আশেপাশে বড় করো!”',
    metricLabel: 'LOGO SIZE',
    unit: '%',
    min: 60,
    max: 300,
    target: 215,
    tolerance: 24,
    speed: 1.45,
    mode: 'logo_scale',
  },
  {
    id: 2,
    bossIdx: 0,
    brief: '“একদম ফ্ল্যাট লাগছে! ড্রপ-শ্যাডো আর গোল্ডেন গ্লো বাড়িয়ে ৮০% প্রিমিয়াম ফিল আনো!”',
    metricLabel: 'DROP SHADOW GLOW',
    unit: '%',
    min: 0,
    max: 120,
    target: 80,
    tolerance: 13,
    speed: 1.7,
    mode: 'drop_shadow',
  },
  {
    id: 3,
    bossIdx: 3,
    brief: '“খালি জায়গা দেখলেই ক্লায়েন্ট রাগে! অফার স্টারবার্স্ট ব্যাজ ৭৫% ভরাট করে বসাও!”',
    metricLabel: 'OFFER STICKERS',
    unit: '%',
    min: 0,
    max: 100,
    target: 75,
    tolerance: 12,
    speed: 1.9,
    mode: 'offer_badges',
  },
  {
    id: 4,
    bossIdx: 1,
    brief: '“কালারটা একটু পপ করুক! স্যাচুরেশন ১৮৫%-এ থামাও যেন চোখ ঝলসে যায়!”',
    metricLabel: 'COLOR POP',
    unit: '%',
    min: 60,
    max: 260,
    target: 185,
    tolerance: 20,
    speed: 2.15,
    mode: 'color_pop',
  },
  {
    id: 5,
    bossIdx: 2,
    brief: '“ফাইনাল টাচ! হেডলাইন আর লোগো ২৪৫% জুম করো যেন রাস্তার ওপার থেকেও দেখা যায়!”',
    metricLabel: 'MEGA ZOOM',
    unit: '%',
    min: 80,
    max: 300,
    target: 245,
    tolerance: 20,
    speed: 2.4,
    mode: 'mega_headline',
  },
];

export function LogoScalerGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: LogoScalerGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'feedback' | 'ended'>('ready');
  const [roundIdx, setRoundIdx] = useState(0);
  const [meterPos, setMeterPos] = useState(0.15); // 0 .. 1 oscillating
  const [totalScore, setTotalScore] = useState(0);
  const [lastRoundScore, setLastRoundScore] = useState(0);
  const [lastVerdict, setLastVerdict] = useState('');
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const posRef = useRef(0.15);
  const dirRef = useRef(1);
  const totalRef = useRef(0);
  const round = ROUNDS[roundIdx];

  const currentValue = Math.round(round.min + meterPos * (round.max - round.min));
  const targetRatio = (round.target - round.min) / (round.max - round.min);

  const startGame = () => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    posRef.current = 0.1;
    dirRef.current = 1;
    totalRef.current = 0;
    setRoundIdx(0);
    setMeterPos(0.1);
    setTotalScore(0);
    setLastRoundScore(0);
    setLastVerdict('');
    setReward(null);
    setPhase('playing');
  };

  useEffect(() => {
    return () => {
      soundEngine.stopAllSfx();
    };
  }, []);

  // Smooth 60fps oscillating meter while playing
  useEffect(() => {
    if (phase !== 'playing') return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      posRef.current += dirRef.current * dt * round.speed;
      if (posRef.current >= 1) {
        posRef.current = 1;
        dirRef.current = -1;
      } else if (posRef.current <= 0) {
        posRef.current = 0;
        dirRef.current = 1;
      }
      setMeterPos(posRef.current);
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [phase, round.speed]);

  const handleLockDesign = useCallback(() => {
    if (phase !== 'playing') return;
    soundEngine.stopAllSfx();
    const val = Math.round(round.min + posRef.current * (round.max - round.min));
    const diff = Math.abs(val - round.target);
    const maxSpan = (round.max - round.min) * 0.5;
    const rawScore = Math.max(0, Math.round(100 - (diff / maxSpan) * 105));
    const bonusPerfect = diff <= Math.round(round.tolerance * 0.35) ? 100 : rawScore;

    totalRef.current += bonusPerfect;
    setTotalScore(totalRef.current);
    setLastRoundScore(bonusPerfect);

    if (bonusPerfect >= 88) {
      soundEngine.playClip('ding', 0.95, 0);
      soundEngine.playClip('yay_cheer', 0.85, 110, true);
      setLastVerdict('বাহ!! একদম ক্লায়েন্টের স্বপ্নের মতো পপ করেছে! (PERFECTION!)');
    } else if (bonusPerfect >= 65) {
      soundEngine.playClip('boing', 0.9, 0, true);
      setLastVerdict('মোটামুটি চলবে, তবে আরেকটু বড় করলে আরও প্রিমিয়াম লাগতো!');
    } else {
      soundEngine.playClip('vine_boom', 0.95, 0);
      soundEngine.playClip('haha', 0.88, 130, true);
      setLastVerdict('এটা কী বানালি?! এইটুকু লোগো দেখলে ক্লায়েন্ট হার্ট অ্যাটাক করবে!');
    }

    setPhase('feedback');
  }, [phase, round]);

  const handleNextRound = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();

    if (roundIdx + 1 < ROUNDS.length) {
      posRef.current = 0.08;
      dirRef.current = 1;
      setRoundIdx((r) => r + 1);
      setMeterPos(0.08);
      setPhase('playing');
      return;
    }

    const final = totalRef.current;
    const xp = 110 + Math.round(final * 0.45);
    const pts = final >= 340 ? Math.round(final * 0.45) : final >= 220 ? 75 : -20;

    if (final >= 340) {
      soundEngine.playAchievement();
    } else {
      soundEngine.playClip('haha', 0.9, 0, true);
    }

    setIsNewBest(final > bestScore);
    const awarded = onComplete(final, xp, pts);
    setReward(awarded);
    setPhase('ended');
  }, [roundIdx, bestScore, onComplete]);

  // Space / Enter shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        if (phase === 'playing') {
          e.preventDefault();
          handleLockDesign();
        } else if (phase === 'feedback') {
          e.preventDefault();
          handleNextRound();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, handleLockDesign, handleNextRound]);

  const boss = CHARACTERS[round.bossIdx];

  if (phase === 'ended') {
    return (
      <main className="w-full max-w-4xl mx-auto px-4 py-4 flex-1 flex flex-col justify-center">
        <MiniGameResultCard
          gameTitle="MAKE IT POP! LOGO SCALER"
          headline={
            totalScore >= 400
              ? 'ক্লায়েন্ট খুশি! লোগো আর্টবোর্ড ফাটিয়ে দিয়েছে!'
              : totalScore >= 260
                ? 'মোটামুটি পপ করেছে—আরেকটা ভার্সন পাঠাও!'
                : 'ফ্ল্যাট ডিজাইন! কালার একদমই পপ করেনি!'
          }
          roastQuote={
            totalScore >= 400
              ? `৫০০-তে ${totalScore} পেয়েছিস! তোর এই গোল্ডেন শ্যাডো আর বিশাল লোগো দেখে মেজো সাহেব চোখে পানি ধরে রাখতে পারেনি!`
              : `স্কোর ${totalScore}/500! ক্লায়েন্ট বলেছে লোগো আরেকটু বড় করে Final_v31 পাঠাতে!`
          }
          boss={CHARACTERS[2]}
          bossExpression={totalScore >= 360 ? 'celebrating_hype' : 'facepalm'}
          scoreLabel="DESIGN SCORE"
          scoreValue={`${totalScore}/500`}
          bestValue={`${Math.max(bestScore, totalScore)}/500`}
          isNewBest={isNewBest}
          reward={reward}
          onPlayAgain={startGame}
          onBackToHub={onBackToHub}
          onOpenProfile={onOpenProfile}
        />
      </main>
    );
  }

  // Live visual poster transform values based on current oscillating value!
  const logoScale =
    round.mode === 'logo_scale' || round.mode === 'mega_headline'
      ? Math.max(0.55, currentValue / 100)
      : 1.25;
  const shadowStrength = round.mode === 'drop_shadow' ? Math.round(currentValue * 0.45) : 10;
  const badgeCount = round.mode === 'offer_badges' ? Math.round((currentValue / 100) * 6) : 1;
  const satFilter = round.mode === 'color_pop' ? `saturate(${currentValue}%)` : 'saturate(115%)';

  return (
    <main className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-3 flex-1 flex flex-col justify-center gap-4">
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
          <span>Game Hub</span>
        </button>

        <div className="flex items-center gap-2 font-mono text-xs font-black">
          <span className="px-3 py-1.5 rounded-xl bg-[#18181B] text-[#FFC93C]">
            ROUND {roundIdx + 1} / {ROUNDS.length}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#EEF2FF] border-2 border-[#18181B] text-[#312E81]">
            SCORE: {totalScore}
          </span>
        </div>
      </div>

      <section className="brutal-card rounded-3xl p-4 sm:p-6">
        {phase === 'ready' ? (
          <div className="py-5 text-center space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-[#4F46E5] text-white border-2 border-[#18181B] font-mono text-xs font-black">
              🎨 5-ROUND LIVE POSTER MOCKUP SATIRE
            </span>
            <h1 className="font-display font-black text-2xl sm:text-4xl text-[#18181B]">
              Make It Pop! Logo Scaler
            </h1>
            <p className="text-sm sm:text-base text-[#52525B] max-w-xl mx-auto leading-relaxed">
              প্রতি রাউন্ডে সাহেবরা লাইভ ক্যাম্পেইন ব্যানারে অদ্ভুত ডিজাইন ডিমান্ড দেবেন—লোগো বড় করো, ড্রপ-শ্যাডো দাও, কালার পপ করাও!
              মিটার ঘুরতে থাকবে—ঠিক <strong>সবুজ টার্গেট জোনে</strong> এলেই <kbd className="px-1.5 py-0.5 rounded bg-[#F4F4F5] border border-[#18181B] font-mono text-xs">SPACE</kbd> বা বাটন টিপে লক করো!
            </p>
            <div className="flex justify-center">
              <img
                src={CHARACTERS[2].expressions.sarcastic_smirk}
                alt="মেজো সাহেব"
                className="w-32 h-32 object-contain"
              />
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-[#4F46E5] hover:bg-[#4338CA] text-white font-display font-black text-lg cursor-pointer"
            >
              <Maximize2 className="w-5 h-5" />
              <span>ব্যানার পপ করাও! (Start)</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            {/* LEFT 6 COLS: LIVE TRANSFORMING DHAKA CAMPAIGN POSTER MOCKUP */}
            <div className="lg:col-span-6">
              <div
                style={{ filter: satFilter }}
                className="relative w-full aspect-[4/4.2] rounded-2xl border-[3px] border-[#18181B] shadow-[5px_5px_0px_#18181B] overflow-hidden bg-gradient-to-br from-[#312E81] via-[#581C87] to-[#BE123C] p-5 flex flex-col justify-between text-white select-none"
              >
                <div className="flex items-center justify-between text-[10px] font-mono font-bold text-white/75">
                  <span>ARTBOARD: EID_POST_FINAL_v29.PSD</span>
                  <span className="px-2 py-0.5 rounded bg-black/40 text-[#FFC93C]">
                    {currentValue}
                    {round.unit}
                  </span>
                </div>

                {/* Live Transforming Logo + Absurd Client Badges */}
                <div className="relative flex-1 flex items-center justify-center overflow-visible">
                  <div
                    style={{
                      transform: `scale(${logoScale})`,
                      boxShadow: `0 ${Math.round(shadowStrength * 0.4)}px ${shadowStrength}px rgba(255, 201, 60, 0.92)`,
                    }}
                    className="px-4 py-2 rounded-2xl bg-[#FFC93C] border-[3px] border-[#18181B] text-[#18181B] font-display font-black text-xl transition-none"
                  >
                    V&amp;C<span className="text-[#E11D48]">.exe</span>
                  </div>

                  {/* Absurd Offer Starburst Stickers */}
                  {Array.from({ length: badgeCount }).map((_, idx) => {
                    const positions = [
                      'top-2 right-2',
                      'bottom-2 left-2',
                      'top-3 left-3',
                      'bottom-3 right-3',
                      'top-1/2 left-1',
                      'top-1/2 right-1',
                    ];
                    const texts = ['৫০% ছাড়!', 'ধামাকা!', 'হট অফার!', 'ফ্রি!', 'বাম্পার!', 'সেরা!'];
                    return (
                      <span
                        key={idx}
                        className={`absolute ${positions[idx % positions.length]} px-2 py-1 rounded-full bg-[#B8EA14] border-2 border-[#18181B] text-[#18181B] font-display font-black text-[10px] rotate-[-8deg]`}
                      >
                        ★ {texts[idx % texts.length]}
                      </span>
                    );
                  })}
                </div>

                <div className="text-center">
                  <div className="font-display font-black text-xl sm:text-2xl text-[#FEF08A]">
                    ঈদ মেগা ধামাকা ক্যাম্পেইন
                  </div>
                  <div className="font-mono text-[10px] text-white/75 mt-0.5">
                    Target {round.metricLabel}: {round.target}
                    {round.unit}
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT 6 COLS: BOSS CLIENT BRIEF + OSCILLATING PRECISION METER */}
            <div className="lg:col-span-6 space-y-4 text-left">
              <div className="flex items-center gap-3 rounded-2xl bg-[#FFFBF2] border-2 border-[#18181B] p-3">
                <img
                  src={
                    boss.expressions[
                      phase === 'feedback'
                        ? lastRoundScore >= 80
                          ? 'celebrating_hype'
                          : 'facepalm'
                        : 'sarcastic_smirk'
                    ]
                  }
                  alt={boss.satireName}
                  className="w-18 h-18 object-contain object-bottom shrink-0"
                />
                <div>
                  <span className="font-mono text-[10px] font-black uppercase text-[#4F46E5]">
                    {boss.satireName} · BRIEF #{round.id}
                  </span>
                  <p className="text-xs sm:text-sm font-extrabold text-[#18181B] leading-snug mt-0.5">
                    {round.brief}
                  </p>
                </div>
              </div>

              {/* Oscillating Precision Meter */}
              <div className="rounded-2xl bg-white border-2 border-[#18181B] p-4 space-y-2.5">
                <div className="flex items-center justify-between font-mono text-xs font-black">
                  <span className="text-[#52525B]">{round.metricLabel}</span>
                  <span className="text-[#4F46E5]">
                    TARGET: {round.target}
                    {round.unit}
                  </span>
                </div>

                <div className="relative h-9 rounded-xl bg-[#F4F4F5] border-2 border-[#18181B] overflow-hidden">
                  {/* Green Target Sweet-Spot Zone */}
                  <div
                    className="absolute inset-y-0 bg-[#B8EA14]/75 border-x-2 border-[#15803D]"
                    style={{
                      left: `${Math.max(0, (targetRatio - 0.09) * 100)}%`,
                      width: '18%',
                    }}
                  />
                  {/* Moving Needle */}
                  <div
                    className="absolute inset-y-0 w-2.5 bg-[#FF5A36] border-x border-[#18181B] shadow"
                    style={{ left: `calc(${meterPos * 100}% - 5px)` }}
                  />
                </div>

                <div className="flex justify-between font-mono text-[11px] font-bold text-[#71717A]">
                  <span>
                    {round.min}
                    {round.unit}
                  </span>
                  <span className="text-sm font-black text-[#18181B]">
                    NOW: {currentValue}
                    {round.unit}
                  </span>
                  <span>
                    {round.max}
                    {round.unit}
                  </span>
                </div>
              </div>

              {phase === 'playing' ? (
                <button
                  type="button"
                  onClick={handleLockDesign}
                  className="w-full brutal-btn py-4 rounded-2xl bg-[#FFC93C] hover:bg-[#FBBF24] text-[#18181B] font-display font-black text-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Crosshair className="w-5 h-5" strokeWidth={2.75} />
                  <span>🎯 LOCK DESIGN! (SPACE)</span>
                </button>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-3"
                >
                  <div
                    className={`rounded-2xl border-2 border-[#18181B] p-3.5 ${
                      lastRoundScore >= 80
                        ? 'bg-[#ECFCCB]'
                        : lastRoundScore >= 60
                          ? 'bg-[#FFF9E5]'
                          : 'bg-[#FFE4E6]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-xs font-black">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        ROUND ACCURACY
                      </span>
                      <span className="text-base">{lastRoundScore} / 100</span>
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-[#18181B] mt-1">{lastVerdict}</p>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextRound}
                    className="w-full brutal-btn py-3.5 rounded-2xl bg-[#FF5A36] hover:bg-[#FF461F] text-white font-display font-black text-base flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>
                      {roundIdx + 1 < ROUNDS.length ? 'পরের ক্লায়েন্ট ব্রিফ' : 'ফাইনাল স্কোর দেখো'}
                    </span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </motion.div>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
