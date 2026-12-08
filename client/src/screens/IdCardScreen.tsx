import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Download,
  Printer,
  RefreshCw,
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
  getQrMatrix,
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
  const [isFlipped, setIsFlipped] = useState(false);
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
  const qrMatrix = useMemo(
    () => getQrMatrix(`VNC-${empCode}-${profile.name}`),
    [empCode, profile.name]
  );

  const showToast = (msg: string) => {
    if (!msg) return;
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  // Choreographed PVC badge printer drop + step ticks + crimson agency seal slam
  useEffect(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setStage('printing');
    setIsFlipped(false);

    soundEngine.playClip('pop_click', 0.55, 120);
    soundEngine.playClip('pop_click', 0.55, 500);
    soundEngine.playClip('pop_click', 0.58, 900);
    soundEngine.playClip('pop_click', 0.6, 1300);
    soundEngine.playClip('whistle_zing', 0.5, 1700);

    const tStamp = window.setTimeout(() => {
      setStage('stamping');
      soundEngine.playClip('slap', 0.88, 40);
      soundEngine.playClip('ding', 0.92, 220);
    }, 2000);

    const tReady = window.setTimeout(() => {
      setStage('ready');
    }, 2600);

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
      showToast('Front + Back ID Card PNG downloaded!');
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

  const handleFlipCard = () => {
    if (stage === 'printing') return;
    soundEngine.playClip('whistle_zing', 0.55, 0);
    setIsFlipped((prev) => !prev);
  };

  const isStamped = stage === 'stamping' || stage === 'ready';

  return (
    <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-2 pb-8 flex-1 flex flex-col justify-center">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-center">
        {/* LEFT STAGE: Realistic Studio Showcase + Mechanical Printer + 3D Flippable Front/Back PVC ID Card */}
        <section className="lg:col-span-7 flex flex-col items-center">
          <div className="relative w-full max-w-[468px] rounded-[28px] border-[3px] border-[#18181B] shadow-[6px_6px_0px_#18181B] overflow-hidden bg-gradient-to-b from-[#130D24] via-[#1C1438] to-[#120C21] pb-6 pt-0 select-none">
            {/* Top Mechanical ID Printer Status Bar */}
            <div className="relative z-30 w-full bg-[#09090B] border-b-2 border-white/10 px-4 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    stage === 'printing'
                      ? 'bg-[#B8EA14] animate-ping'
                      : 'bg-[#2EC4B6]'
                  }`}
                />
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-white">
                  {stage === 'printing'
                    ? 'PRINTING PVC ID BADGE...'
                    : stage === 'stamping'
                      ? 'APPLYING OFFICIAL SEAL...'
                      : isFlipped
                        ? 'VIEWING BACK SIDE · CLICK TO FLIP'
                        : 'VIEWING FRONT SIDE · CLICK TO FLIP'}
                </span>
              </div>
              <span className="font-mono text-[10px] font-extrabold text-[#B8EA14]">
                {empCode}
              </span>
            </div>

            {/* Dark Printer Feed Slot */}
            <div
              aria-hidden="true"
              className="relative z-20 mx-auto w-48 h-2.5 rounded-b-xl bg-[#040406] border-x-2 border-b-2 border-white/15 shadow-[0_8px_18px_rgba(0,0,0,0.65)]"
            />

            {/* Subtle Studio Spotlight Glow behind Card */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full blur-[70px] opacity-35"
              style={{
                background: isFlipped
                  ? 'radial-gradient(circle, #FF5A36 0%, transparent 72%)'
                  : 'radial-gradient(circle, #B8EA14 0%, transparent 72%)',
              }}
            />

            {/* HANGING LANYARD + BRUSHED METAL CLASP + 3D FLIPPABLE REALISTIC PVC ID CARD */}
            <div className="relative z-10 flex flex-col items-center -mt-2">
              <motion.div
                key={`print-${printRun}`}
                initial={{ y: -560, rotate: -3.5 }}
                animate={{
                  y: [-560, -420, -280, -150, -50, 0],
                  rotate: [-3.5, 3.2, -2.5, 1.8, -1.0, 0.4, 0],
                }}
                transition={{
                  y: {
                    duration: 1.95,
                    times: [0, 0.22, 0.44, 0.68, 0.88, 1],
                    ease: ['easeOut', 'easeInOut', 'easeOut', 'easeInOut', 'easeOut'],
                  },
                  rotate: { duration: 2.6, ease: 'easeOut' },
                }}
                style={{ transformOrigin: 'top center' }}
                className="flex flex-col items-center"
              >
                {/* Woven Agency Lanyard Strap */}
                <div className="relative w-12 h-14 bg-gradient-to-r from-[#18181B] via-[#27272A] to-[#18181B] border-x border-white/15 flex flex-col items-center justify-between py-2 shadow-lg">
                  <span className="font-mono text-[7px] font-black tracking-widest text-[#B8EA14]">
                    V&amp;C.EXE
                  </span>
                  <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-white via-[#D4D4D8] to-[#52525B] border border-black" />
                </div>

                {/* Brushed Chrome Swivel Clasp */}
                <svg
                  viewBox="0 0 110 96"
                  className="w-[62px] h-[56px] -mt-1.5 -mb-5 z-20 drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
                >
                  <defs>
                    <linearGradient id="pvcClipGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#71717A" />
                      <stop offset="35%" stopColor="#F4F4F5" />
                      <stop offset="68%" stopColor="#A1A1AA" />
                      <stop offset="100%" stopColor="#3F3F46" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M22 8 L88 8 L55 44 Z"
                    fill="none"
                    stroke="#09090B"
                    strokeWidth="11"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M22 8 L88 8 L55 44 Z"
                    fill="none"
                    stroke="url(#pvcClipGrad)"
                    strokeWidth="6.5"
                    strokeLinejoin="round"
                  />
                  <rect
                    x="44"
                    y="38"
                    width="22"
                    height="15"
                    rx="4"
                    fill="url(#pvcClipGrad)"
                    stroke="#09090B"
                    strokeWidth="2.4"
                  />
                  <path
                    d="M45 53 L65 53 L69 78 C70 92, 40 92, 42 76 L50 76 C49 84, 61 84, 61 77 L45 77 Z"
                    fill="url(#pvcClipGrad)"
                    stroke="#09090B"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                </svg>

                {/* TRUE 3D PERSPECTIVE FLIP CONTAINER (CLICK CARD TO FLIP FRONT <-> BACK!) */}
                <div
                  style={{ perspective: '1300px' }}
                  className="w-[292px] sm:w-[314px] h-[468px] sm:h-[494px] cursor-pointer"
                  onClick={handleFlipCard}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleFlipCard();
                    }
                  }}
                  aria-label={isFlipped ? 'Flip ID card to Front Side' : 'Flip ID card to Back Side'}
                  title={isFlipped ? 'Click to flip to Front Side' : 'Click to flip to Back Side'}
                >
                  <motion.div
                    animate={{ rotateY: isFlipped ? 180 : 0 }}
                    transition={{ type: 'spring', stiffness: 210, damping: 22 }}
                    style={{ transformStyle: 'preserve-3d' }}
                    className="relative w-full h-full"
                  >
                    {/* ==================== FRONT SIDE OF REAL PVC ID CARD ==================== */}
                    <div
                      style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
                      className="absolute inset-0 rounded-[22px] bg-[#FFFDF7] border border-white/25 shadow-[0_24px_42px_rgba(0,0,0,0.58)] overflow-hidden flex flex-col justify-between text-left"
                    >
                      {/* Subtle glossy PVC sheen reflection */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/25 z-30"
                      />

                      {/* Dark Agency Top Header Band */}
                      <div className="relative bg-gradient-to-r from-[#120D22] to-[#26184C] px-4 pt-3 pb-3.5 text-white">
                        {/* Punch Slot */}
                        <div className="mx-auto w-14 h-3 rounded-full bg-[#130D24] border border-white/20 shadow-inner mb-2.5" />

                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="flex gap-1" aria-hidden="true">
                                <span className="w-2 h-2 rounded-full bg-[#FF5A36]" />
                                <span className="w-2 h-2 rounded-full bg-[#FFC93C]" />
                                <span className="w-2 h-2 rounded-full bg-[#2EC4B6]" />
                              </span>
                              <span className="font-display font-black text-base tracking-tight leading-none">
                                V&amp;C<span className="text-[#FFD43B]">.exe</span>
                              </span>
                            </div>
                            <span className="block font-mono text-[8px] font-bold tracking-widest text-white/65 mt-0.5">
                              CREATIVE AGENCY · DHAKA HQ
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded-md bg-[#B8EA14] text-[#18181B] font-mono text-[9.5px] font-black tracking-wider">
                            STAFF ID
                          </span>
                        </div>

                        {/* Acid-lime + Coral Dual Accent Rule */}
                        <div className="absolute inset-x-0 bottom-0 h-1.5 flex">
                          <span className="w-2/3 bg-[#B8EA14]" />
                          <span className="w-1/3 bg-[#FF5A36]" />
                        </div>
                      </div>

                      {/* Middle Portrait + Smart Gold RFID Chip + Identity */}
                      <div className="px-4 pt-3.5 pb-2 flex-1 flex flex-col items-center">
                        <div className="relative w-full flex items-center justify-center">
                          {/* Gold Smart Office RFID Chip */}
                          <div
                            aria-hidden="true"
                            className="absolute left-1 top-6 w-8 h-6 rounded-[5px] bg-gradient-to-br from-[#FDE047] via-[#F59E0B] to-[#FDE68A] border border-[#92400E] grid grid-cols-3 grid-rows-2 opacity-95 shadow-sm"
                          >
                            <span className="border-r border-b border-[#92400E]/50" />
                            <span className="border-r border-b border-[#92400E]/50" />
                            <span className="border-b border-[#92400E]/50" />
                            <span className="border-r border-[#92400E]/50" />
                            <span className="border-r border-[#92400E]/50" />
                            <span />
                          </div>

                          {/* Crisp Portrait Photo Frame */}
                          <div className="w-[132px] h-[132px] sm:w-[144px] sm:h-[144px] rounded-2xl border-[2.5px] border-[#18181B] shadow-[0_6px_14px_rgba(24,24,27,0.16)] overflow-hidden bg-[radial-gradient(circle_at_50%_40%,#D9F99D_0%,#A3E635_60%,#65A30D_100%)] flex items-end justify-center">
                            <img
                              src={portrait.src}
                              alt={displayName}
                              draggable={false}
                              className={
                                portrait.isCustomPhoto
                                  ? 'w-full h-full object-cover'
                                  : 'w-[94%] h-[94%] object-contain object-bottom'
                              }
                            />
                          </div>
                        </div>

                        {/* Name + Role Pill */}
                        <h2 className="mt-2.5 font-display font-black text-xl text-[#18181B] leading-tight text-center truncate max-w-full">
                          {displayName}
                        </h2>
                        <span className="mt-1 px-3 py-0.5 rounded-full bg-[#FF5A36] text-white font-mono text-[10px] font-extrabold uppercase tracking-wider">
                          {profile.designation}
                        </span>

                        {/* 2x2 Official Corporate Metadata Grid */}
                        <div className="mt-3 w-full grid grid-cols-2 gap-1.5">
                          <div className="rounded-lg bg-[#F4F2EA] border border-[#E4E2D8] px-2.5 py-1.5">
                            <span className="block font-mono text-[8px] font-bold text-[#71717A]">
                              EMPLOYEE ID
                            </span>
                            <span className="font-mono text-[11px] font-black text-[#18181B]">
                              {empCode}
                            </span>
                          </div>
                          <div className="rounded-lg bg-[#F4F2EA] border border-[#E4E2D8] px-2.5 py-1.5">
                            <span className="block font-mono text-[8px] font-bold text-[#71717A]">
                              DEPARTMENT
                            </span>
                            <span className="font-display text-[11px] font-extrabold text-[#18181B] truncate block">
                              Creative &amp; Design
                            </span>
                          </div>
                          <div className="rounded-lg bg-[#F4F2EA] border border-[#E4E2D8] px-2.5 py-1.5">
                            <span className="block font-mono text-[8px] font-bold text-[#71717A]">
                              AGENCY LEVEL
                            </span>
                            <span className="font-mono text-[11px] font-black text-[#18181B]">
                              LV. {levelInfo.level}
                            </span>
                          </div>
                          <div className="rounded-lg bg-[#F4F2EA] border border-[#E4E2D8] px-2.5 py-1.5">
                            <span className="block font-mono text-[8px] font-bold text-[#71717A]">
                              STATUS
                            </span>
                            <span className="font-mono text-[9.5px] font-black text-[#E11D48] truncate block">
                              OPPORTUNITY PENDING
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Bottom Barcode Footer */}
                      <div className="px-4 pb-3.5 pt-2 border-t border-[#E4E2D8] bg-[#FAF8F1]">
                        <div className="flex items-stretch h-6 gap-[1.5px] overflow-hidden pr-16">
                          {barcodeBars.map((w, i) => (
                            <span
                              key={i}
                              className={i % 2 === 0 ? 'bg-[#18181B]' : 'bg-transparent'}
                              style={{ width: `${w * 1.4}px` }}
                            />
                          ))}
                        </div>
                        <span className="block font-mono text-[8.5px] font-bold text-[#52525B] mt-0.5 tracking-wider">
                          {empCode} · FRONT PASS
                        </span>
                      </div>

                      {/* Official Crimson Agency Seal — Slams Down after Print! */}
                      {isStamped && (
                        <motion.div
                          initial={{ scale: 2.3, opacity: 0, rotate: -32 }}
                          animate={{ scale: [2.3, 0.92, 1], opacity: 0.94, rotate: -14 }}
                          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                          className="pointer-events-none absolute right-2 bottom-4 z-20"
                        >
                          <svg viewBox="0 0 140 140" className="w-[76px] h-[76px] sm:w-[82px] sm:h-[82px]">
                            <circle cx="70" cy="70" r="64" fill="rgba(255,253,247,0.82)" />
                            <circle cx="70" cy="70" r="60" fill="none" stroke="#E11D48" strokeWidth="4.5" />
                            <circle
                              cx="70"
                              cy="70"
                              r="52"
                              fill="none"
                              stroke="#E11D48"
                              strokeWidth="1.8"
                              strokeDasharray="5 3"
                            />
                            <circle cx="70" cy="70" r="34" fill="none" stroke="#E11D48" strokeWidth="1.6" />
                            <defs>
                              <path id="sealTopArc" d="M 22,70 A 48,48 0 1,1 118,70" />
                              <path id="sealBotArc" d="M 118,70 A 48,48 0 1,1 22,70" />
                            </defs>
                            <text fill="#E11D48" fontSize="9.2" fontWeight="800" fontFamily="JetBrains Mono, monospace" letterSpacing="1">
                              <textPath href="#sealTopArc" startOffset="50%" textAnchor="middle">
                                ★ V&amp;C.EXE AGENCY ★
                              </textPath>
                            </text>
                            <text fill="#E11D48" fontSize="8.8" fontWeight="800" fontFamily="JetBrains Mono, monospace" letterSpacing="0.8">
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

                    {/* ==================== BACK SIDE OF REAL PVC ID CARD (180° FLIPPED!) ==================== */}
                    <div
                      style={{
                        transform: 'rotateY(180deg)',
                        backfaceVisibility: 'hidden',
                        WebkitBackfaceVisibility: 'hidden',
                      }}
                      className="absolute inset-0 rounded-[22px] bg-[#17122B] text-white border border-white/20 shadow-[0_24px_42px_rgba(0,0,0,0.62)] overflow-hidden flex flex-col justify-between text-left"
                    >
                      {/* Top Punch Slot + Real Glossy Magnetic Stripe */}
                      <div>
                        <div className="pt-3 pb-2.5 flex justify-center">
                          <div className="w-14 h-3 rounded-full bg-[#09090B] border border-white/20 shadow-inner" />
                        </div>
                        {/* Authentic Dark Magnetic Stripe */}
                        <div className="w-full h-10 bg-[#06050A] border-y border-white/10 relative overflow-hidden">
                          <span className="block w-full h-1.5 bg-white/5 mt-2" />
                        </div>
                        <div className="w-full h-1 bg-[#B8EA14]" />
                      </div>

                      {/* Middle Agency Rules + Staff Emergency Metadata */}
                      <div className="px-4 py-3 flex-1 flex flex-col justify-between gap-2.5">
                        <div className="text-center font-mono text-[8.5px] font-extrabold tracking-widest text-[#B8EA14]">
                          OFFICIAL PROPERTY OF V&amp;C.EXE AGENCY · DHAKA
                        </div>

                        {/* Funny Agency Rules Card */}
                        <div className="rounded-xl bg-white/6 border border-white/12 p-2.5 space-y-1.5">
                          <div className="font-mono text-[9px] font-black text-[#FFD43B] tracking-wider">
                            AGENCY RULES &amp; TERMS
                          </div>
                          <ul className="space-y-1 text-[10.5px] text-[#E4E4E7] leading-snug">
                            <li>
                              <strong className="text-[#B8EA14]">01.</strong> অফিস শেষ ৫:১৫ PM — তবে
                              ৫:১৪-তে আর্জেন্ট চেঞ্জ এলে বসতেই হবে।
                            </li>
                            <li>
                              <strong className="text-[#B8EA14]">02.</strong> এই কার্ড হারালে বড়
                              সাহেবকে ২ কাপ দুধ-চা ও ৪টা সিঙ্গাড়া জরিমানা।
                            </li>
                            <li>
                              <strong className="text-[#B8EA14]">03.</strong> ট্যালেন্ট ইনস্টলড
                              থাকলেও ইনক্রিমেন্ট নেক্সট কোয়ার্টারে পেন্ডিং।
                            </li>
                          </ul>
                        </div>

                        {/* Compact Emergency / Superpower Rows */}
                        <div className="space-y-1 text-[10px]">
                          {[
                            ['SUPERPOWER', profile.copingStyle],
                            ['BLOOD GROUP', 'Cha+ (Milk Tea Positive)'],
                            ['IF FOUND', 'বড় সাহেবের ডেস্ক · ঢাকা HQ'],
                            ['PORTAL', 'vnc-exe.vercel.app'],
                          ].map(([k, v]) => (
                            <div
                              key={k}
                              className="rounded-md bg-white/5 px-2.5 py-1 flex items-center justify-between gap-2"
                            >
                              <span className="font-mono text-[8.5px] font-bold text-white/55 shrink-0">
                                {k}
                              </span>
                              <span className="font-bold text-[#FFFBF2] truncate text-right">
                                {v}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Authorized Signature Panel + Crisp QR Code Matrix */}
                        <div className="flex items-stretch gap-2">
                          <div className="flex-1 rounded-xl bg-[#FFFBF2] text-[#18181B] px-2.5 py-2 flex flex-col justify-between">
                            <span className="font-mono text-[7.5px] font-bold text-[#71717A]">
                              AUTHORIZED SIGNATURE
                            </span>
                            <div className="font-serif italic font-bold text-lg leading-none text-[#18181B] py-1">
                              Boro Saheb
                            </div>
                            <div className="border-t border-[#A1A1AA] pt-0.5 font-mono text-[7.5px] font-bold text-[#52525B]">
                              Managing Director · V&amp;C.exe
                            </div>
                          </div>

                          {/* Crisp Deterministic QR Code Block */}
                          <div
                            className="w-[74px] h-[74px] rounded-xl bg-white p-1.5 shrink-0 grid gap-0"
                            style={{
                              gridTemplateColumns: 'repeat(15, minmax(0, 1fr))',
                              gridTemplateRows: 'repeat(15, minmax(0, 1fr))',
                            }}
                          >
                            {qrMatrix.flatMap((row, r) =>
                              row.map((on, c) => (
                                <span
                                  key={`${r}-${c}`}
                                  className={on ? 'bg-[#18181B]' : 'bg-white'}
                                />
                              ))
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Bottom Coral Validity Strip */}
                      <div className="bg-[#FF5A36] px-3 py-2 text-center font-mono text-[8.5px] font-extrabold tracking-wider text-white">
                        VALID UNTIL: NEXT QUARTER INCREMENT · {empCode}
                      </div>
                    </div>
                  </motion.div>
                </div>
              </motion.div>

              {/* Interactive Flip Pill Indicator right underneath Card */}
              <button
                type="button"
                disabled={stage === 'printing'}
                onClick={handleFlipCard}
                className="mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white font-mono text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#B8EA14] transition-transform duration-300 ${isFlipped ? 'rotate-180' : ''}`} />
                <span>
                  {isFlipped
                    ? 'Back Side দেখাচ্ছে · ক্লিক করে Front Side দেখো'
                    : 'Front Side দেখাচ্ছে · ক্লিক করে Back Side দেখো'}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Agency ID Card Controls — Flip, Download Front+Back PNG, Share & Start Game */}
        <motion.aside
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, delay: 0.12 }}
          className="lg:col-span-5 brutal-card rounded-3xl p-5 sm:p-6 flex flex-col gap-4 text-left"
        >
          <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-[#B8EA14] border-2 border-[#18181B]">
            <Printer className="w-3.5 h-3.5 text-[#18181B]" strokeWidth={2.5} />
            <span className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#18181B]">
              Official PVC Staff Pass · 2-Sided
            </span>
          </div>

          <div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#18181B] leading-tight">
              অভিনন্দন {displayName}! তোর এজেন্সি ID প্রিন্ট হয়ে গেছে!
            </h1>
            <p className="mt-2 text-sm text-[#52525B] leading-relaxed">
              একদম আসল PVC অফিস কার্ডের মতো <strong>Front ও Back দুই সাইডেই</strong> প্রিন্ট হয়েছে!
              কার্ডের ওপর ক্লিক করলেই 3D ফ্লিপ হয়ে উল্টো পিঠের রুলস, ম্যাগনেটিক স্ট্রাইপ আর বড় সাহেবের সাইন দেখতে পারবি।
            </p>
          </div>

          {/* First-Signup Agency Grants Card */}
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
              <span className="text-[#B8EA14]">V&amp;C.exe Agency Wallet</span>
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
              <span className="text-[#71717A]">ACTIVE SIDE</span>
              <span className="font-extrabold text-[#4F46E5]">
                {isFlipped ? 'BACK SIDE (RULES & QR)' : 'FRONT SIDE (PHOTO & SEAL)'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#71717A]">SEAL STATUS</span>
              <span className="font-extrabold text-[#E11D48]">
                {isStamped ? 'VERIFIED BY বড় সাহেব ✓' : 'PRINTING...'}
              </span>
            </div>
          </div>

          {/* Download (Front + Back PNG) & Share Actions */}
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

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleFlipCard}
              disabled={stage === 'printing'}
              className="inline-flex items-center gap-1.5 text-xs font-mono font-extrabold text-[#4F46E5] hover:text-[#18181B] cursor-pointer py-1 disabled:opacity-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isFlipped ? 'Flip to Front' : 'Flip to Back'}</span>
            </button>

            <button
              type="button"
              onClick={handleReprint}
              className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#52525B] hover:text-[#18181B] cursor-pointer py-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Re-Print Drop</span>
            </button>
          </div>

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
