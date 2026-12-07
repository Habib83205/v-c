import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Shuffle,
  Sparkles,
  CheckSquare,
  Upload,
} from 'lucide-react';
import type { AvatarId, PlayerProfile } from '../../../shared/types';
import {
  COPING_OPTIONS,
  DESIGNATION_OPTIONS,
  DESIGNER_CARTOON_AVATARS,
  FUNNY_RANDOM_NAMES,
  ProfileAvatar,
  pickRandomDesignerAvatarIndex,
} from '../components/ProfileAvatar';
import { CHARACTERS } from '../data/characters';
import { processProfilePhotoUpload } from '../utils/imageUpload';
import { soundEngine } from '../utils/sound';

interface OnboardingScreenProps {
  initialProfile: PlayerProfile;
  onComplete: (profile: PlayerProfile) => void;
  onBackToWelcome: () => void;
}

const STEP_META = [
  {
    num: '01',
    label: 'ID Card',
    mascotIndex: 0,
    mascotExpr: 'sipping_tea' as const,
    mascotQuip: 'নাম আর ছবি দাও—যদিও ভালো প্রজেক্ট কিন্তু তোর জন্মের আগেই অ্যাসাইন হয়ে গেছে!',
  },
  {
    num: '02',
    label: 'Designation',
    mascotIndex: 2,
    mascotExpr: 'checking_watch' as const,
    mascotQuip: 'ডেজিগনেশন যা-ই দাও, বৃহস্পতিবার বিকেল ৬:৫৫-তে ৩২টা ব্যানার রিসাইজ কিন্তু কনফার্ম!',
  },
  {
    num: '03',
    label: 'Vibe Check',
    mascotIndex: 1,
    mascotExpr: 'mic_drop_cool' as const,
    mascotQuip: 'শেষ ধাপ! এজেন্সিতে টিকে থাকার সুপারপাওয়ার সিলেক্ট করো—তারপর বড় সাহেবের মুখোমুখি হও!',
  },
];

export function OnboardingScreen({
  initialProfile,
  onComplete,
  onBackToWelcome,
}: OnboardingScreenProps) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [name, setName] = useState(initialProfile.name);
  const [avatarId] = useState<AvatarId>(initialProfile.avatarId);
  const [designerAvatarIndex, setDesignerAvatarIndex] = useState<number>(() =>
    typeof initialProfile.designerAvatarIndex === 'number'
      ? initialProfile.designerAvatarIndex
      : Math.floor(Math.random() * DESIGNER_CARTOON_AVATARS.length)
  );
  const [customPhoto, setCustomPhoto] = useState<string | null>(
    initialProfile.customAvatarDataUrl ?? null
  );
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [designation, setDesignation] = useState(initialProfile.designation);
  const [copingStyle, setCopingStyle] = useState(initialProfile.copingStyle);
  const [oathChecked, setOathChecked] = useState(true);
  const [nameHint, setNameHint] = useState(false);
  const [imgFallback, setImgFallback] = useState<Record<number, boolean>>({});
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Eagerly preload all 3 onboarding mascot poses on mount
  useEffect(() => {
    for (const s of STEP_META) {
      const char = CHARACTERS[s.mascotIndex];
      const img = new Image();
      img.src = char.expressions[s.mascotExpr];
    }
  }, []);

  const meta = STEP_META[step];
  const hostMascot = CHARACTERS[meta.mascotIndex];
  const hostImgSrc = imgFallback[step]
    ? hostMascot.expressions.laughing
    : hostMascot.expressions[meta.mascotExpr];

  const handleRandomName = () => {
    soundEngine.playHoverPop();
    const random = FUNNY_RANDOM_NAMES[Math.floor(Math.random() * FUNNY_RANDOM_NAMES.length)];
    setName(random);
    setNameHint(false);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhoto(true);
    setPhotoError(null);
    try {
      const compressed = await processProfilePhotoUpload(file);
      soundEngine.playCorporateApproved();
      setCustomPhoto(compressed);
    } catch (err) {
      soundEngine.playLogicalWrong();
      setPhotoError(err instanceof Error ? err.message : 'Photo upload failed — try a JPG or PNG.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleNext = () => {
    if (step === 0) {
      if (uploadingPhoto) return;
      if (!name.trim()) {
        soundEngine.playLogicalWrong();
        setNameHint(true);
        return;
      }
      soundEngine.playTransition();
      setStep(1);
      return;
    }

    if (step === 1) {
      soundEngine.playTransition();
      setStep(2);
      return;
    }

    soundEngine.playCorporateApproved();
    onComplete({
      ...initialProfile,
      name: name.trim() || 'Unnamed Designer',
      avatarId,
      designerAvatarIndex,
      customAvatarDataUrl: customPhoto,
      designation,
      copingStyle,
      onboarded: true,
    });
  };

  const handleBack = () => {
    soundEngine.playClick();
    if (step === 0) {
      onBackToWelcome();
    } else {
      setStep((prev) => (prev - 1) as 0 | 1 | 2);
    }
  };

  return (
    <main className="w-full max-w-4xl mx-auto px-4 sm:px-6 flex-1 flex flex-col justify-center py-4 sm:py-6">
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoUpload}
        className="hidden"
      />

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="brutal-card rounded-3xl p-5 sm:p-8"
      >
        {/* Top 3-Step Indicator Bar */}
        <div className="flex items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-2 sm:gap-3">
            {STEP_META.map((s, idx) => {
              const isActive = idx === step;
              const isDone = idx < step;
              return (
                <div key={s.num} className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full border-2 border-[#18181B] font-mono text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-[#FFC93C] shadow-[2px_2px_0px_#18181B]'
                        : isDone
                          ? 'bg-[#D6F7F3] text-[#18181B]'
                          : 'bg-[#F4F4F5] text-[#71717A]'
                    }`}
                  >
                    <span>{s.num}</span>
                    <span className="hidden sm:inline">{s.label}</span>
                  </span>
                  {idx < 2 && <span className="text-[#A1A1AA] font-mono text-xs">→</span>}
                </div>
              );
            })}
          </div>

          <span className="font-mono text-xs font-bold text-[#71717A]">
            STEP {step + 1} / 3
          </span>
        </div>

        {/* Cheeky Host Mascot Quip Banner */}
        <div
          className="rounded-2xl border-2 border-[#18181B] p-3 sm:p-3.5 mb-6 flex items-center gap-3.5"
          style={{ backgroundColor: hostMascot.surfaceTint }}
        >
          <motion.img
            key={`${hostMascot.id}-${meta.mascotExpr}-${step}`}
            src={hostImgSrc}
            alt={hostMascot.satireName}
            onError={() => setImgFallback((prev) => ({ ...prev, [step]: true }))}
            initial={{ scale: 0.8, y: 10 }}
            animate={{ scale: 1, y: [0, -4, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="w-16 h-16 sm:w-20 sm:h-20 object-contain object-bottom shrink-0 drop-shadow-[0_3px_0_rgba(24,24,27,0.12)]"
          />
          <div className="flex-1 min-w-0">
            <span className="inline-block font-mono text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-white border border-[#18181B] text-[#18181B] mb-1">
              {hostMascot.satireName}
            </span>
            <p className="text-sm sm:text-base font-bold text-[#18181B] leading-snug">
              “{meta.mascotQuip}”
            </p>
          </div>
        </div>

        {/* Step Content Area */}
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="onboard-step-1"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.22 }}
              className="space-y-5"
            >
              <div>
                <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#18181B]">
                  এজেন্সিতে ঢোকার আগে নিজের ID বানাও!
                </h2>
                <p className="text-sm text-[#52525B] mt-1">
                  নাম দাও আর নিজের ছবি আপলোড করো বা ডিজাইনার আইকন বেছে নাও—সব localStorage-এ সেভ থাকবে।
                </p>
              </div>

              <div>
                <label className="block font-mono text-xs font-bold uppercase text-[#52525B] mb-1.5">
                  Designer Name / Nickname
                </label>
                <div className="flex gap-2.5">
                  <input
                    type="text"
                    maxLength={28}
                    value={name}
                    autoFocus
                    onChange={(e) => {
                      setName(e.target.value);
                      if (nameHint) setNameHint(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleNext();
                    }}
                    placeholder="তোমার নাম লেখো (যেমন: রাফি, নাফিসা, হাবিব)..."
                    className={`flex-1 px-4 py-3 rounded-2xl bg-[#FFFBF2] border-2 font-bold text-base sm:text-lg text-[#18181B] focus:outline-none focus:ring-4 focus:ring-[#FF5A36]/30 ${
                      nameHint ? 'border-[#DC2626] bg-[#FEF2F2]' : 'border-[#18181B]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={handleRandomName}
                    className="brutal-btn inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-[#FFC93C] text-[#18181B] font-display font-bold text-sm cursor-pointer whitespace-nowrap"
                  >
                    <Shuffle className="w-4 h-4" strokeWidth={2.5} />
                    <span className="hidden sm:inline">Funny Name</span>
                  </button>
                </div>
                {nameHint && (
                  <p className="mt-1.5 text-xs font-bold text-[#DC2626]">
                    আরে ভাই, নাম ছাড়া বড় সাহেব তোকে রোস্ট করবে কীভাবে? একটা নাম লেখো বা Funny Name চাপো!
                  </p>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <label className="font-mono text-xs font-bold uppercase text-[#52525B]">
                    Upload Personal Photo or Pick Random Designer Character
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playHoverPop();
                        setCustomPhoto(null);
                        setPhotoError(null);
                        setDesignerAvatarIndex((prev) => pickRandomDesignerAvatarIndex(prev));
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#FFF9E5] border-2 border-[#18181B] font-mono text-xs font-bold text-[#18181B] hover:bg-[#FFC93C] cursor-pointer"
                    >
                      <Shuffle className="w-3.5 h-3.5" strokeWidth={2.5} />
                      <span>Random Avatar</span>
                    </button>
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={() => photoInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D6F7F3] border-2 border-[#18181B] shadow-[2px_2px_0px_#18181B] font-mono text-xs font-extrabold text-[#18181B] hover:bg-[#FFC93C] cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" strokeWidth={2.5} />
                      <span>
                        {uploadingPhoto
                          ? 'Processing...'
                          : customPhoto
                            ? 'Change My Photo'
                            : 'Upload My Photo'}
                      </span>
                    </button>
                  </div>
                </div>

                {photoError && (
                  <p className="mb-2.5 rounded-xl bg-[#FEF2F2] border-2 border-[#DC2626] px-3 py-2 text-xs font-bold text-[#DC2626]">
                    {photoError}
                  </p>
                )}

                {customPhoto && (
                  <div className="mb-3 flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#D6F7F3] border-2 border-[#18181B] shadow-[3px_3px_0px_#18181B]">
                    <div className="flex items-center gap-3">
                      <img
                        src={customPhoto}
                        alt="Uploaded preview"
                        className="w-16 h-16 rounded-2xl border-2 border-[#18181B] object-cover bg-white shrink-0"
                      />
                      <div>
                        <div className="text-xs sm:text-sm font-extrabold text-[#18181B]">
                          Your personal photo is active!
                        </div>
                        <div className="text-[11px] font-semibold text-[#3F3F46]">
                          এটাই তোর ID Card আর Newspaper Front Page-এ দেখাবে।
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setCustomPhoto(null);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-white border-2 border-[#18181B] font-mono text-[11px] font-bold text-[#E11D48] hover:bg-[#FFE4E6] cursor-pointer shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {DESIGNER_CARTOON_AVATARS.map((av) => {
                    const selected = !customPhoto && designerAvatarIndex === av.index;
                    return (
                      <button
                        key={av.index}
                        type="button"
                        onClick={() => {
                          soundEngine.playHoverPop();
                          setDesignerAvatarIndex(av.index);
                          setCustomPhoto(null);
                          setPhotoError(null);
                        }}
                        className={`flex flex-col items-center p-2.5 rounded-2xl border-2 text-center transition-all cursor-pointer ${
                          selected
                            ? 'bg-[#FFC93C] border-[#18181B] shadow-[3px_3px_0px_#18181B] -translate-y-0.5'
                            : 'bg-white border-[#E4E4E7] hover:border-[#18181B]'
                        }`}
                      >
                        <div
                          className="w-20 h-20 rounded-xl border-2 border-[#18181B] overflow-hidden flex items-end justify-center mb-1.5"
                          style={{ backgroundColor: av.bg }}
                        >
                          <img
                            src={av.src}
                            alt={av.label}
                            draggable={false}
                            className="w-[95%] h-[95%] object-contain object-bottom"
                          />
                        </div>
                        <span className="text-xs font-extrabold text-[#18181B] leading-tight">
                          {av.label}
                        </span>
                        <span className="text-[10px] font-semibold text-[#52525B]">
                          {av.vibe}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="onboard-step-2"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.22 }}
              className="space-y-5"
            >
              <div>
                <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#18181B]">
                  {name.trim()}, এজেন্সিতে তোর আসল পদবি কী?
                </h2>
                <p className="text-sm text-[#52525B] mt-1">
                  স্যালারি না বাড়লেও বড়সড় ডেজিগনেশন একদম ফ্রি!
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {DESIGNATION_OPTIONS.map((item) => {
                  const selected = designation === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setDesignation(item.id);
                      }}
                      className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#18181B] shadow-[4px_4px_0px_#18181B] -translate-y-0.5'
                          : 'bg-white border-[#E4E4E7] hover:border-[#18181B]'
                      }`}
                      style={selected ? { backgroundColor: item.bg } : undefined}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-display font-extrabold text-lg text-[#18181B]">
                          {item.title}
                        </span>
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-[#18181B]">
                          {item.tag}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[#3F3F46]">{item.quips}</p>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="onboard-step-3"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.22 }}
              className="space-y-5"
            >
              <div>
                <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#18181B]">
                  ফাইনাল এজেন্সি সারভাইভাল সুপারপাওয়ার!
                </h2>
                <p className="text-sm text-[#52525B] mt-1">
                  রিভিশন আর ডেডলাইনের চাপে কোন জিনিসটা তোকে বাঁচিয়ে রাখে?
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {COPING_OPTIONS.map((item) => {
                  const selected = copingStyle === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setCopingStyle(item.id);
                      }}
                      className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#D6F7F3] border-[#18181B] shadow-[4px_4px_0px_#18181B] -translate-y-0.5'
                          : 'bg-white border-[#E4E4E7] hover:border-[#18181B]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-base text-[#18181B]">{item.title}</span>
                        <span className="font-mono text-[10px] font-bold text-[#52525B]">
                          {item.code}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-[#52525B] mt-0.5">{item.sub}</p>
                    </button>
                  );
                })}
              </div>

              {/* Live Agency Pass Preview */}
              <div className="rounded-2xl bg-[#18181B] text-[#FFFBF2] p-4 border-2 border-[#18181B] shadow-[4px_4px_0px_#FFC93C] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ProfileAvatar
                    avatarId={avatarId}
                    designerAvatarIndex={designerAvatarIndex}
                    customPhotoUrl={customPhoto}
                    size="md"
                  />
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-widest text-[#FFC93C]">
                      V&amp;C.exe Agency Pass · Verified
                    </div>
                    <div className="font-display font-extrabold text-lg leading-tight">
                      {name.trim() || 'Unnamed Designer'}
                    </div>
                    <div className="text-xs text-[#D4D4D8]">
                      {designation} · {copingStyle}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#B8EA14] text-[#18181B]">
                  SIGNUP GRANT: +750 PTS (৫০০ বড় + ২৫০ ছোট সাহেব)
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playHoverPop();
                  setOathChecked((v) => !v);
                }}
                className="w-full flex items-center gap-2.5 text-left text-xs sm:text-sm font-semibold text-[#3F3F46] hover:text-[#18181B] cursor-pointer"
              >
                <CheckSquare
                  className={`w-5 h-5 shrink-0 ${
                    oathChecked ? 'text-[#2EC4B6]' : 'text-[#A1A1AA]'
                  }`}
                  strokeWidth={2.5}
                />
                <span>
                  আমি সজ্ঞানে মেনে নিচ্ছি যে এই এজেন্সিতে আমার লজিক্যাল উত্তর অফিশিয়ালি ভুল হতে পারে এবং রোস্ট খাওয়া ১০০% কনফার্ম!
                </span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Navigation */}
        <div className="mt-7 pt-4 border-t-2 border-dashed border-[#E4E4E7] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="brutal-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-[#F4F4F5] text-[#18181B] font-display font-bold text-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={2.5} />
            <span>Back</span>
          </button>

          <motion.button
            type="button"
            onClick={handleNext}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="brutal-btn inline-flex items-center gap-2.5 px-6 sm:px-8 py-3 rounded-2xl bg-[#FF5A36] hover:bg-[#FF461F] text-white font-display font-extrabold text-base cursor-pointer"
          >
            {step === 2 ? (
              <>
                <Sparkles className="w-4 h-4" strokeWidth={2.5} />
                <span>Print My Agency ID Card</span>
              </>
            ) : (
              <>
                <span>Next Step</span>
                <ArrowRight className="w-4 h-4" strokeWidth={2.75} />
              </>
            )}
          </motion.button>
        </div>
      </motion.section>
    </main>
  );
}
