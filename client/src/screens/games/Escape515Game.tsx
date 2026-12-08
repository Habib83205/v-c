import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, DoorOpen, Eye, Footprints, Heart, Timer } from 'lucide-react';
import type { PlayerProfile } from '../../../../shared/types';
import { CHARACTERS } from '../../data/characters';
import { ProfileAvatar } from '../../components/ProfileAvatar';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';

interface Escape515GameProps {
  playerProfile: PlayerProfile;
  bestScore: number;
  onComplete: (score: number, xpEarned: number, pointsDelta: number) => XpAwardSummary;
  onBackToHub: () => void;
  onOpenProfile: () => void;
}

type LightState = 'green' | 'warning' | 'red';

const CAUGHT_QUIPS = [
  'কই যাস?! ৫:১৪-তে মাত্র ৫ মিনিটের আর্জেন্ট চেঞ্জ এসেছে!',
  'ব্যাগ নামা! ৩২ সাইজে ব্যানার রিসাইজ না করে লিফটে ওঠা নিষেধ!',
  'ছোট সাহেবের সিসিটিভিতে ধরা খেয়েছিস—ফটোশপ আবার ওপেন কর!',
  'এখনো ৫:১৫ বাজেনি ভাই, আগে মেজো সাহেবের ফন্ট চেঞ্জ কর!',
];

const GAME_DURATION = 26;

export function Escape515Game({
  playerProfile,
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: Escape515GameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [progress, setProgress] = useState(0); // 0 .. 100
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [lives, setLives] = useState(3);
  const [light, setLight] = useState<LightState>('green');
  const [bossIdx, setBossIdx] = useState(1); // ছোট সাহেব / বড় সাহেব
  const [isHolding, setIsHolding] = useState(false);
  const [caughtMsg, setCaughtMsg] = useState<string | null>(null);
  const [escaped, setEscaped] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const progressRef = useRef(0);
  const livesRef = useRef(3);
  const timeRef = useRef(GAME_DURATION);
  const lightRef = useRef<LightState>('green');
  const holdingRef = useRef(false);
  const phaseRef = useRef<'ready' | 'playing' | 'ended'>('ready');
  const caughtCooldownRef = useRef(0);

  const finishGame = useCallback(
    (didEscape: boolean) => {
      if (phaseRef.current === 'ended') return;
      phaseRef.current = 'ended';
      holdingRef.current = false;
      setIsHolding(false);
      setPhase('ended');
      setEscaped(didEscape);
      soundEngine.stopAllSfx();

      const distScore = Math.round(progressRef.current * 2);
      const timeBonus = didEscape ? Math.round(timeRef.current * 8) : 0;
      const lifeBonus = didEscape ? livesRef.current * 45 : 0;
      const total = distScore + timeBonus + lifeBonus;
      const xp = didEscape ? 220 + Math.round(timeRef.current * 4) : 75 + Math.round(progressRef.current * 0.8);
      const pts = didEscape ? 140 + livesRef.current * 35 : Math.max(-30, Math.round(progressRef.current * 0.6) - 25);

      if (didEscape) {
        soundEngine.playAchievement();
      } else {
        soundEngine.playClip('sad_fail', 0.9, 0, true);
      }

      setFinalScore(total);
      setIsNewBest(total > bestScore);
      const awarded = onComplete(total, xp, pts);
      setReward(awarded);
    },
    [bestScore, onComplete]
  );

  const triggerCaught = useCallback(() => {
    const now = Date.now();
    if (now < caughtCooldownRef.current || phaseRef.current !== 'playing') return;
    caughtCooldownRef.current = now + 950;
    holdingRef.current = false;
    setIsHolding(false);

    soundEngine.stopAllSfx();
    soundEngine.playClip('vine_boom', 0.95, 0);
    soundEngine.playClip('haha', 0.9, 140, true);

    const quip = CAUGHT_QUIPS[Math.floor(Math.random() * CAUGHT_QUIPS.length)];
    setCaughtMsg(quip);

    progressRef.current = Math.max(0, progressRef.current - 16);
    setProgress(progressRef.current);

    livesRef.current = Math.max(0, livesRef.current - 1);
    setLives(livesRef.current);

    if (livesRef.current <= 0) {
      window.setTimeout(() => finishGame(false), 650);
    }
  }, [finishGame]);

  const startGame = () => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    progressRef.current = 0;
    livesRef.current = 3;
    timeRef.current = GAME_DURATION;
    lightRef.current = 'green';
    holdingRef.current = false;
    phaseRef.current = 'playing';
    caughtCooldownRef.current = 0;

    setProgress(0);
    setLives(3);
    setTimeLeft(GAME_DURATION);
    setLight('green');
    setBossIdx(Math.random() > 0.5 ? 1 : 0);
    setIsHolding(false);
    setCaughtMsg(null);
    setEscaped(false);
    setReward(null);
    setPhase('playing');
  };

  // Stop SFX cleanly on unmount
  useEffect(() => {
    return () => {
      phaseRef.current = 'ended';
      soundEngine.stopAllSfx();
    };
  }, []);

  // Main 20fps physics + countdown loop
  useEffect(() => {
    if (phase !== 'playing') return;
    const tick = window.setInterval(() => {
      if (phaseRef.current !== 'playing') return;

      timeRef.current = Math.max(0, +(timeRef.current - 0.05).toFixed(2));
      setTimeLeft(timeRef.current);
      if (timeRef.current <= 0) {
        finishGame(false);
        return;
      }

      if (holdingRef.current) {
        if (lightRef.current === 'red') {
          triggerCaught();
        } else {
          progressRef.current = Math.min(100, progressRef.current + 1.35);
          setProgress(progressRef.current);
          if (progressRef.current >= 100) {
            finishGame(true);
          }
        }
      }
    }, 50);

    return () => window.clearInterval(tick);
  }, [phase, finishGame, triggerCaught]);

  // Randomized Boss CCTV State Machine (Green -> Warning -> Red -> Green)
  useEffect(() => {
    if (phase !== 'playing') return;
    let timerId = 0;

    const scheduleNext = (current: LightState) => {
      if (phaseRef.current !== 'playing') return;
      if (current === 'green') {
        const ms = 1400 + Math.random() * 1400;
        timerId = window.setTimeout(() => {
          if (phaseRef.current !== 'playing') return;
          lightRef.current = 'warning';
          setLight('warning');
          soundEngine.playClip('quack_huh', 0.75, 0);
          scheduleNext('warning');
        }, ms);
      } else if (current === 'warning') {
        const ms = 560 + Math.random() * 240;
        timerId = window.setTimeout(() => {
          if (phaseRef.current !== 'playing') return;
          lightRef.current = 'red';
          setLight('red');
          setCaughtMsg(null);
          soundEngine.playClip('slap', 0.72, 0);
          if (holdingRef.current) {
            triggerCaught();
          }
          scheduleNext('red');
        }, ms);
      } else {
        const ms = 1250 + Math.random() * 950;
        timerId = window.setTimeout(() => {
          if (phaseRef.current !== 'playing') return;
          lightRef.current = 'green';
          setLight('green');
          setBossIdx((b) => (b === 1 ? 0 : 1));
          scheduleNext('green');
        }, ms);
      }
    };

    scheduleNext('green');
    return () => window.clearTimeout(timerId);
  }, [phase, triggerCaught]);

  // Keyboard support: Hold SPACE to run!
  useEffect(() => {
    if (phase !== 'playing') return;
    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        holdingRef.current = true;
        setIsHolding(true);
        if (lightRef.current === 'red') triggerCaught();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        holdingRef.current = false;
        setIsHolding(false);
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [phase, triggerCaught]);

  const boss = CHARACTERS[bossIdx];
  const bossExpr =
    light === 'red' ? 'funny_angry' : light === 'warning' ? 'shocked' : 'sipping_tea';

  if (phase === 'ended') {
    return (
      <main className="w-full max-w-4xl mx-auto px-4 py-4 flex-1 flex flex-col justify-center">
        <MiniGameResultCard
          gameTitle="5:15 PM OFFICE ESCAPE"
          headline={
            escaped
              ? 'লিফট ধরে ৫:১৫-তে সফলভাবে পালালি!!'
              : 'ধরা খেয়ে গেছিস! আবার ফটোশপ ওপেন কর!'
          }
          roastQuote={
            escaped
              ? 'সাবাস!! ছোট সাহেবের সিসিটিভি ফাঁকি দিয়ে ব্যাগ নিয়ে পালাতে পেরেছিস—আগামীকাল ৫:১৩-তেই আর্জেন্ট কাজ দেব!'
              : 'ব্যাগ কাঁধে নিয়েই ধরা খেলি! এখন এক কাপ চা খা আর ৩২ সাইজ ব্যানার রিসাইজ শুরু কর!'
          }
          boss={boss}
          bossExpression={escaped ? 'shocked' : 'laughing'}
          scoreLabel="ESCAPE SCORE"
          scoreValue={`${finalScore}`}
          bestValue={`${Math.max(bestScore, finalScore)}`}
          isNewBest={isNewBest}
          reward={reward}
          onPlayAgain={startGame}
          onBackToHub={onBackToHub}
          onOpenProfile={onOpenProfile}
        />
      </main>
    );
  }

  return (
    <main className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-3 flex-1 flex flex-col justify-center gap-4">
      {/* Header Bar */}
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

        <div className="flex items-center gap-2 font-mono text-xs font-extrabold">
          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#18181B] text-[#FFC93C]">
            <Timer className="w-3.5 h-3.5" />
            <span>{timeLeft.toFixed(1)}s</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border-2 border-[#18181B]">
            {Array.from({ length: 3 }).map((_, i) => (
              <Heart
                key={i}
                className={`w-4 h-4 ${
                  i < lives ? 'fill-[#E11D48] text-[#E11D48]' : 'text-[#D4D4D8]'
                }`}
              />
            ))}
          </span>
        </div>
      </div>

      {/* Main Game Stage */}
      <section className="brutal-card rounded-3xl p-5 sm:p-7 space-y-5 text-center">
        {phase === 'ready' ? (
          <div className="py-4 space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-[#FFC93C] border-2 border-[#18181B] font-mono text-xs font-black">
              ⏰ ঘড়িতে ৫:১৪ PM · RED LIGHT / GREEN LIGHT
            </span>
            <h1 className="font-display font-black text-2xl sm:text-4xl text-[#18181B]">
              5:15 PM Office Escape
            </h1>
            <p className="text-sm sm:text-base text-[#52525B] max-w-xl mx-auto leading-relaxed">
              সাহেবরা যখন <strong>সবুজ সিগন্যালে চা খাচ্ছে</strong> তখন বাটন চেপে ধরে (বা <kbd className="px-1.5 py-0.5 rounded bg-[#F4F4F5] border border-[#18181B] font-mono text-xs">SPACE</kbd> ধরে) লিফটের দিকে দৌড়াও!
              <strong> লাল আলো</strong> জ্বললেই হাত ছেড়ে স্ট্যাচু হয়ে যাও—নড়াচড়া করলেই আর্জেন্ট চেঞ্জে ধরা!
            </p>
            <div className="flex justify-center">
              <img
                src={CHARACTERS[1].expressions.checking_watch}
                alt="ছোট সাহেব"
                className="w-32 h-32 object-contain"
              />
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn px-8 py-3.5 rounded-2xl bg-[#FF5A36] hover:bg-[#FF461F] text-white font-display font-black text-lg cursor-pointer"
            >
              🏃 দৌড় শুরু করো! (Start Escape)
            </button>
          </div>
        ) : (
          <>
            {/* Boss CCTV Watch Status Banner */}
            <div
              className={`rounded-2xl border-[2.5px] border-[#18181B] p-4 flex flex-col sm:flex-row items-center justify-between gap-4 transition-colors duration-150 ${
                light === 'red'
                  ? 'bg-[#FFE4E6]'
                  : light === 'warning'
                    ? 'bg-[#FEF3C7]'
                    : 'bg-[#ECFCCB]'
              }`}
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-20 h-20 rounded-2xl bg-white border-2 border-[#18181B] flex items-end justify-center overflow-hidden shrink-0">
                  <img
                    src={boss.expressions[bossExpr]}
                    alt={boss.satireName}
                    draggable={false}
                    className="w-[94%] h-[94%] object-contain object-bottom"
                  />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 font-mono text-xs font-black uppercase">
                    <Eye className="w-4 h-4" />
                    <span>{boss.satireName} CCTV</span>
                  </div>
                  <h2
                    className={`font-display font-black text-xl sm:text-2xl ${
                      light === 'red'
                        ? 'text-[#B91C1C]'
                        : light === 'warning'
                          ? 'text-[#B45309]'
                          : 'text-[#15803D]'
                    }`}
                  >
                    {light === 'green'
                      ? '🟢 চা খাচ্ছে — এখন দৌড়াও!!'
                      : light === 'warning'
                        ? '🟡 ঘাড় ঘোরাচ্ছে — সাবধান, থামো!'
                        : '🔴 তাকিয়ে আছে!! নড়লেই ধরা!'}
                  </h2>
                </div>
              </div>

              <div
                className={`px-4 py-2 rounded-xl border-2 border-[#18181B] font-mono text-sm font-black ${
                  light === 'red'
                    ? 'bg-[#E11D48] text-white animate-pulse'
                    : light === 'warning'
                      ? 'bg-[#FFC93C] text-[#18181B]'
                      : 'bg-[#22C55E] text-[#18181B]'
                }`}
              >
                {light === 'green' ? 'SAFE · RUN!' : light === 'warning' ? 'HOLD ON...' : 'FREEZE!!'}
              </div>
            </div>

            {/* Caught Toast */}
            <AnimatePresence>
              {caughtMsg && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="rounded-xl bg-[#18181B] text-[#FFC93C] px-4 py-2 font-display font-bold text-sm"
                >
                  🚨 {caughtMsg}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Office Hallway Progress Track */}
            <div className="rounded-2xl bg-[#FFFBF2] border-2 border-[#18181B] p-4 space-y-2.5">
              <div className="flex items-center justify-between font-mono text-xs font-extrabold text-[#52525B]">
                <span>💻 YOUR DESK (0%)</span>
                <span className="text-[#18181B] text-sm">{Math.round(progress)}% ESCAPED</span>
                <span className="inline-flex items-center gap-1 text-[#15803D]">
                  <DoorOpen className="w-4 h-4" />
                  OFFICE LIFT (100%)
                </span>
              </div>

              <div className="relative h-14 rounded-xl bg-[#F4F4F5] border-2 border-[#18181B] overflow-hidden flex items-center px-2">
                <div
                  className="absolute left-0 inset-y-0 bg-[#B8EA14]/45 transition-all duration-75"
                  style={{ width: `${progress}%` }}
                />
                <div
                  className="relative z-10 transition-all duration-75"
                  style={{ marginLeft: `calc(${Math.min(88, progress)}%)` }}
                >
                  <ProfileAvatar
                    avatarId={playerProfile.avatarId}
                    designerAvatarIndex={playerProfile.designerAvatarIndex}
                    customPhotoUrl={playerProfile.customAvatarDataUrl}
                    size="sm"
                  />
                </div>
              </div>
            </div>

            {/* Big Hold / Tap Sprint Button */}
            <button
              type="button"
              onPointerDown={() => {
                holdingRef.current = true;
                setIsHolding(true);
                if (lightRef.current === 'red') triggerCaught();
              }}
              onPointerUp={() => {
                holdingRef.current = false;
                setIsHolding(false);
              }}
              onPointerLeave={() => {
                holdingRef.current = false;
                setIsHolding(false);
              }}
              onPointerCancel={() => {
                holdingRef.current = false;
                setIsHolding(false);
              }}
              className={`w-full py-5 rounded-2xl border-[3px] border-[#18181B] font-display font-black text-xl sm:text-2xl flex items-center justify-center gap-3 select-none touch-none cursor-pointer transition-all ${
                isHolding
                  ? 'bg-[#B8EA14] text-[#18181B] translate-y-1 shadow-[2px_2px_0px_#18181B]'
                  : 'bg-[#FFC93C] hover:bg-[#FBBF24] text-[#18181B] shadow-[5px_5px_0px_#18181B]'
              }`}
            >
              <Footprints className="w-7 h-7" strokeWidth={2.5} />
              <span>{isHolding ? 'দৌড়াচ্ছিস!! (RELEASE ON RED!)' : 'চেপে ধরে দৌড়াও (HOLD / SPACE)'}</span>
            </button>
          </>
        )}
      </section>
    </main>
  );
}
