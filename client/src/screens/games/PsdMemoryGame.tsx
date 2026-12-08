import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, FolderSearch, Layers, Timer } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';

interface PsdMemoryGameProps {
  bestScore: number;
  onComplete: (score: number, xpEarned: number, pointsDelta: number) => XpAwardSummary;
  onBackToHub: () => void;
  onOpenProfile: () => void;
}

interface DeckCard {
  uid: number;
  pairId: string;
  fileName: string;
  subtitle: string;
  emoji: string;
  accent: string;
  bg: string;
  matched: boolean;
}

const PAIR_TEMPLATES = [
  {
    pairId: 'v1',
    fileName: 'Final_v1.psd',
    subtitle: 'প্রথম ড্রাফট',
    emoji: '📘',
    accent: '#2563EB',
    bg: '#EFF6FF',
  },
  {
    pairId: 'real',
    fileName: 'Final_REAL.psd',
    subtitle: 'আসল ফাইনাল',
    emoji: '🟣',
    accent: '#7C3AED',
    bg: '#F5F3FF',
  },
  {
    pairId: 'last',
    fileName: 'Final_LAST.ai',
    subtitle: 'শেষের শেষ',
    emoji: '🟧',
    accent: '#EA580C',
    bg: '#FFF7ED',
  },
  {
    pairId: 'cha',
    fileName: 'Dudh_Cha.jpg',
    subtitle: '৪টার ব্রেক',
    emoji: '☕',
    accent: '#B45309',
    bg: '#FEF3C7',
  },
  {
    pairId: 'singara',
    fileName: 'Free_Singara.png',
    subtitle: 'অফিস ট্রিট',
    emoji: '🥟',
    accent: '#D97706',
    bg: '#FFFBEB',
  },
  {
    pairId: 'exit',
    fileName: 'Exit_515.exe',
    subtitle: 'লিফট মিশন',
    emoji: '🏃',
    accent: '#0D9488',
    bg: '#F0FDFA',
  },
];

const GAME_SECONDS = 50;

function buildShuffledDeck(): DeckCard[] {
  const doubled = [...PAIR_TEMPLATES, ...PAIR_TEMPLATES].map((tpl, i) => ({
    ...tpl,
    uid: i,
    matched: false,
  }));
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = doubled[i];
    doubled[i] = doubled[j];
    doubled[j] = tmp;
  }
  return doubled;
}

export function PsdMemoryGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: PsdMemoryGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [deck, setDeck] = useState<DeckCard[]>(() => buildShuffledDeck());
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const [moves, setMoves] = useState(0);
  const [matches, setMatches] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);
  const [wonAll, setWonAll] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const flipTimerRef = useRef<number | null>(null);
  const endedRef = useRef(false);
  const matchesRef = useRef(0);
  const movesRef = useRef(0);
  const bestStreakRef = useRef(0);

  const host = CHARACTERS[3]; // কচি সাহেব

  const finishGame = useCallback(
    (clearedAll: boolean, remainingSec: number) => {
      if (endedRef.current) return;
      endedRef.current = true;
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
        flipTimerRef.current = null;
      }
      soundEngine.stopAllSfx();

      const matchedCount = matchesRef.current;
      const moveBonus = clearedAll ? Math.max(0, (18 - movesRef.current) * 18) : 0;
      const timeBonus = clearedAll ? remainingSec * 8 : 0;
      const streakBonus = bestStreakRef.current * 25;
      const total = Math.max(0, matchedCount * 65 + moveBonus + timeBonus + streakBonus);

      setWonAll(clearedAll);
      setFinalScore(total);
      setIsNewBest(total > bestScore);
      const xpEarned = Math.max(40, Math.round(total * 0.36));
      const ptsDelta = Math.max(15, Math.round(total / 5));
      const summary = onComplete(total, xpEarned, ptsDelta);
      setReward(summary);
      setPhase('ended');
      soundEngine.playClip(clearedAll ? 'yay_cheer' : 'sad_fail', 0.9, 0);
    },
    [bestScore, onComplete]
  );

  useEffect(() => {
    return () => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
      soundEngine.stopAllSfx();
    };
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          finishGame(false, 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase, finishGame]);

  const startGame = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
    endedRef.current = false;
    matchesRef.current = 0;
    movesRef.current = 0;
    bestStreakRef.current = 0;
    setDeck(buildShuffledDeck());
    setFlippedIndices([]);
    setLocked(false);
    setMoves(0);
    setMatches(0);
    setStreak(0);
    setBestStreak(0);
    setTimeLeft(GAME_SECONDS);
    setWonAll(false);
    setFinalScore(0);
    setReward(null);
    setIsNewBest(false);
    setPhase('playing');
  }, []);

  const handleCardClick = (index: number) => {
    if (phase !== 'playing' || locked) return;
    const target = deck[index];
    if (!target || target.matched || flippedIndices.includes(index)) return;

    soundEngine.playClick();
    const nextFlipped = [...flippedIndices, index];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      const [firstIdx, secondIdx] = nextFlipped;
      const firstCard = deck[firstIdx];
      const secondCard = deck[secondIdx];
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      movesRef.current = nextMoves;

      if (firstCard.pairId === secondCard.pairId) {
        soundEngine.playClip('ding', 0.85, 0);
        const nextMatches = matches + 1;
        const nextStreak = streak + 1;
        matchesRef.current = nextMatches;
        bestStreakRef.current = Math.max(bestStreakRef.current, nextStreak);
        setMatches(nextMatches);
        setStreak(nextStreak);
        setBestStreak(bestStreakRef.current);

        setDeck((prev) =>
          prev.map((c, idx) =>
            idx === firstIdx || idx === secondIdx ? { ...c, matched: true } : c
          )
        );
        setFlippedIndices([]);

        if (nextMatches >= PAIR_TEMPLATES.length) {
          flipTimerRef.current = window.setTimeout(() => {
            finishGame(true, timeLeft);
          }, 420);
        }
      } else {
        setLocked(true);
        setStreak(0);
        flipTimerRef.current = window.setTimeout(() => {
          setFlippedIndices([]);
          setLocked(false);
        }, 680);
      }
    }
  };

  if (phase === 'ended') {
    return (
      <main className="w-full max-w-3xl mx-auto px-4 py-4 flex-1 flex items-center justify-center">
        <MiniGameResultCard
          gameTitle="FIND FINAL_FINAL.PSD"
          headline={
            wonAll
              ? 'Desktop Folder Organizer Legend!'
              : 'Wrong PSD Sent to Print!'
          }
          roastQuote={
            wonAll
              ? `মাত্র ${moves} চালে আর ${timeLeft}s হাতে রেখে ৬ জোড়া ফাইল খুঁজে বের করেছিস! কচি সাহেব আজকে তোর ডেস্কটপ দেখে মুগ্ধ!`
              : `সময় শেষ! ${matches}/6 জোড়া মিলেছে—কচি সাহেব ভুল করে Final_v1.psd ক্লায়েন্টকে মেইল করে দিয়েছে!`
          }
          boss={host}
          bossExpression={wonAll ? 'celebrating_hype' : 'facepalm'}
          scoreLabel="MEMORY SCORE"
          scoreValue={`${finalScore} PTS`}
          bestValue={`${Math.max(bestScore, finalScore)} PTS`}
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

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-black">
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#18181B] text-[#FFC93C] border-2 border-[#18181B]">
            <Timer className="w-3.5 h-3.5" />
            <span>{timeLeft}s</span>
          </span>
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#B8EA14] text-[#18181B] border-2 border-[#18181B]">
            <Layers className="w-3.5 h-3.5" />
            <span>{matches}/6 PAIRS</span>
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-white text-[#18181B] border-2 border-[#18181B]">
            MOVES: {moves}
          </span>
          {bestStreak >= 2 && (
            <span className="px-2.5 py-1.5 rounded-xl bg-[#FF5A36] text-white border-2 border-[#18181B]">
              STREAK {streak > 0 ? streak : bestStreak}x
            </span>
          )}
        </div>
      </div>

      {/* Main Card */}
      <div className="brutal-card rounded-3xl p-4 sm:p-6 bg-[#FFFBF2] border-[3px] border-[#18181B] shadow-[6px_6px_0px_#18181B]">
        {phase === 'ready' ? (
          <div className="py-5 text-center space-y-4">
            <img
              src={host.expressions.evil_plotting}
              alt={host.satireName}
              draggable={false}
              className="w-28 h-28 mx-auto object-contain"
            />
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#7C3AED] text-white font-mono text-[11px] font-black">
                <FolderSearch className="w-3.5 h-3.5" />
                <span>4×3 DESKTOP MEMORY · 50 SECONDS</span>
              </span>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-[#18181B]">
                Find Final_FINAL.psd
              </h1>
              <p className="text-sm text-[#3F3F46] max-w-lg mx-auto">
                কচি সাহেবের ডেস্কটপে ১২টা এলোমেলো ফোল্ডার! ৫০ সেকেন্ডের মধ্যে সব{' '}
                <b>৬ জোড়া PSD, AI, চা আর সিঙ্গাড়া</b> ফাইল উল্টে-পাল্টে ম্যাচ করো—কম চালে জিতলে
                মেগা বোনাস!
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn px-8 py-3 rounded-2xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-display font-black text-base cursor-pointer"
            >
              Open Desktop Folder!
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
            {deck.map((card, idx) => {
              const isRevealed = card.matched || flippedIndices.includes(idx);
              return (
                <button
                  key={card.uid}
                  type="button"
                  onClick={() => handleCardClick(idx)}
                  disabled={card.matched || locked}
                  style={{ perspective: '900px' }}
                  className="aspect-[4/4.3] w-full cursor-pointer focus:outline-none"
                  aria-label={isRevealed ? card.fileName : `Hidden desktop folder ${idx + 1}`}
                >
                  <div
                    style={{
                      transformStyle: 'preserve-3d',
                      transform: isRevealed ? 'rotateY(180deg)' : 'rotateY(0deg)',
                      transition: 'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                    className="relative w-full h-full"
                  >
                    {/* CARD BACK (Hidden Desktop Folder) */}
                    <div
                      style={{ backfaceVisibility: 'hidden' }}
                      className="absolute inset-0 rounded-2xl bg-[#140E24] border-[2.5px] border-[#18181B] shadow-[3px_3px_0px_#18181B] flex flex-col items-center justify-center gap-1.5 p-2 hover:bg-[#1E1538] transition-colors"
                    >
                      <span className="text-2xl sm:text-3xl select-none">📁</span>
                      <span className="font-mono text-[10px] font-black text-[#FFC93C] tracking-wider">
                        FOLDER #{String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-mono text-[9px] text-white/50">V&amp;C.EXE</span>
                    </div>

                    {/* CARD FRONT (Revealed Agency File) */}
                    <div
                      style={{
                        backfaceVisibility: 'hidden',
                        transform: 'rotateY(180deg)',
                        backgroundColor: card.bg,
                        borderColor: card.matched ? '#16A34A' : '#18181B',
                      }}
                      className={`absolute inset-0 rounded-2xl border-[2.5px] shadow-[3px_3px_0px_#18181B] flex flex-col items-center justify-center p-2 text-center ${
                        card.matched ? 'ring-2 ring-[#B8EA14]' : ''
                      }`}
                    >
                      <span className="text-2xl sm:text-3xl select-none">{card.emoji}</span>
                      <span
                        className="mt-1 font-mono text-[10px] sm:text-[11px] font-black leading-tight break-all"
                        style={{ color: card.accent }}
                      >
                        {card.fileName}
                      </span>
                      <span className="mt-0.5 text-[10px] font-bold text-[#52525B]">
                        {card.subtitle}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
