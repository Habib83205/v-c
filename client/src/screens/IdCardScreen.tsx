import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Download,
  Printer,
  RotateCcw,
  Share2,
  Sparkles,
} from 'lucide-react';
import type { PlayerProfile } from '../../../shared/types';
import { resolvePlayerPortrait } from '../components/ProfileAvatar';
import {
  BORO_SAHEB_GRANT,
  CHOTO_SAHEB_GRANT,
  TOTAL_SIGNUP_GRANT,
  computeLevelInfo,
} from '../utils/progression';
import {
  downloadIdCardPng,
  getAgencyEmployeeCode,
  getBarcodeBars,
  shareIdCard,
} from '../utils/idCardExport';
import { soundEngine } from '../utils/sound';

interface IdCardScreenProps {
  profile: PlayerProfile;
  showSignupGrantBanner?: boolean;
  ctaLabel?: string;
  onContinue: () => void;
}

type PrintStage = 'printing' | 'stamping' | 'ready';

export function IdCardScreen({
  profile,
  showSignupGrantBanner = false,
  ctaLabel = 'Enter Agency & Start Game',
  onContinue,
}: IdCardScreenProps) {
  const [printRun, setPrintRun] = useState(0);
  const [stage, setStage] = useState<PrintStage>('printing');
  const [swingPulse, setSwingPulse] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);

  const displayName = profile.name.trim() || 'Unnamed Designer';
  const portrait = resolvePlayerPortrait(profile);
  const levelInfo = computeLevelInfo(profile.progress.totalXp);
  const empCode = useMemo(() => getAgencyEmployeeCode(displayName), [displayName]);
  const barcodeBars = useMemo(
    () => getBarcodeBars(`${displayName}-${empCode}`),
    [displayName, empCode]
  );

  const showToast = (msg: string) => {
    if (!msg) return;
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  // Choreographed thermal/PVC printer drop + subtle step ticks + Agency Rubber Stamp slam!
  useEffect(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setStage('printing');

    // Stepped printer feed sound ticks matching the card descending out of the top slot
    soundEngine.playClip('pop_click', 0.55, 120);
    soundEngine.playClip('pop_click', 0.55, 520);
    soundEngine.playClip('pop_click', 0.58, 940);
    soundEngine.playClip('pop_click', 0.6, 1360);
    soundEngine.playClip('whistle_zing', 0.5, 1750);

    const tStamp = window.setTimeout(() => {
      setStage('stamping');
      soundEngine.playClip('slap', 0.88, 40);
      soundEngine.playClip('ding', 0.92, 220);
    }, 2050);

    const tReady = window.setTimeout(() => {
      setStage('ready');
    }, 2650);

    timersRef.current = [tStamp, tReady];
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, [printRun]);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadIdCardPng(profile);
      soundEngine.playClip('ding', 0.95);
      showToast('High-res ID Card PNG downloaded!');
    } catch {
      soundEngine.playLogicalWrong();
      showToast('Download failed — try again.');
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    setSharing(true);
    try {
      const msg = await shareIdCard(profile);
      if (msg) {
        soundEngine.playClip('ding', 0.95);
        showToast(msg);
      }
    } catch {
      soundEngine.playLogicalWrong();
    } finally {
      setSharing(false);
    }
  };

  const handleReprint = () => {
    soundEngine.playClick();
    setPrintRun((n) => n + 1);
  };

  const handleCardTap = () => {
    if (stage === 'printing') return;
    soundEngine.playHoverPop();
    setSwingPulse((n) => n + 1);
  };

  const isStamped = stage === 'stamping' || stage === 'ready';

  return (
    <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-2 pb-8 flex-1 flex flex-col justify-center">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-center">
        {/* LEFT / MAIN: Purple Poster Stage with Printing + Hanging + Stamped PVC ID Card */}
        <section className="lg:col-span-7 flex flex-col items-center">
          <div className="relative w-full max-w-[460px] rounded-[28px] border-[3px] border-[#18181B] shadow-[6px_6px_0px_#18181B] overflow-hidden bg-gradient-to-br from-[#7230E6] via-[#6624D9] to-[#581CC4] pb-8 pt-0 select-none">
            {/* Top Mechanical ID Card Printer Slot */}
            <div className="relative z-30 w-full bg-[#18181B] border-b-[3px] border-[#18181B] px-4 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full border border-black ${
                    stage === 'printing'
                      ? 'bg-[#B8EA14] animate-ping'
                      : 'bg-[#2EC4B6]'
                  }`}
                />
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-white">
                  {stage === 'printing'
                    ? 'PRINTING OFFICIAL ID CARD...'
                    : stage === 'stamping'
                      ? 'STAMPING AGENCY SEAL...'
                      : 'V&C.EXE ID PRINTER · ISSUED'}
                </span>
              </div>
              <span className="font-mono text-[10px] font-bold text-[#B8EA14]">
                {empCode}
              </span>
            </div>

            {/* Dark Printer Feed Slot Lip */}
            <div
              aria-hidden="true"
              className="relative z-20 mx-auto w-44 h-2.5 rounded-b-xl bg-[#09090B] border-x-2 border-b-2 border-[#3F3F46] shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
            />

            {/* Background Decorative Studio Poster Elements (exact reference vibe) */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              {/* Top-left & bottom-right subtle dot grids */}
              <div className="absolute top-14 left-4 grid grid-cols-6 gap-1.5 opacity-25">
                {Array.from({ length: 24 }).map((_, i) => (
                  <span key={`tl-${i}`} className="w-1 h-1 rounded-full bg-white" />
                ))}
              </div>
              <div className="absolute bottom-4 right-5 grid grid-cols-6 gap-1.5 opacity-25">
                {Array.from({ length: 24 }).map((_, i) => (
                  <span key={`br-${i}`} className="w-1 h-1 rounded-full bg-white" />
                ))}
              </div>

              {/* Oversized Ps / Photoshop / Ai / Illustrator background type */}
              <span className="absolute -right-2 top-12 font-display font-black text-[110px] leading-none text-white/15 rotate-6">
                Ps
              </span>
              <span
                className="absolute inset-x-0 top-28 text-center font-display font-bold text-[74px] leading-none text-transparent rotate-3 whitespace-nowrap"
                style={{ WebkitTextStroke: '1.5px rgba(255,255,255,0.22)' }}
              >
                Photoshop
              </span>
              <span className="absolute left-3 bottom-3 font-display font-black text-[104px] leading-none text-white/15 -rotate-12">
                Ai
              </span>
              <span
                className="absolute left-28 bottom-5 font-display font-semibold text-[42px] leading-none text-transparent -rotate-6"
                style={{ WebkitTextStroke: '1.2px rgba(255,255,255,0.24)' }}
              >
                Illustrator
              </span>

              {/* Flowing acid-lime bezier squiggle */}
              <svg
                viewBox="0 0 460 120"
                className="absolute inset-x-0 bottom-24 w-full h-28 opacity-95"
                fill="none"
              >
                <path
                  d="M-10 82 C 38 45, 58 104, 112 72 C 185 28, 320 62, 375 76 C 412 86, 438 52, 470 22"
                  stroke="#B8EA14"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>

              {/* Big acid-lime jagged starburst behind left side of ID card */}
              <svg
                viewBox="0 0 220 220"
                className="absolute -left-6 top-[40%] w-48 h-48 -translate-y-1/2 drop-shadow-[0_6px_12px_rgba(0,0,0,0.16)]"
              >
                <polygon
                  fill="#B8EA14"
                  points="110,8 128,62 184,34 156,88 212,108 158,128 188,182 132,156 112,212 92,158 36,184 64,130 8,110 62,90 34,36 90,64"
                />
              </svg>
            </div>

            {/* HANGING LANYARD + SWIVEL CLASP + PVC ID CARD (Prints smoothly top-to-bottom & swings!) */}
            <div className="relative z-10 flex justify-center -mt-2">
              <motion.div
                key={`print-${printRun}`}
                initial={{ y: -560, rotate: -4 }}
                animate={{
                  y: [-560, -420, -285, -155, -55, 0],
                  rotate: [-4.2, 3.8, -3.2, 2.5, -1.6, 0.8, 0],
                }}
                transition={{
                  y: {
                    duration: 2.05,
                    times: [0, 0.22, 0.44, 0.68, 0.88, 1],
                    ease: ['easeOut', 'easeInOut', 'easeOut', 'easeInOut', 'easeOut'],
                  },
                  rotate: {
                    duration: 2.8,
                    ease: 'easeOut',
                  },
                }}
                style={{ transformOrigin: 'top center' }}
                className="flex flex-col items-center"
              >
                {/* Continuous gentle pendulum sway + tap swing pulse */}
                <motion.div
                  key={`sway-${swingPulse}`}
                  animate={
                    swingPulse > 0
                      ? { rotate: [0, -5.5, 4.2, -2.6, 1.4, -0.6, 0] }
                      : { rotate: [-0.8, 0.8, -0.8] }
                  }
                  transition={
                    swingPulse > 0
                      ? { duration: 1.5, ease: 'easeOut' }
                      : { duration: 4.2, repeat: Infinity, ease: 'easeInOut', delay: 2.3 }
                  }
                  style={{ transformOrigin: 'top center' }}
                  onClick={handleCardTap}
                  title="Tap ID card to swing!"
                  className="flex flex-col items-center cursor-pointer"
                >
                  {/* Acid-Lime Woven Lanyard Strap */}
                  <div className="relative w-14 h-20 bg-gradient-to-r from-[#9AD60A] via-[#BAEE18] to-[#92CC08] border-x border-black/15 flex flex-col items-center justify-between py-2.5 shadow-md">
                    {/* Tiny black starburst emblem */}
                    <svg viewBox="0 0 32 32" className="w-5 h-5">
                      <polygon
                        fill="#18181B"
                        points="16,2 19,10 27,6 22,14 30,16 22,19 26,27 18,22 16,30 13,22 5,26 10,18 2,16 10,13 6,5 14,10"
                      />
                    </svg>
                    {/* Metallic rivet dot */}
                    <span className="w-3 h-3 rounded-full bg-gradient-to-br from-white via-[#D4D4D8] to-[#52525B] border border-[#18181B] shadow-inner" />
                  </div>

                  {/* Realistic Chrome Swivel Clasp SVG hooking into card slot */}
                  <svg
                    viewBox="0 0 110 118"
                    className="w-[74px] h-[78px] -mt-2 -mb-6 z-20 drop-shadow-[0_4px_6px_rgba(0,0,0,0.35)]"
                  >
                    <defs>
                      <linearGradient id="metalGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#71717A" />
                        <stop offset="35%" stopColor="#F4F4F5" />
                        <stop offset="65%" stopColor="#A1A1AA" />
                        <stop offset="100%" stopColor="#3F3F46" />
                      </linearGradient>
                    </defs>
                    {/* Triangular D-ring */}
                    <path
                      d="M18 10 L92 10 L55 54 Z"
                      fill="none"
                      stroke="#18181B"
                      strokeWidth="12"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M18 10 L92 10 L55 54 Z"
                      fill="none"
                      stroke="url(#metalGrad)"
                      strokeWidth="7"
                      strokeLinejoin="round"
                    />
                    {/* Swivel barrel */}
                    <rect
                      x="43"
                      y="46"
                      width="24"
                      height="18"
                      rx="5"
                      fill="url(#metalGrad)"
                      stroke="#18181B"
                      strokeWidth="2.5"
                    />
                    {/* Lobster clasp body + curved hook */}
                    <path
                      d="M44 64 L66 64 L71 96 C72 114, 38 114, 41 94 L49 94 C48 105, 62 105, 62 95 L44 95 Z"
                      fill="url(#metalGrad)"
                      stroke="#18181B"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                  </svg>

                  {/* CREAM PVC ID CARD */}
                  <div className="relative w-[268px] sm:w-[292px] rounded-[22px] bg-[#F5F3E7] border border-black/15 shadow-[0_22px_36px_rgba(18,6,48,0.48)] px-5 pt-4 pb-5 text-left">
                    {/* Punch Slot at top center */}
                    <div className="mx-auto w-14 h-3.5 rounded-full bg-[#6624D9] border border-black/20 shadow-inner mb-3" />

                    {/* Stacked Editorial Header ("official / graphic / designer.") */}
                    <div className="pl-2 mb-3.5 leading-[0.88]">
                      <div className="font-display font-semibold text-base sm:text-lg text-[#18181B] tracking-tight">
                        official
                      </div>
                      <div className="font-display font-black text-[42px] sm:text-[46px] text-[#18181B] tracking-[-0.04em]">
                        graphic
                      </div>
                      <div className="font-display font-medium text-[34px] sm:text-[38px] text-[#18181B] tracking-[-0.03em] flex items-baseline">
                        <span>designer</span>
                        <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#B4E812] ml-1 shrink-0" />
                      </div>
                    </div>

                    {/* Middle Grid: Designer Tools Left + Lime Portrait Frame Right */}
                    <div className="flex gap-3 items-stretch">
                      {/* Left Designer Tool Column + Hairline */}
                      <div className="w-8 pr-2 border-r border-[#18181B]/30 flex flex-col items-center justify-between py-1 shrink-0">
                        <span className="w-6 h-6 rounded-[5px] bg-[#18181B] text-white font-display font-extrabold text-[11px] flex items-center justify-center">
                          Ps
                        </span>
                        <span className="w-6 h-6 rounded-[5px] bg-[#B8EA14] text-[#18181B] font-display font-extrabold text-[11px] flex items-center justify-center">
                          Ai
                        </span>
                        {/* Pen Nib SVG */}
                        <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#18181B]" fill="currentColor">
                          <path d="M12 2L19 13L15.5 21H8.5L5 13L12 2ZM12 10.5C11.17 10.5 10.5 11.17 10.5 12C10.5 12.83 11.17 13.5 12 13.5C12.83 13.5 13.5 12.83 13.5 12C13.5 11.17 12.83 10.5 12 10.5Z" />
                        </svg>
                        {/* Type [T] dotted icon */}
                        <span className="w-5 h-5 border border-dashed border-[#18181B] font-serif font-extrabold text-xs text-[#18181B] flex items-center justify-center">
                          T
                        </span>
                        {/* Crop icon */}
                        <svg
                          viewBox="0 0 24 24"
                          className="w-5 h-5 text-[#18181B]"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                        >
                          <path d="M6 2v14a2 2 0 0 0 2 2h14" />
                          <path d="M18 22V8a2 2 0 0 0-2-2H2" />
                        </svg>
                      </div>

                      {/* Right Portrait + Name + Designation */}
                      <div className="flex-1 min-w-0 flex flex-col">
                        {/* Acid-Lime Studio Portrait Frame — Uploaded Photo OR Unique Chibi Designer Avatar */}
                        <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-[radial-gradient(circle_at_50%_42%,#C8F724_0%,#A3DF0B_60%,#79B604_100%)] flex items-end justify-center shadow-inner">
                          <img
                            src={portrait.src}
                            alt={displayName}
                            draggable={false}
                            className={
                              portrait.isCustomPhoto
                                ? 'w-full h-full object-cover'
                                : 'w-[94%] h-[94%] object-contain object-bottom drop-shadow-[0_4px_6px_rgba(24,24,27,0.22)]'
                            }
                          />
                        </div>

                        {/* Player Name with Acid-Lime Highlighter Bar */}
                        <div className="mt-3">
                          <div className="relative inline-block max-w-full">
                            <span
                              aria-hidden="true"
                              className="absolute inset-x-0 bottom-0.5 h-2.5 rounded-sm bg-[#B8EA14]"
                            />
                            <h2 className="relative font-display font-extrabold text-lg sm:text-xl text-[#141417] leading-tight truncate pr-1">
                              {displayName}
                            </h2>
                          </div>
                          <p className="text-xs sm:text-[13px] font-semibold text-[#3F3F46] leading-tight mt-0.5 truncate">
                            {profile.designation}
                          </p>
                          <p className="text-[10px] font-bold text-[#71717A] mt-0.5 truncate">
                            {profile.copingStyle} · LV.{levelInfo.level}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Barcode + Vertical Divider + Agency Motto */}
                    <div className="mt-4 pt-2 flex items-center gap-3">
                      <div className="flex-1">
                        <div className="flex items-stretch h-7 gap-[1.5px] overflow-hidden">
                          {barcodeBars.map((w, i) => (
                            <span
                              key={i}
                              className={i % 2 === 0 ? 'bg-[#18181B]' : 'bg-transparent'}
                              style={{ width: `${w * 1.6}px` }}
                            />
                          ))}
                        </div>
                        <span className="block font-mono text-[8.5px] font-bold text-[#52525B] mt-0.5 tracking-wider">
                          {empCode}
                        </span>
                      </div>

                      <div className="pl-2.5 border-l border-[#18181B]/30 text-[9.5px] font-semibold text-[#27272A] leading-tight shrink-0">
                        <div>Talent installed.</div>
                        <div>Opportunity</div>
                        <div>pending.</div>
                      </div>
                    </div>

                    {/* Small acid-lime starburst hugging bottom-right corner */}
                    <svg
                      viewBox="0 0 80 80"
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-5 bottom-9 w-12 h-12"
                    >
                      <polygon
                        fill="#B8EA14"
                        points="40,4 47,26 68,16 55,36 76,44 54,50 64,71 44,58 36,78 30,56 9,66 22,46 2,38 24,32 14,11 34,24"
                      />
                    </svg>

                    {/* OFFICIAL AGENCY RUBBER SEAL / STAMP — SLAMS DOWN AFTER PRINT! */}
                    {isStamped && (
                      <motion.div
                        initial={{ scale: 2.4, opacity: 0, rotate: -32 }}
                        animate={{ scale: [2.4, 0.92, 1], opacity: 0.94, rotate: -14 }}
                        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                        className="pointer-events-none absolute right-2 bottom-16 z-20"
                      >
                        <svg viewBox="0 0 140 140" className="w-[86px] h-[86px] sm:w-[92px] sm:h-[92px]">
                          <circle cx="70" cy="70" r="64" fill="rgba(245,243,231,0.78)" />
                          <circle
                            cx="70"
                            cy="70"
                            r="60"
                            fill="none"
                            stroke="#E11D48"
                            strokeWidth="4.5"
                          />
                          <circle
                            cx="70"
                            cy="70"
                            r="52"
                            fill="none"
                            stroke="#E11D48"
                            strokeWidth="1.8"
                            strokeDasharray="5 3"
                          />
                          <circle
                            cx="70"
                            cy="70"
                            r="34"
                            fill="none"
                            stroke="#E11D48"
                            strokeWidth="1.6"
                          />
                          <defs>
                            <path id="sealTopArc" d="M 22,70 A 48,48 0 1,1 118,70" />
                            <path id="sealBotArc" d="M 118,70 A 48,48 0 1,1 22,70" />
                          </defs>
                          <text
                            fill="#E11D48"
                            fontSize="9.2"
                            fontWeight="800"
                            fontFamily="JetBrains Mono, monospace"
                            letterSpacing="1"
                          >
                            <textPath href="#sealTopArc" startOffset="50%" textAnchor="middle">
                              ★ V&amp;C.EXE AGENCY ★
                            </textPath>
                          </text>
                          <text
                            fill="#E11D48"
                            fontSize="8.8"
                            fontWeight="800"
                            fontFamily="JetBrains Mono, monospace"
                            letterSpacing="0.8"
                          >
                            <textPath href="#sealBotArc" startOffset="50%" textAnchor="middle">
                              APPROVED · 5:15 PM
                            </textPath>
                          </text>
                          <rect x="10" y="54" width="120" height="32" rx="6" fill="#E11D48" />
                          <text
                            x="70"
                            y="75"
                            textAnchor="middle"
                            fill="#FFFBF2"
                            fontSize="16"
                            fontWeight="900"
                            fontFamily="Space Grotesk, sans-serif"
                            letterSpacing="1.4"
                          >
                            VERIFIED
                          </text>
                        </svg>
                      </motion.div>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Agency ID Card Controls — Download, Share, Re-Print & Start Game */}
        <motion.aside
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, delay: 0.12 }}
          className="lg:col-span-5 brutal-card rounded-3xl p-5 sm:p-6 flex flex-col gap-4 text-left"
        >
          <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-[#B8EA14] border-2 border-[#18181B]">
            <Printer className="w-3.5 h-3.5 text-[#18181B]" strokeWidth={2.5} />
            <span className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#18181B]">
              Official Agency ID Issued
            </span>
          </div>

          <div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#18181B] leading-tight">
              অভিনন্দন {displayName}! তোর এজেন্সি ID প্রিন্ট হয়ে গেছে!
            </h1>
            <p className="mt-2 text-sm text-[#52525B] leading-relaxed">
              সিল-ছাপ্পড় মেরে অফিশিয়ালি এজেন্সিতে জয়েনিং কনফার্ম! চাইলে ID কার্ডটা ডাউনলোড বা
              শেয়ার করে ফ্লেক্স করতে পারিস—তারপর বড় সাহেবের রোস্টের জন্য ঢুকে পড়।
            </p>
          </div>

          {/* First-Signup Agency Grants Card (500 Boro Saheb + 250 Choto Saheb = 750 PTS) */}
          <div className="rounded-2xl bg-[#18181B] text-white border-2 border-[#18181B] shadow-[4px_4px_0px_#B8EA14] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#B8EA14]">
                {showSignupGrantBanner ? '🎉 First Signup Bonus Credited!' : 'Agency Points Wallet'}
              </span>
              <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-[#B8EA14] text-[#18181B]">
                {profile.progress.points ?? TOTAL_SIGNUP_GRANT} PTS
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
              <div className="rounded-xl bg-white/10 px-2.5 py-1.5 flex items-center justify-between">
                <span className="text-[#D4D4D8]">বড় সাহেবের Grant</span>
                <span className="font-mono text-[#FFC93C]">+{BORO_SAHEB_GRANT}</span>
              </div>
              <div className="rounded-xl bg-white/10 px-2.5 py-1.5 flex items-center justify-between">
                <span className="text-[#D4D4D8]">ছোট সাহেবের Grant</span>
                <span className="font-mono text-[#2EC4B6]">+{CHOTO_SAHEB_GRANT}</span>
              </div>
            </div>
            <div className="font-mono text-[10px] text-[#A1A1AA] flex flex-wrap items-center justify-between gap-1 pt-0.5 border-t border-white/15">
              <span>Total Signup Grant: +{TOTAL_SIGNUP_GRANT} PTS</span>
              <span className="text-[#B8EA14]">3x Earn · 1.2x Close (70–90%) · -45 Wrong</span>
            </div>
          </div>

          {/* Mini ID Summary Box */}
          <div className="rounded-2xl bg-[#FFFBF2] border-2 border-[#18181B] p-3.5 space-y-1.5 font-mono text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-[#71717A]">ID CODE</span>
              <span className="font-extrabold text-[#18181B]">{empCode}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#71717A]">ROLE</span>
              <span className="font-extrabold text-[#18181B] truncate">{profile.designation}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#71717A]">SUPERPOWER</span>
              <span className="font-extrabold text-[#18181B] truncate">{profile.copingStyle}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#71717A]">SEAL STATUS</span>
              <span className="font-extrabold text-[#E11D48]">
                {isStamped ? 'VERIFIED BY বড় সাহেব ✓' : 'PRINTING...'}
              </span>
            </div>
          </div>

          {/* Download & Share Actions */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={downloading}
              onClick={() => void handleDownload()}
              className="brutal-btn inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#FFC93C] hover:bg-[#FBBF24] text-[#18181B] font-display font-extrabold text-xs sm:text-sm cursor-pointer"
            >
              <Download className="w-4 h-4" strokeWidth={2.5} />
              <span>{downloading ? 'Saving...' : 'Download PNG'}</span>
            </button>

            <button
              type="button"
              disabled={sharing}
              onClick={() => void handleShare()}
              className="brutal-btn inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#D6F7F3] hover:bg-[#99F6E4] text-[#18181B] font-display font-extrabold text-xs sm:text-sm cursor-pointer"
            >
              <Share2 className="w-4 h-4" strokeWidth={2.5} />
              <span>{sharing ? 'Sharing...' : 'Share Card'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleReprint}
            className="inline-flex items-center justify-center gap-1.5 text-xs font-mono font-bold text-[#52525B] hover:text-[#18181B] cursor-pointer py-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>আবার প্রিন্ট অ্যানিমেশন দেখো (Re-Print)</span>
          </button>

          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#18181B] text-[#B8EA14] font-mono text-xs font-bold"
            >
              <Check className="w-3.5 h-3.5" strokeWidth={3} />
              <span>{toast}</span>
            </motion.div>
          )}

          {/* Primary Enter Agency & Start Game Button */}
          <motion.button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onContinue();
            }}
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.985 }}
            className="brutal-btn mt-1 w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-[#FF5A36] hover:bg-[#FF461F] text-white font-display font-extrabold text-base sm:text-lg cursor-pointer"
          >
            <Sparkles className="w-4 h-4" strokeWidth={2.5} />
            <span>{ctaLabel}</span>
            <ArrowRight className="w-5 h-5" strokeWidth={2.75} />
          </motion.button>
        </motion.aside>
      </div>
    </main>
  );
}
