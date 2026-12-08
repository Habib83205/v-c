import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, CheckCheck, Flame, Heart, Plane, Send } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';

interface SeenOrReplyGameProps {
  bestScore: number;
  onComplete: (score: number, xpEarned: number, pointsDelta: number) => XpAwardSummary;
  onBackToHub: () => void;
  onOpenProfile: () => void;
}

interface ChatCard {
  id: string;
  senderIdx: number;
  time: string;
  text: string;
  shouldReply: boolean;
  goodQuip: string;
  badQuip: string;
}

const CHAT_POOL: ChatCard[] = [
  {
    id: 'c1',
    senderIdx: 1,
    time: '4:45 PM',
    text: 'ক্যান্টিনে গরম সিঙ্গাড়া আর দুধ-চা এসেছে—একদম ফ্রি! দ্রুত আসো!',
    shouldReply: true,
    goodQuip: 'দারুণ! সবার আগে দুইটা সিঙ্গাড়া দখল করে নিয়েছিস!',
    badQuip: 'ফ্রি সিঙ্গাড়া মিস করলি?! তোর ডিজাইনার কার্ড বাতিল হওয়া উচিত!',
  },
  {
    id: 'c2',
    senderIdx: 0,
    time: 'Fri 8:15 AM',
    text: 'শুক্রবার সকাল—ভাই, ওই ব্যানারটার ওপেন PSD ফাইলটা একটু পাঠাও তো!',
    shouldReply: false,
    goodQuip: 'সাবাস! নোটিফিকেশন থেকেই পড়ে ফ্লাইট মোড অন—প্রো সার্ভাইভার!',
    badQuip: 'শুক্রবার রিপ্লাই দিলি?! এখন সারাদিন রিসাইজ কর!',
  },
  {
    id: 'c3',
    senderIdx: 0,
    time: '11:30 AM',
    text: 'অফিশিয়াল নোটিশ: প্রবল বৃষ্টির কারণে আজকে অফিস বন্ধ (Rain Day)!',
    shouldReply: true,
    goodQuip: 'আলহামদুলিল্লাহ বলে সাথে সাথে কম্বল মুড়ি দিয়েছিস!',
    badQuip: 'অফিস বন্ধের মেসেজে ফ্লাইট মোড মেরে ভিজে অফিসে চলে এলি!',
  },
  {
    id: 'c4',
    senderIdx: 1,
    time: '5:14 PM',
    text: 'ব্যাগ নামাও—মাত্র ৫ মিনিটের একটা আর্জেন্ট চেঞ্জ এসেছে, বসো!',
    shouldReply: false,
    goodQuip: 'স্মার্ট মুভ! ৫:১৪-র ফাঁদ এড়িয়ে লিফটে উঠে পড়েছিস!',
    badQuip: '৫ মিনিটের কাজ এখন রাত ৯:৩০ পর্যন্ত চলবে!',
  },
  {
    id: 'c5',
    senderIdx: 2,
    time: '10:52 PM',
    text: '🎤 Voice message (07:24) — “ভাই, একটা ছোট্ট ফিডব্যাক দিচ্ছি শোনো...”',
    shouldReply: false,
    goodQuip: '৭ মিনিটের ভয়েস নোট এভয়েড করে নিজের কান আর রাত বাঁচালি!',
    badQuip: '৭ মিনিট শুনে জানলি শুধু বাটনের রঙ লাল থেকে গাঢ় লাল করতে হবে!',
  },
  {
    id: 'c6',
    senderIdx: 0,
    time: '3:05 PM',
    text: 'সবার মাসের স্যালারি ব্যাংক অ্যাকাউন্টে ঢুকে গেছে—চেক করে কনফার্ম করো!',
    shouldReply: true,
    goodQuip: '০.২ সেকেন্ডে “Received Sir!”—একেই বলে প্রফেশনাল স্পিড!',
    badQuip: 'স্যালারির মেসেজ ইগনোর করলি?! বড় সাহেব ভাবছে তোর টাকা লাগবে না!',
  },
  {
    id: 'c7',
    senderIdx: 3,
    time: '11:40 PM',
    text: 'ফেসবুক, স্টোরি, বিলবোর্ডসহ ৩২টা সাইজ কাল সকাল ৯টার আগে রেডি লাগবে!',
    shouldReply: false,
    goodQuip: 'রাত ১২টায় ওয়াইফাই অফ করে জীবন বাঁচিয়েছিস!',
    badQuip: 'রিপ্লাই দিয়েই ফেঁসে গেছিস—কফি বানা, আজ ঘুম নাই!',
  },
  {
    id: 'c8',
    senderIdx: 2,
    time: '3:55 PM',
    text: 'আজকে ক্লায়েন্ট মিটিং ক্যানসেল—বিকাল ৪টায় সবাই বাসায় চলে যাও!',
    shouldReply: true,
    goodQuip: '“ওকে বস!” লিখে ১০ সেকেন্ডে পিসি শাটডাউন!',
    badQuip: 'মেসেজ না দেখে সন্ধ্যা ৭টা পর্যন্ত একা অফিসে বসে রইলি!',
  },
  {
    id: 'c9',
    senderIdx: 0,
    time: '9:18 PM',
    text: 'আমার ভাগ্নে Canva দিয়ে একটা লোগো বানাইছে—ওটা একটু ভেক্টর করে দাও তো!',
    shouldReply: false,
    goodQuip: 'ভাগ্নের Canva ট্র্যাপ থেকে একদম নিঞ্জা স্টাইলে বেঁচে গেছিস!',
    badQuip: 'এখন ৮০ পিক্সেল স্ক্রিনশট পেন টুল দিয়ে ট্রেস কর সারারাত!',
  },
  {
    id: 'c10',
    senderIdx: 3,
    time: '1:20 PM',
    text: 'নতুন MacBook আর ৩২-ইঞ্চি 4K মনিটর এসেছে—কে নিবা দ্রুত নাম লেখো!',
    shouldReply: true,
    goodQuip: 'বুম!! নতুন ম্যাকবুক বুক করে নিয়েছিস!',
    badQuip: 'রিপ্লাই না দেওয়ায় ম্যাকবুকটা আরেকজন নিয়ে চলে গেল!',
  },
  {
    id: 'c11',
    senderIdx: 2,
    time: '10:05 PM',
    text: 'বাজেট একদম কম, তবে এই কাজটা করলে বিশাল এক্সপোজার আর পোর্টফোলিও ভ্যালু পাবা!',
    shouldReply: false,
    goodQuip: 'এক্সপোজার দিয়ে বাসাভাড়া হয় না—দারুণ এভয়েড করেছিস!',
    badQuip: 'এক্সপোজারের লোভে পড়ে ফ্রি ক্যাম্পেইন হাতে নিয়ে নিলি!',
  },
  {
    id: 'c12',
    senderIdx: 1,
    time: '2:10 PM',
    text: 'আজকে টিমের সবাইকে কাচ্চি বিরিয়ানি ট্রিট—কে কোন প্লেট খাবা জানাও!',
    shouldReply: true,
    goodQuip: '“এক্সট্রা আলুসহ কাচ্চি!”—সঠিক সময়ে সঠিক রিপ্লাই!',
    badQuip: 'কাচ্চি ট্রিট মিস করে এখন বিস্কুট খা!',
  },
];

function shuffleCards(): ChatCard[] {
  const copy = [...CHAT_POOL];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function SeenOrReplyGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: SeenOrReplyGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [deck, setDeck] = useState<ChatCard[]>(() => shuffleCards());
  const [idx, setIdx] = useState(0);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [timerPct, setTimerPct] = useState(100);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const streakRef = useRef(0);
  const idxRef = useRef(0);
  const phaseRef = useRef<'ready' | 'playing' | 'ended'>('ready');

  const currentCard = useMemo(() => deck[idx] ?? deck[0], [deck, idx]);

  const finishGame = useCallback(() => {
    if (phaseRef.current === 'ended') return;
    phaseRef.current = 'ended';
    setPhase('ended');
    soundEngine.stopAllSfx();

    const final = Math.max(0, scoreRef.current);
    const xp = 95 + Math.round(final * 0.45);
    const pts = final >= 240 ? Math.round(final * 0.48) : final >= 120 ? 60 : -25;

    if (final >= 240) {
      soundEngine.playAchievement();
    } else {
      soundEngine.playClip('haha', 0.9, 0, true);
    }

    setIsNewBest(final > bestScore);
    const awarded = onComplete(final, xp, pts);
    setReward(awarded);
  }, [bestScore, onComplete]);

  const startGame = () => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    const fresh = shuffleCards();
    setDeck(fresh);
    scoreRef.current = 0;
    livesRef.current = 3;
    streakRef.current = 0;
    idxRef.current = 0;
    phaseRef.current = 'playing';

    setIdx(0);
    setLives(3);
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
    setTimerPct(100);
    setFeedback(null);
    setReward(null);
    setPhase('playing');
  };

  useEffect(() => {
    return () => {
      phaseRef.current = 'ended';
      soundEngine.stopAllSfx();
    };
  }, []);

  const handleDecision = useCallback(
    (choseReply: boolean | 'timeout') => {
      if (phaseRef.current !== 'playing') return;
      const card = deck[idxRef.current];
      if (!card) return;

      soundEngine.stopAllSfx();
      const isCorrect = choseReply !== 'timeout' && choseReply === card.shouldReply;

      if (isCorrect) {
        streakRef.current += 1;
        const gain = 25 + Math.min(25, streakRef.current * 5);
        scoreRef.current += gain;
        setStreak(streakRef.current);
        setScore(scoreRef.current);
        setCorrectCount((c) => c + 1);
        setFeedback({ text: `✅ +${gain} · ${card.goodQuip}`, ok: true });
        soundEngine.playClip('ding', 0.9, 0);
      } else {
        streakRef.current = 0;
        livesRef.current = Math.max(0, livesRef.current - 1);
        setStreak(0);
        setLives(livesRef.current);
        setFeedback({
          text:
            choseReply === 'timeout'
              ? `⏰ টাইম আউট! ${card.badQuip}`
              : `💥 ভুল কল! ${card.badQuip}`,
          ok: false,
        });
        soundEngine.playClip('vine_boom', 0.9, 0);
      }

      if (livesRef.current <= 0 || idxRef.current + 1 >= deck.length) {
        window.setTimeout(() => finishGame(), 500);
        return;
      }

      idxRef.current += 1;
      setIdx(idxRef.current);
      setTimerPct(100);
    },
    [deck, finishGame]
  );

  // Per-message countdown bar (4.8s -> speeds down slightly to 3.2s)
  useEffect(() => {
    if (phase !== 'playing') return;
    const durationMs = Math.max(3200, 4800 - idx * 140);
    const start = performance.now();

    const interval = window.setInterval(() => {
      if (phaseRef.current !== 'playing') return;
      const elapsed = performance.now() - start;
      const pct = Math.max(0, 100 - (elapsed / durationMs) * 100);
      setTimerPct(pct);
      if (pct <= 0) {
        window.clearInterval(interval);
        handleDecision('timeout');
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [phase, idx, handleDecision]);

  // Keyboard shortcuts: Left / A = Flight Mode, Right / D = Reply
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        e.preventDefault();
        handleDecision(false);
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDecision(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, handleDecision]);

  if (phase === 'ended') {
    const final = Math.max(0, score);
    return (
      <main className="w-full max-w-4xl mx-auto px-4 py-4 flex-1 flex flex-col justify-center">
        <MiniGameResultCard
          gameTitle="BOSS CHAT: SEEN OR REPLY?"
          headline={
            correctCount >= 10
              ? 'সিন-করে পালানোর গ্র্যান্ডমাস্টার!!'
              : correctCount >= 6
                ? 'অফিস গ্রুপ সার্ভাইভার!'
                : 'রাত ১১টার গ্রুপ চ্যাটে ফেঁসে গেছিস!'
          }
          roastQuote={
            correctCount >= 10
              ? `${correctCount}/${deck.length} সঠিক কল! সিঙ্গাড়া আর বেতন মিস করিসনি, অথচ ৭ মিনিটের ভয়েস নোটে একদম গায়েব!`
              : `${correctCount}/${deck.length} সঠিক! বড় সাহেব বলছে তোর লাস্ট-সিন অফ করা দেখে সন্দেহ বেড়েছে!`
          }
          boss={CHARACTERS[0]}
          bossExpression={correctCount >= 9 ? 'shocked' : 'sipping_tea'}
          scoreLabel="CHAT SCORE"
          scoreValue={`${final}`}
          bestValue={`${Math.max(bestScore, final)}`}
          isNewBest={isNewBest}
          reward={reward}
          onPlayAgain={startGame}
          onBackToHub={onBackToHub}
          onOpenProfile={onOpenProfile}
        />
      </main>
    );
  }

  const sender = CHARACTERS[currentCard.senderIdx];

  return (
    <main className="w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 flex-1 flex flex-col justify-center gap-4">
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
          <span className="px-2.5 py-1.5 rounded-xl bg-[#18181B] text-[#FFC93C]">
            MSG {idx + 1}/{deck.length}
          </span>
          <span className="px-2.5 py-1.5 rounded-xl bg-[#B8EA14] border-2 border-[#18181B] text-[#18181B]">
            {score} PTS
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

      <section className="brutal-card rounded-3xl overflow-hidden border-[3px] border-[#18181B]">
        {phase === 'ready' ? (
          <div className="p-6 sm:p-8 text-center space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-[#E11D48] text-white border-2 border-[#18181B] font-mono text-xs font-black">
              📱 WHATSAPP OFFICE GROUP SURVIVAL
            </span>
            <h1 className="font-display font-black text-2xl sm:text-4xl text-[#18181B]">
              Boss Chat: Seen or Reply?
            </h1>
            <p className="text-sm sm:text-base text-[#52525B] max-w-xl mx-auto leading-relaxed">
              অফিস গ্রুপে একের পর এক মেসেজ আসছে! <strong>ফ্রি সিঙ্গাড়া, কাচ্চি, স্যালারি বা ছুটি</strong> দেখলে সাথে সাথে{' '}
              <strong className="text-[#15803D]">✅ Reply (→)</strong> দাও—আর{' '}
              <strong>শুক্রবারের ওপেন ফাইল, ৫:১৪-র কাজ বা ৭ মিনিটের ভয়েস নোট</strong> এলে{' '}
              <strong className="text-[#E11D48]">✈️ Flight Mode (←)</strong> মারো!
            </p>
            <div className="flex justify-center">
              <img
                src={CHARACTERS[0].expressions.sipping_tea}
                alt="বড় সাহেব"
                className="w-32 h-32 object-contain"
              />
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn px-8 py-3.5 rounded-2xl bg-[#E11D48] hover:bg-[#BE123C] text-white font-display font-black text-lg cursor-pointer"
            >
              📱 গ্রুপ চ্যাট ওপেন করো! (Start)
            </button>
          </div>
        ) : (
          <div className="bg-[#0B141A] text-white">
            {/* Realistic Dark WhatsApp Group Header */}
            <div className="bg-[#202C33] px-4 py-3 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#FFC93C] border-2 border-[#18181B] flex items-center justify-center font-display font-black text-xs text-[#18181B]">
                  V&amp;C
                </div>
                <div className="text-left">
                  <div className="font-display font-extrabold text-sm text-white">
                    🔥 V&amp;C Creative Agency (Official)
                  </div>
                  <div className="font-mono text-[10px] text-[#25D366]">
                    {sender.satireName} typing...
                  </div>
                </div>
              </div>
              {streak >= 2 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FF5A36] font-mono text-[11px] font-black">
                  <Flame className="w-3.5 h-3.5" />
                  <span>{streak}x</span>
                </span>
              )}
            </div>

            {/* Shrinking Reaction Timer Bar */}
            <div className="w-full h-2 bg-black/50">
              <div
                className={`h-full transition-all duration-75 ${
                  timerPct > 45 ? 'bg-[#25D366]' : timerPct > 22 ? 'bg-[#FFC93C]' : 'bg-[#EF4444]'
                }`}
                style={{ width: `${timerPct}%` }}
              />
            </div>

            {/* Chat Canvas with Incoming Message Card */}
            <div className="p-5 sm:p-6 space-y-5 min-h-[290px] flex flex-col justify-between">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentCard.id}
                  initial={{ opacity: 0, y: 18, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -14, scale: 0.94 }}
                  transition={{ duration: 0.18 }}
                  className="flex items-start gap-3 text-left"
                >
                  <div
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 border-white/25 flex items-end justify-center overflow-hidden shrink-0"
                    style={{ backgroundColor: sender.surfaceTint }}
                  >
                    <img
                      src={sender.expressions.sarcastic_smirk}
                      alt={sender.satireName}
                      draggable={false}
                      className="w-[94%] h-[94%] object-contain object-bottom"
                    />
                  </div>

                  <div className="flex-1 rounded-2xl rounded-tl-sm bg-[#202C33] border border-white/15 p-4 shadow-lg">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-display font-extrabold text-xs text-[#FFC93C]">
                        {sender.satireName} ({sender.roleTitle})
                      </span>
                      <span className="font-mono text-[10px] text-white/55">{currentCard.time}</span>
                    </div>
                    <p className="font-display font-bold text-base sm:text-xl text-white leading-snug">
                      {currentCard.text}
                    </p>
                    <div className="mt-2 flex justify-end">
                      <CheckCheck className="w-4 h-4 text-[#53BDEB]" />
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Last Decision Roast Toast */}
              <div className="min-h-[34px] flex items-center justify-center">
                {feedback && (
                  <span
                    className={`px-3.5 py-1 rounded-full font-display font-bold text-xs sm:text-sm ${
                      feedback.ok
                        ? 'bg-[#25D366]/20 text-[#86EFAC] border border-[#25D366]/40'
                        : 'bg-[#EF4444]/20 text-[#FCA5A5] border border-[#EF4444]/40'
                    }`}
                  >
                    {feedback.text}
                  </span>
                )}
              </div>

              {/* 2 Big Swipe / Tap Decision Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleDecision(false)}
                  className="brutal-btn py-4 px-3 rounded-2xl bg-[#E11D48] hover:bg-[#BE123C] text-white font-display font-black text-sm sm:text-lg flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 cursor-pointer"
                >
                  <Plane className="w-5 h-5" />
                  <span>Seen &amp; পালাও! (←)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDecision(true)}
                  className="brutal-btn py-4 px-3 rounded-2xl bg-[#22C55E] hover:bg-[#16A34A] text-[#18181B] font-display font-black text-sm sm:text-lg flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 cursor-pointer"
                >
                  <Send className="w-5 h-5" />
                  <span>রিপ্লাই দাও! (→)</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
