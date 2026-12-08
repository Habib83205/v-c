import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, Sparkles } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';

interface PixelEyeGameProps {
  bestScore: number;
  onComplete: (score: number, xpEarned: number, pointsDelta: number) => XpAwardSummary;
  onBackToHub: () => void;
  onOpenProfile: () => void;
}

interface PuzzleSeed {
  oddIndex: number;
  oddBaseHue: number;
  oddDeltaL: number;
  centerStart: number;
  comicIndex: number;
  tiltStart: number;
  targetHue: number;
  startHue: number;
  misalignedIndex: number;
  misalignDx: number;
  misalignDy: number;
}

const TOTAL_ROUNDS = 6;

function createSeed(): PuzzleSeed {
  const oddBaseHue = Math.floor(Math.random() * 360);
  const centerOffset = (Math.random() > 0.5 ? 1 : -1) * (16 + Math.floor(Math.random() * 18));
  const tiltOffset = (Math.random() > 0.5 ? 1 : -1) * (7 + Math.floor(Math.random() * 8));
  const targetHue = Math.floor(Math.random() * 360);
  const startHue = (targetHue + 75 + Math.floor(Math.random() * 140)) % 360;
  return {
    oddIndex: Math.floor(Math.random() * 16),
    oddBaseHue,
    oddDeltaL: Math.random() > 0.5 ? 11 : -11,
    centerStart: Math.max(15, Math.min(85, 50 + centerOffset)),
    comicIndex: Math.floor(Math.random() * 4),
    tiltStart: tiltOffset,
    targetHue,
    startHue,
    misalignedIndex: Math.floor(Math.random() * 9),
    misalignDx: Math.random() > 0.5 ? 7 : -7,
    misalignDy: Math.random() > 0.5 ? 6 : -6,
  };
}

const BILLBOARD_CARDS = [
  { title: 'EID MEGA CAMPAIGN', sub: 'BANANI STUDIO · FINAL' },
  { title: 'CHA & SINGARA FEST', sub: '4:00 PM ROOFTOP LAUNCH' },
  { title: 'ZERO REVISION DAY', sub: 'LIMITED EDITION DREAM' },
  { title: 'V&C CREATIVE AWARDS', sub: 'DHAKA AGENCY EDITION' },
];

const ROUND_TITLES = [
  '1/6 · Odd Swatch Out (“একটু লালচে লাল!”)',
  '2/6 · Center the Logo (“১ পিক্সেল ডানে সরছে!”)',
  '3/6 · Catch Comic Sans (“ফন্ট ভাইরাস ধরো!”)',
  '4/6 · Straighten the Banner (“বাঁকা লাগছে!”)',
  '5/6 · Match Brand Hue (“রংটা একদম ম্যাচ করো!”)',
  '6/6 · Find the Off-Grid Card (“গ্রিড ভেঙে গেছে!”)',
];

function circularHueDiff(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

export function PixelEyeGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: PixelEyeGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [seed, setSeed] = useState<PuzzleSeed>(() => createSeed());
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [centerVal, setCenterVal] = useState(50);
  const [tiltVal, setTiltVal] = useState(0);
  const [hueVal, setHueVal] = useState(180);
  const [pickedTile, setPickedTile] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    pts: number;
    headline: string;
    detail: string;
  } | null>(null);
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const host = CHARACTERS[2]; // মেজো সাহেব

  useEffect(() => {
    return () => {
      soundEngine.stopAllSfx();
    };
  }, []);

  const startGame = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    const fresh = createSeed();
    setSeed(fresh);
    setRoundIdx(0);
    setScore(0);
    setCenterVal(fresh.centerStart);
    setTiltVal(fresh.tiltStart);
    setHueVal(fresh.startHue);
    setPickedTile(null);
    setFeedback(null);
    setReward(null);
    setIsNewBest(false);
    setPhase('playing');
  }, []);

  const commitRound = useCallback((pts: number, headline: string, detail: string) => {
    setScore((s) => s + pts);
    setFeedback({ pts, headline, detail });
    if (pts >= 80) {
      soundEngine.playClip('ding', 0.85, 0);
    } else if (pts >= 40) {
      soundEngine.playClip('bubble_pop', 0.85, 0);
    } else {
      soundEngine.playClip('sad_fail', 0.85, 0);
    }
  }, []);

  // Round 1: Odd Swatch Out
  const handlePickSwatch = (idx: number) => {
    if (feedback) return;
    setPickedTile(idx);
    if (idx === seed.oddIndex) {
      commitRound(
        100,
        'একদম জহুরীর চোখ! (+100 PTS)',
        'মেজো সাহেব: “বাহ! ক্লায়েন্টের ‘একটু লালচে লাল’ ডিমান্ড তুই ঠিকই ধরে ফেললি!”'
      );
    } else {
      commitRound(
        0,
        'ভুল সোয়াচ! (+0 PTS)',
        'মেজো সাহেব: “চশমাটা মুছে নে ভাই—আসল শেডটা সবুজ বর্ডার দিয়ে দেখিয়ে দিলাম!”'
      );
    }
  };

  // Round 2: Center Logo
  const handleLockCenter = () => {
    if (feedback) return;
    const diff = Math.abs(centerVal - 50);
    if (diff <= 1) {
      commitRound(100, 'পিক্সেল-পারফেক্ট সেন্টার! (+100 PTS)', `মাত্র ${diff}% অফসেট—Grid God লেভেল!`);
    } else if (diff <= 3) {
      commitRound(85, 'প্রায় ডেড-সেন্টার! (+85 PTS)', `${diff}% দূরে ছিল—মেজো সাহেব মাথা নাড়ল।`);
    } else if (diff <= 6) {
      commitRound(60, 'মোটামুটি সেন্টার (+60 PTS)', `${diff}% বাঁকা—ক্লায়েন্ট বলবে “হালকা বামে আনো”।`);
    } else {
      commitRound(20, 'একদম একপাশে! (+20 PTS)', `${diff}% সরে গেছে—এটা দেখলে বকা নিশ্চিত!`);
    }
  };

  // Round 3: Spot Comic Sans
  const handlePickFont = (idx: number) => {
    if (feedback) return;
    setPickedTile(idx);
    if (idx === seed.comicIndex) {
      commitRound(
        100,
        'Comic Sans ধরা পড়েছে! (+100 PTS)',
        'মেজো সাহেব: “বাঁচালি ভাই! এই ফন্ট প্রিন্টে গেলে এজেন্সির মান-ইজ্জত শেষ হতো!”'
      );
    } else {
      commitRound(
        0,
        'ইম্পোস্টার পার পেয়ে গেছে! (+0 PTS)',
        'মেজো সাহেব: “সবুজ মার্ক করা কার্ডটা দেখ—ওটাই ছিল ক্লায়েন্টের Comic Sans!”'
      );
    }
  };

  // Round 4: Straighten Banner
  const handleLockTilt = () => {
    if (feedback) return;
    const diff = Math.abs(tiltVal);
    if (diff === 0) {
      commitRound(100, '০° লেজার-লেভেল সোজা! (+100 PTS)', 'চোখে স্পিরিট-লেভেল লাগানো নাকি তোর?!');
    } else if (diff <= 1) {
      commitRound(90, 'প্রায় নিখুঁত সোজা! (+90 PTS)', `মাত্র ${diff}° হেলানো—প্রিন্ট রেডি!`);
    } else if (diff <= 3) {
      commitRound(65, 'হালকা বাঁকা (+65 PTS)', `${diff}° টিল্ট রয়ে গেছে—সিনিয়র হলে চলবে না!`);
    } else {
      commitRound(20, 'পুরো পিসার টাওয়ার! (+20 PTS)', `${diff}° বাঁকা ব্যানার নিয়ে ক্লায়েন্ট মিটিংয়ে যাবি?!`);
    }
  };

  // Round 5: Match Brand Hue
  const handleLockHue = () => {
    if (feedback) return;
    const diff = circularHueDiff(hueVal, seed.targetHue);
    if (diff <= 6) {
      commitRound(100, 'হুবহু Pantone ম্যাচ! (+100 PTS)', `মাত্র ${diff}° পার্থক্য—অফিসের একমাত্র Color Wizard!`);
    } else if (diff <= 14) {
      commitRound(80, 'দারুণ কাছাকাছি! (+80 PTS)', `${diff}° পার্থক্য—ক্লায়েন্ট আর চিল্লাবে না।`);
    } else if (diff <= 26) {
      commitRound(55, 'একটু অন্য শেড (+55 PTS)', `${diff}° দূরে—মেজো সাহেব বলবে “আরও একটু ভাইব্র্যান্ট করো”।`);
    } else {
      commitRound(15, 'এটা তো অন্য রং! (+15 PTS)', `${diff}° পার্থক্য—লোগোর কালার গাইডলাইনটা একটু দেখিস ভাই!`);
    }
  };

  // Round 6: Off-Grid Card
  const handlePickGrid = (idx: number) => {
    if (feedback) return;
    setPickedTile(idx);
    if (idx === seed.misalignedIndex) {
      commitRound(
        100,
        'গ্রিড ভাঙা কার্ডটা ধরেছিস! (+100 PTS)',
        'মেজো সাহেব: “তোর চোখে তো ৮কে রেটিনা ডিসপ্লে বসানো! প্রো ডিজাইনার!”'
      );
    } else {
      commitRound(
        0,
        'ওটা তো ঠিকই ছিল! (+0 PTS)',
        'মেজো সাহেব: “সবুজ বর্ডারওয়ালা কার্ডটা ৬ পিক্সেল নড়ে ছিল—চোখ রাখিস!”'
      );
    }
  };

  const handleNext = () => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    if (roundIdx + 1 >= TOTAL_ROUNDS) {
      const xpEarned = Math.max(45, Math.round(score * 0.42));
      const ptsDelta = Math.max(15, Math.round(score / 4));
      setIsNewBest(score > bestScore);
      const summary = onComplete(score, xpEarned, ptsDelta);
      setReward(summary);
      setPhase('ended');
      soundEngine.playClip(score >= 420 ? 'yay_cheer' : 'ding', 0.9, 0);
    } else {
      setRoundIdx((r) => r + 1);
      setPickedTile(null);
      setFeedback(null);
    }
  };

  // Keyboard arrow nudging for slider puzzles (rounds 1, 3, 4)
  useEffect(() => {
    if (phase !== 'playing' || feedback) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Enter') return;
      if (roundIdx === 1) {
        if (e.key === 'ArrowLeft') setCenterVal((v) => Math.max(10, v - 1));
        if (e.key === 'ArrowRight') setCenterVal((v) => Math.min(90, v + 1));
        if (e.key === 'Enter') handleLockCenter();
      } else if (roundIdx === 3) {
        if (e.key === 'ArrowLeft') setTiltVal((v) => Math.max(-18, v - 1));
        if (e.key === 'ArrowRight') setTiltVal((v) => Math.min(18, v + 1));
        if (e.key === 'Enter') handleLockTilt();
      } else if (roundIdx === 4) {
        if (e.key === 'ArrowLeft') setHueVal((v) => (v - 2 + 360) % 360);
        if (e.key === 'ArrowRight') setHueVal((v) => (v + 2) % 360);
        if (e.key === 'Enter') handleLockHue();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (phase === 'ended') {
    const won = score >= 420;
    return (
      <main className="w-full max-w-3xl mx-auto px-4 py-4 flex-1 flex items-center justify-center">
        <MiniGameResultCard
          gameTitle="PIXEL-EYE ALIGNMENT TEST"
          headline={
            won
              ? 'Hawk-Eye Senior Art Director!'
              : score >= 250
              ? 'Good Eye, Minor Kerning Drift!'
              : 'Client Says: “সব বাঁকা লাগছে!”'
          }
          roastQuote={
            won
              ? `${score}/600! ১ পিক্সেল নড়লেও তোর চোখ এড়ায় না—আজকে থেকে মেজো সাহেবের ফাইনাল QC তোর হাতে!`
              : score >= 250
              ? `${score}/600! মোটামুটি ধরেছিস, তবে আরও ২ কাপ দুধ-চা খেলে ১০০% পিক্সেল-পারফেক্ট হবি!`
              : `মাত্র ${score}/600! ভাই আগে চশমার পাওয়ার চেক কর, নইলে Comic Sans দিয়েই বিলবোর্ড ছাপা হয়ে যাবে!`
          }
          boss={host}
          bossExpression={won ? 'celebrating_hype' : 'sarcastic_smirk'}
          scoreLabel="EYE SCORE"
          scoreValue={`${score} / 600`}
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
    <main className="w-full max-w-3xl mx-auto px-3 sm:px-6 pt-2 pb-8 flex-1 flex flex-col gap-4">
      {/* Header */}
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

        <div className="flex items-center gap-2 font-mono text-xs font-black">
          <span className="px-3 py-1.5 rounded-xl bg-[#4F46E5] text-white border-2 border-[#18181B]">
            ROUND {roundIdx + 1}/{TOTAL_ROUNDS}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#FFC93C] text-[#18181B] border-2 border-[#18181B]">
            SCORE: {score}
          </span>
        </div>
      </div>

      {/* Main Card */}
      <div className="brutal-card rounded-3xl p-4 sm:p-6 bg-[#FFFBF2] border-[3px] border-[#18181B] shadow-[6px_6px_0px_#18181B] flex flex-col gap-4">
        {phase === 'ready' ? (
          <div className="py-5 text-center space-y-4">
            <img
              src={host.expressions.sarcastic_smirk}
              alt={host.satireName}
              draggable={false}
              className="w-28 h-28 mx-auto object-contain"
            />
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#4F46E5] text-white font-mono text-[11px] font-black">
                <Eye className="w-3.5 h-3.5" />
                <span>6 DESIGNER EYE PUZZLES · MAX 600 PTS</span>
              </span>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-[#18181B]">
                Pixel-Eye Alignment Test
              </h1>
              <p className="text-sm text-[#3F3F46] max-w-lg mx-auto">
                মেজো সাহেব তোর <b>Graphic Designer চোখ</b> পরীক্ষা করবে! ৬টা আলাদা ভিজ্যুয়াল
                পাজল—ভিন্ন কালার সোয়াচ, লোগো সেন্টার, Comic Sans ধরা, বাঁকা ব্যানার সোজা করা,
                Pantone ম্যাচ আর গ্রিড ডিটেকশন!
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn px-8 py-3 rounded-2xl bg-[#4F46E5] hover:bg-[#4338CA] text-white font-display font-black text-base cursor-pointer"
            >
              Start Eye Exam!
            </button>
          </div>
        ) : (
          <>
            {/* Round Header */}
            <div className="flex items-center justify-between gap-3 pb-2 border-b-2 border-dashed border-[#E4E4E7]">
              <h2 className="font-display font-black text-base sm:text-xl text-[#18181B]">
                {ROUND_TITLES[roundIdx]}
              </h2>
              <span className="font-mono text-[11px] font-bold text-[#71717A] shrink-0">
                Max 100 PTS
              </span>
            </div>

            {/* ROUND 0: Odd Swatch Out (4x4) */}
            {roundIdx === 0 && (
              <div className="space-y-3">
                <p className="text-xs sm:text-sm font-semibold text-[#52525B] text-center">
                  ১৬টা সোয়াচের মধ্যে <b>১টার শেড একটু আলাদা</b>—সেই আলাদা টাইলটা খুঁজে ক্লিক কর!
                </p>
                <div className="grid grid-cols-4 gap-2.5 max-w-[340px] mx-auto">
                  {Array.from({ length: 16 }, (_, idx) => {
                    const isOdd = idx === seed.oddIndex;
                    const lightness = isOdd ? 52 + seed.oddDeltaL : 52;
                    const showCorrect = feedback !== null && isOdd;
                    const showWrong = feedback !== null && pickedTile === idx && !isOdd;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={feedback !== null}
                        onClick={() => handlePickSwatch(idx)}
                        style={{
                          backgroundColor: `hsl(${seed.oddBaseHue}, 78%, ${lightness}%)`,
                        }}
                        className={`aspect-square rounded-2xl border-[2.5px] transition-transform cursor-pointer ${
                          showCorrect
                            ? 'border-[#16A34A] ring-4 ring-[#B8EA14] scale-105'
                            : showWrong
                            ? 'border-[#E11D48] ring-4 ring-[#FCA5A5]'
                            : 'border-[#18181B] hover:scale-105 active:scale-95'
                        }`}
                        aria-label={`Color swatch ${idx + 1}`}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* ROUND 1: Center the Logo */}
            {roundIdx === 1 && (
              <div className="space-y-4">
                <p className="text-xs sm:text-sm font-semibold text-[#52525B] text-center">
                  স্লাইডার বা <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#18181B] font-mono text-[11px]">←</kbd>{' '}
                  <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#18181B] font-mono text-[11px]">→</kbd> দিয়ে{' '}
                  <b>V&amp;C.exe</b> লোগোটাকে আর্টবোর্ডের একদম মাঝখানে বসাও!
                </p>
                <div className="relative h-44 rounded-2xl bg-[#140E24] border-[2.5px] border-[#18181B] overflow-hidden flex items-center">
                  {/* True Center Reveal Laser */}
                  {feedback !== null && (
                    <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] bg-[#B8EA14] z-20 shadow-[0_0_12px_#B8EA14]" />
                  )}
                  <div
                    style={{ left: `${centerVal}%` }}
                    className="absolute -translate-x-1/2 px-4 py-2.5 rounded-xl bg-[#FFC93C] border-[2.5px] border-[#18181B] shadow-[4px_4px_0px_#FF5A36] select-none"
                  >
                    <span className="font-display font-black text-lg sm:text-xl text-[#18181B] whitespace-nowrap">
                      V&amp;C.exe
                    </span>
                  </div>
                </div>

                {!feedback && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCenterVal((v) => Math.max(10, v - 1))}
                        className="px-3 py-1.5 rounded-lg bg-white border-2 border-[#18181B] font-mono text-xs font-black cursor-pointer"
                      >
                        -1%
                      </button>
                      <input
                        type="range"
                        min={10}
                        max={90}
                        value={centerVal}
                        onChange={(e) => setCenterVal(Number(e.target.value))}
                        className="flex-1 accent-[#4F46E5] cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => setCenterVal((v) => Math.min(90, v + 1))}
                        className="px-3 py-1.5 rounded-lg bg-white border-2 border-[#18181B] font-mono text-xs font-black cursor-pointer"
                      >
                        +1%
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleLockCenter}
                      className="brutal-btn w-full py-2.5 rounded-xl bg-[#18181B] text-[#B8EA14] font-display font-black text-sm cursor-pointer"
                    >
                      Lock Center Alignment!
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ROUND 2: Spot Comic Sans */}
            {roundIdx === 2 && (
              <div className="space-y-3">
                <p className="text-xs sm:text-sm font-semibold text-[#52525B] text-center">
                  ৪টা বিলবোর্ড ড্রাফটের মধ্যে <b>১টায় ক্লায়েন্ট লুকিয়ে Comic Sans বসিয়ে দিয়েছে</b>—ওটা ধরে ক্লিক কর!
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {BILLBOARD_CARDS.map((card, idx) => {
                    const isComic = idx === seed.comicIndex;
                    const showCorrect = feedback !== null && isComic;
                    const showWrong = feedback !== null && pickedTile === idx && !isComic;
                    return (
                      <button
                        key={card.title}
                        type="button"
                        disabled={feedback !== null}
                        onClick={() => handlePickFont(idx)}
                        style={{
                          fontFamily: isComic
                            ? '"Comic Sans MS", "Chalkboard SE", "Comic Neue", cursive'
                            : '"Plus Jakarta Sans", system-ui, sans-serif',
                        }}
                        className={`p-4 rounded-2xl border-[2.5px] bg-white text-left transition-transform cursor-pointer ${
                          showCorrect
                            ? 'border-[#16A34A] ring-4 ring-[#B8EA14] bg-[#F0FDF4]'
                            : showWrong
                            ? 'border-[#E11D48] ring-4 ring-[#FCA5A5]'
                            : 'border-[#18181B] shadow-[3px_3px_0px_#18181B] hover:-translate-y-0.5'
                        }`}
                      >
                        <div className="text-lg sm:text-xl font-black text-[#18181B] tracking-tight">
                          {card.title}
                        </div>
                        <div className="text-xs font-bold text-[#71717A] mt-1">{card.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ROUND 3: Straighten Crooked Banner */}
            {roundIdx === 3 && (
              <div className="space-y-4">
                <p className="text-xs sm:text-sm font-semibold text-[#52525B] text-center">
                  ব্যানারটা বাঁকা হয়ে আছে! স্লাইডার বা তীর চিহ্ন দিয়ে একদম <b>০° সোজা</b> করো!
                </p>
                <div className="relative h-48 rounded-2xl bg-[#18181B] border-[2.5px] border-[#18181B] flex items-center justify-center overflow-hidden">
                  {feedback !== null && (
                    <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[3px] bg-[#B8EA14] z-20 shadow-[0_0_12px_#B8EA14]" />
                  )}
                  <div
                    style={{ transform: `rotate(${tiltVal}deg)` }}
                    className="px-6 py-4 rounded-2xl bg-gradient-to-r from-[#FF5A36] to-[#F59E0B] border-[3px] border-white shadow-xl text-white text-center select-none"
                  >
                    <div className="font-display font-black text-xl sm:text-2xl tracking-tight">
                      DHAKA AGENCY FEST 2026
                    </div>
                    <div className="font-mono text-[11px] font-bold opacity-90">
                      FINAL_APPROVED_PRINT.PDF
                    </div>
                  </div>
                </div>

                {!feedback && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setTiltVal((v) => Math.max(-18, v - 1))}
                        className="px-3 py-1.5 rounded-lg bg-white border-2 border-[#18181B] font-mono text-xs font-black cursor-pointer"
                      >
                        -1°
                      </button>
                      <input
                        type="range"
                        min={-18}
                        max={18}
                        value={tiltVal}
                        onChange={(e) => setTiltVal(Number(e.target.value))}
                        className="flex-1 accent-[#FF5A36] cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => setTiltVal((v) => Math.min(18, v + 1))}
                        className="px-3 py-1.5 rounded-lg bg-white border-2 border-[#18181B] font-mono text-xs font-black cursor-pointer"
                      >
                        +1°
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleLockTilt}
                      className="brutal-btn w-full py-2.5 rounded-xl bg-[#18181B] text-[#FFC93C] font-display font-black text-sm cursor-pointer"
                    >
                      Lock Straight Angle!
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ROUND 4: Match Brand Hue */}
            {roundIdx === 4 && (
              <div className="space-y-4">
                <p className="text-xs sm:text-sm font-semibold text-[#52525B] text-center">
                  বামের <b>Client Brand Swatch</b>-এর সাথে ডানের তোর সোয়াচের রং হুবহু মিলিয়ে দে!
                </p>
                <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
                  <div className="space-y-1.5 text-center">
                    <div
                      style={{ backgroundColor: `hsl(${seed.targetHue}, 82%, 52%)` }}
                      className="h-32 rounded-2xl border-[3px] border-[#18181B] shadow-[4px_4px_0px_#18181B]"
                    />
                    <span className="font-mono text-xs font-black text-[#18181B]">
                      CLIENT SWATCH
                    </span>
                  </div>
                  <div className="space-y-1.5 text-center">
                    <div
                      style={{ backgroundColor: `hsl(${hueVal}, 82%, 52%)` }}
                      className="h-32 rounded-2xl border-[3px] border-[#18181B] shadow-[4px_4px_0px_#18181B]"
                    />
                    <span className="font-mono text-xs font-black text-[#4F46E5]">
                      YOUR SWATCH
                    </span>
                  </div>
                </div>

                {!feedback && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setHueVal((v) => (v - 2 + 360) % 360)}
                        className="px-3 py-1.5 rounded-lg bg-white border-2 border-[#18181B] font-mono text-xs font-black cursor-pointer"
                      >
                        -2°
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={359}
                        value={hueVal}
                        onChange={(e) => setHueVal(Number(e.target.value))}
                        style={{
                          background:
                            'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
                        }}
                        className="flex-1 h-3 rounded-full appearance-none cursor-pointer border border-[#18181B]"
                      />
                      <button
                        type="button"
                        onClick={() => setHueVal((v) => (v + 2) % 360)}
                        className="px-3 py-1.5 rounded-lg bg-white border-2 border-[#18181B] font-mono text-xs font-black cursor-pointer"
                      >
                        +2°
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleLockHue}
                      className="brutal-btn w-full py-2.5 rounded-xl bg-[#18181B] text-[#B8EA14] font-display font-black text-sm cursor-pointer"
                    >
                      Lock Brand Color!
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ROUND 5: Find the Unaligned Grid Card */}
            {roundIdx === 5 && (
              <div className="space-y-3">
                <p className="text-xs sm:text-sm font-semibold text-[#52525B] text-center">
                  ৩×৩ পোর্টফোলিও গ্রিডের <b>১টা কার্ড গ্রিড থেকে সরে গেছে</b>—সঠিক কার্ডটা ক্লিক কর!
                </p>
                <div className="p-4 rounded-2xl bg-[#18181B] max-w-[360px] mx-auto">
                  <div className="grid grid-cols-3 gap-3">
                    {Array.from({ length: 9 }, (_, idx) => {
                      const isOff = idx === seed.misalignedIndex;
                      const showCorrect = feedback !== null && isOff;
                      const showWrong = feedback !== null && pickedTile === idx && !isOff;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={feedback !== null}
                          onClick={() => handlePickGrid(idx)}
                          style={
                            isOff
                              ? { transform: `translate(${seed.misalignDx}px, ${seed.misalignDy}px)` }
                              : undefined
                          }
                          className={`aspect-square rounded-xl border-2 flex flex-col items-center justify-center font-mono text-xs font-black transition-colors cursor-pointer ${
                            showCorrect
                              ? 'bg-[#B8EA14] border-white text-[#18181B] ring-4 ring-[#B8EA14]'
                              : showWrong
                              ? 'bg-[#E11D48] border-white text-white'
                              : 'bg-[#FFFBF2] border-[#FFC93C] text-[#18181B] hover:bg-[#FEF3C7]'
                          }`}
                        >
                          <Sparkles className="w-4 h-4 mb-1 text-[#4F46E5]" />
                          <span>CARD 0{idx + 1}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Round Feedback Banner */}
            {feedback && (
              <div className="rounded-2xl bg-[#18181B] text-white p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-center sm:text-left">
                  <div className="inline-flex items-center gap-1.5 font-display font-black text-base text-[#B8EA14]">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{feedback.headline}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-white/85 mt-0.5">{feedback.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={handleNext}
                  className="brutal-btn shrink-0 px-5 py-2.5 rounded-xl bg-[#FFC93C] hover:bg-[#FBBF24] text-[#18181B] font-display font-black text-sm cursor-pointer"
                >
                  {roundIdx + 1 >= TOTAL_ROUNDS ? 'See Final Result →' : 'Next Puzzle →'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
