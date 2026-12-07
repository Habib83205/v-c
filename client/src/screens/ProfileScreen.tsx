import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Award,
  Camera,
  Check,
  Download,
  HardDrive,
  Lock,
  Palette,
  Pin,
  Printer,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AvatarFrameId,
  AvatarId,
  PlayerProfile,
  ProfileThemeId,
} from '../../../shared/types';
import {
  COPING_OPTIONS,
  DESIGNATION_OPTIONS,
  DESIGNER_CARTOON_AVATARS,
  FUNNY_RANDOM_NAMES,
  ProfileAvatar,
  pickRandomDesignerAvatarIndex,
} from '../components/ProfileAvatar';
import { MilestoneBadgeIcon } from '../components/MilestoneBadge';
import {
  ALL_MILESTONE_BADGES,
  MAX_LEVEL,
  claimSignupGrants,
  computeLevelInfo,
  getMilestoneBadge,
  getUnlockedBadges,
} from '../utils/progression';
import { processProfilePhotoUpload } from '../utils/imageUpload';
import {
  DEFAULT_PLAYER_PROFILE,
  exportAccountJson,
  parseImportedAccountJson,
} from '../utils/storage';
import { soundEngine } from '../utils/sound';

interface ProfileScreenProps {
  profile: PlayerProfile;
  onSaveProfile: (updated: PlayerProfile) => void;
  onOpenIdCard: () => void;
  onReplayOnboarding: () => void;
  onBack: () => void;
}

export const PROFILE_THEMES: Array<{
  id: ProfileThemeId;
  label: string;
  cardBg: string;
  headerBg: string;
  textColor: string;
  mutedColor: string;
  swatch: string;
}> = [
  {
    id: 'studio_cream',
    label: 'Studio Cream',
    cardBg: '#FFFBF2',
    headerBg: '#FFC93C',
    textColor: '#18181B',
    mutedColor: '#52525B',
    swatch: '#FFFBF2',
  },
  {
    id: 'coral_pop',
    label: 'Coral Pop',
    cardBg: '#FFF1EC',
    headerBg: '#FF5A36',
    textColor: '#18181B',
    mutedColor: '#52525B',
    swatch: '#FF5A36',
  },
  {
    id: 'mint_agency',
    label: 'Mint Agency',
    cardBg: '#ECFEFB',
    headerBg: '#2EC4B6',
    textColor: '#18181B',
    mutedColor: '#3F3F46',
    swatch: '#2EC4B6',
  },
  {
    id: 'marigold_desk',
    label: 'Marigold Desk',
    cardBg: '#FEF9C3',
    headerBg: '#F59E0B',
    textColor: '#18181B',
    mutedColor: '#44403C',
    swatch: '#FFC93C',
  },
  {
    id: 'midnight_exe',
    label: 'Midnight .exe',
    cardBg: '#18181B',
    headerBg: '#FF5A36',
    textColor: '#FFFBF2',
    mutedColor: '#A1A1AA',
    swatch: '#18181B',
  },
  {
    id: 'royal_plum',
    label: 'Royal Plum',
    cardBg: '#F3E8FF',
    headerBg: '#8B5CF6',
    textColor: '#18181B',
    mutedColor: '#52525B',
    swatch: '#8B5CF6',
  },
];

export const AVATAR_FRAMES: Array<{
  id: AvatarFrameId;
  label: string;
  ringClass: string;
}> = [
  { id: 'classic_ink', label: 'Classic Ink', ringClass: 'ring-2 ring-[#18181B]' },
  { id: 'gold_stamp', label: 'Gold Stamp', ringClass: 'ring-4 ring-[#FFC93C]' },
  { id: 'coral_pulse', label: 'Coral Pop', ringClass: 'ring-4 ring-[#FF5A36]' },
  { id: 'mint_edge', label: 'Mint Edge', ringClass: 'ring-4 ring-[#2EC4B6]' },
  {
    id: 'dashed_brief',
    label: 'Dashed Brief',
    ringClass: 'outline-2 outline-dashed outline-offset-3 outline-[#18181B]',
  },
  { id: 'boss_crown', label: 'Saheb Aura', ringClass: 'ring-4 ring-[#8B5CF6]' },
];

export function getThemeMeta(themeId: ProfileThemeId) {
  return PROFILE_THEMES.find((t) => t.id === themeId) ?? PROFILE_THEMES[0];
}

export function getFrameMeta(frameId: AvatarFrameId) {
  return AVATAR_FRAMES.find((f) => f.id === frameId) ?? AVATAR_FRAMES[0];
}

export function ProfileScreen({
  profile,
  onSaveProfile,
  onOpenIdCard,
  onReplayOnboarding,
  onBack,
}: ProfileScreenProps) {
  const [activeTab, setActiveTab] = useState<'customize' | 'badges'>('customize');
  const [badgeFilter, setBadgeFilter] = useState<'featured' | 'unlocked' | 'all'>('featured');

  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [avatarId, setAvatarId] = useState<AvatarId>(profile.avatarId);
  const [designerAvatarIndex, setDesignerAvatarIndex] = useState<number>(
    profile.designerAvatarIndex ?? 0
  );
  const [customPhoto, setCustomPhoto] = useState<string | null>(
    profile.customAvatarDataUrl ?? null
  );
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [themeId, setThemeId] = useState<ProfileThemeId>(profile.themeId);
  const [frameId, setFrameId] = useState<AvatarFrameId>(profile.frameId);
  const [designation, setDesignation] = useState(profile.designation);
  const [copingStyle, setCopingStyle] = useState(profile.copingStyle);
  const [equippedBadgeLevel, setEquippedBadgeLevel] = useState<number | null>(
    profile.progress.equippedBadgeLevel
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const levelInfo = computeLevelInfo(profile.progress.totalXp);
  const unlockedBadges = useMemo(() => getUnlockedBadges(levelInfo.level), [levelInfo.level]);
  const equippedBadge =
    equippedBadgeLevel !== null && equippedBadgeLevel <= levelInfo.level
      ? getMilestoneBadge(equippedBadgeLevel)
      : null;

  const theme = getThemeMeta(themeId);
  const frame = getFrameMeta(frameId);

  const visibleBadges = useMemo(() => {
    if (badgeFilter === 'unlocked') return unlockedBadges;
    if (badgeFilter === 'featured') {
      const nextUpcoming = ALL_MILESTONE_BADGES.filter((b) => b.level > levelInfo.level).slice(
        0,
        12
      );
      return [...unlockedBadges.slice(-12), ...nextUpcoming];
    }
    return ALL_MILESTONE_BADGES;
  }, [badgeFilter, unlockedBadges, levelInfo.level]);

  const showNotice = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(null), 2600);
  };

  const persistNow = (overrides?: Partial<PlayerProfile>, customNotice?: string) => {
    const grantResult = claimSignupGrants(profile.progress);
    const next: PlayerProfile = {
      ...profile,
      name: (overrides?.name ?? name).trim() || 'Unnamed Designer',
      bio: (overrides?.bio ?? bio).trim() || 'Portfolio ready, opportunity still pending.',
      avatarId: overrides?.avatarId ?? avatarId,
      designerAvatarIndex: overrides?.designerAvatarIndex ?? designerAvatarIndex,
      customAvatarDataUrl:
        overrides?.customAvatarDataUrl !== undefined
          ? overrides.customAvatarDataUrl
          : customPhoto,
      themeId: overrides?.themeId ?? themeId,
      frameId: overrides?.frameId ?? frameId,
      designation: overrides?.designation ?? designation,
      copingStyle: overrides?.copingStyle ?? copingStyle,
      onboarded: true,
      progress: {
        ...grantResult.updatedProgress,
        equippedBadgeLevel:
          overrides?.progress?.equippedBadgeLevel !== undefined
            ? overrides.progress.equippedBadgeLevel
            : equippedBadgeLevel,
      },
    };
    onSaveProfile(next);
    showNotice(
      grantResult.granted
        ? `Saved + ${grantResult.totalGranted} PTS Signup Grant credited!`
        : (customNotice ?? 'Saved to localStorage!')
    );
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoError(null);
    try {
      const compressed = await processProfilePhotoUpload(file);
      soundEngine.playCorporateApproved();
      setCustomPhoto(compressed);
      persistNow({ customAvatarDataUrl: compressed }, 'Personal photo saved locally!');
    } catch (err) {
      soundEngine.playLogicalWrong();
      setPhotoError(err instanceof Error ? err.message : 'Photo upload failed.');
    }
  };

  const handleRemovePhoto = () => {
    soundEngine.playClick();
    setCustomPhoto(null);
    setPhotoError(null);
    persistNow({ customAvatarDataUrl: null }, 'Switched back to Designer Icon.');
  };

  const handleEquipBadge = (badgeLevel: number) => {
    if (badgeLevel > levelInfo.level) return;
    soundEngine.playCorporateApproved();
    const nextEquipped = equippedBadgeLevel === badgeLevel ? null : badgeLevel;
    setEquippedBadgeLevel(nextEquipped);
    persistNow(
      {
        progress: {
          ...profile.progress,
          equippedBadgeLevel: nextEquipped,
        },
      },
      nextEquipped ? `Equipped Lv.${nextEquipped} badge!` : 'Badge unpinned.'
    );
  };

  const handleExportAccount = () => {
    soundEngine.playClick();
    const blob = new Blob([exportAccountJson(profile)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vnc-exe-account-${(profile.name || 'designer').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice('Account backup downloaded!');
  };

  const handleImportAccount = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const restored = parseImportedAccountJson(text);
      soundEngine.playAchievement();
      setName(restored.name);
      setBio(restored.bio);
      setAvatarId(restored.avatarId);
      setDesignerAvatarIndex(restored.designerAvatarIndex ?? 0);
      setCustomPhoto(restored.customAvatarDataUrl ?? null);
      setThemeId(restored.themeId);
      setFrameId(restored.frameId);
      setDesignation(restored.designation);
      setCopingStyle(restored.copingStyle);
      setEquippedBadgeLevel(restored.progress.equippedBadgeLevel);
      onSaveProfile(restored);
      showNotice(`Account restored (Lv.${restored.progress.level})!`);
    } catch {
      soundEngine.playLogicalWrong();
      setPhotoError('Invalid account backup JSON file.');
    }
  };

  const handleResetAccount = () => {
    if (!window.confirm('Reset local account data (name, photo, XP, points, levels & badges)?')) return;
    soundEngine.playClick();
    const randomIdx = Math.floor(Math.random() * DESIGNER_CARTOON_AVATARS.length);
    const fresh: PlayerProfile = {
      ...DEFAULT_PLAYER_PROFILE,
      designerAvatarIndex: randomIdx,
      progress: { ...DEFAULT_PLAYER_PROFILE.progress },
    };
    setName(fresh.name);
    setBio(fresh.bio);
    setAvatarId(fresh.avatarId);
    setDesignerAvatarIndex(randomIdx);
    setCustomPhoto(null);
    setThemeId(fresh.themeId);
    setFrameId(fresh.frameId);
    setDesignation(fresh.designation);
    setCopingStyle(fresh.copingStyle);
    setEquippedBadgeLevel(null);
    onSaveProfile(fresh);
    showNotice('Local account reset!');
  };

  return (
    <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-3 pb-10 flex-1 flex flex-col gap-5">
      {/* Hidden file inputs for Personal Photo & Account JSON Import */}
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoFileChange}
        className="hidden"
      />
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleImportAccount}
        className="hidden"
      />

      {/* Back Header */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onBack();
          }}
          className="brutal-btn inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#18181B] font-display font-bold text-sm cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2.5} />
          <span>Back to Game</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D6F7F3] border-2 border-[#18181B] font-mono text-[11px] font-bold text-[#18181B]">
            <HardDrive className="w-3.5 h-3.5" />
            <span>Auto-Saved Locally</span>
          </span>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenIdCard();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#B8EA14] border-2 border-[#18181B] shadow-[2px_2px_0px_#18181B] font-mono text-xs font-extrabold text-[#18181B] hover:bg-[#FFC93C] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" strokeWidth={2.5} />
            <span>ID Card</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onReplayOnboarding();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border-2 border-[#18181B] font-mono text-xs font-bold text-[#18181B] hover:bg-[#FFF9E5] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Replay Onboarding</span>
          </button>
        </div>
      </div>

      {/* LIVE PERSONALIZED AGENCY PROFILE CARD */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border-[2.5px] border-[#18181B] shadow-[6px_6px_0px_#18181B] overflow-hidden"
        style={{ backgroundColor: theme.cardBg, color: theme.textColor }}
      >
        <div
          className="px-6 py-3 border-b-2 border-[#18181B] flex flex-wrap items-center justify-between gap-2"
          style={{ backgroundColor: theme.headerBg }}
        >
          <span className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#18181B] bg-white/90 px-2.5 py-0.5 rounded-md border border-[#18181B]">
            V&amp;C.exe Agency Pass · LV. {levelInfo.level} / {MAX_LEVEL}
          </span>
          <span className="font-mono text-xs font-extrabold text-[#18181B] bg-white/90 px-2.5 py-0.5 rounded-md border border-[#18181B]">
            {unlockedBadges.length} / {ALL_MILESTONE_BADGES.length} Unique Roast Badges
          </span>
        </div>

        <div className="p-5 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          {/* Clickable Avatar with Personal Photo Upload */}
          <div className="flex items-center gap-4 sm:gap-5">
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className={`group relative rounded-2xl cursor-pointer transition-transform hover:scale-103 ${frame.ringClass}`}
              title="Click to upload your personal photo"
            >
              <ProfileAvatar
                avatarId={avatarId}
                designerAvatarIndex={designerAvatarIndex}
                customPhotoUrl={customPhoto}
                size="lg"
              />
              <span className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-[#FFC93C] border-2 border-[#18181B] shadow-[2px_2px_0px_#18181B] flex items-center justify-center text-[#18181B] group-hover:bg-[#FF5A36] group-hover:text-white transition-colors">
                <Camera className="w-4 h-4" strokeWidth={2.5} />
              </span>
            </button>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display font-extrabold text-2xl sm:text-3xl leading-tight">
                  {name.trim() || 'Unnamed Designer'}
                </h1>
                <span className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#FFC93C] text-[#18181B] border-2 border-[#18181B]">
                  LV. {levelInfo.level}
                </span>
              </div>
              <p className="text-sm font-bold mt-0.5" style={{ color: theme.mutedColor }}>
                {designation} · {copingStyle}
              </p>
              <p className="text-sm mt-1.5 italic opacity-90">
                “{bio.trim() || 'Portfolio ready, opportunity still pending.'}”
              </p>
            </div>
          </div>

          {/* Equipped Showcase Milestone Badge */}
          <div className="w-full md:w-auto flex items-center gap-3 px-4 py-3 rounded-2xl bg-white text-[#18181B] border-2 border-[#18181B] shadow-[3px_3px_0px_#18181B]">
            {equippedBadge ? (
              <>
                <MilestoneBadgeIcon badge={equippedBadge} unlocked size="md" />
                <div>
                  <span className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#FF5A36]">
                    Equipped Badge · {equippedBadge.serial}
                  </span>
                  <div className="font-display font-extrabold text-sm text-[#18181B]">
                    {equippedBadge.title}
                  </div>
                  <div className="text-xs text-[#52525B]">Lv. {equippedBadge.level} Milestone</div>
                </div>
              </>
            ) : (
              <>
                <MilestoneBadgeIcon
                  badge={getMilestoneBadge(levelInfo.nextBadgeLevel ?? 10)}
                  unlocked={false}
                  size="md"
                />
                <div>
                  <span className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#71717A]">
                    Next Profile Badge
                  </span>
                  <div className="font-display font-extrabold text-sm text-[#18181B]">
                    {getMilestoneBadge(levelInfo.nextBadgeLevel ?? 10).title}
                  </div>
                  <div className="text-xs text-[#52525B]">
                    Reach Lv. {levelInfo.nextBadgeLevel ?? 10} to unlock!
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* XP Bar & Stats */}
        <div className="px-5 sm:px-7 pb-6">
          <div className="flex items-center justify-between text-xs font-mono font-bold mb-1.5">
            <span>
              LEVEL {levelInfo.level} XP:{' '}
              {levelInfo.isMaxLevel
                ? 'MAXED OUT (999!)'
                : `${levelInfo.currentLevelXp} / ${levelInfo.xpForNextLevel} XP`}
            </span>
            <span>
              {levelInfo.nextBadgeLevel
                ? `Next Unique Badge at Lv. ${levelInfo.nextBadgeLevel}`
                : 'All 100 Badges Unlocked!'}
            </span>
          </div>
          <div className="w-full h-4 rounded-full bg-white border-2 border-[#18181B] overflow-hidden p-0.5">
            <div
              className="h-full rounded-full bg-[#FF5A36] transition-all duration-500"
              style={{ width: `${Math.max(4, levelInfo.progressPercent)}%` }}
            />
          </div>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              {
                label: 'Agency Points',
                val: `${(profile.progress.points ?? 0).toLocaleString()} PTS`,
                accent: (profile.progress.points ?? 0) >= 0 ? 'bg-[#ECFCCB]' : 'bg-[#FFE4E6]',
              },
              {
                label: 'Total XP',
                val: profile.progress.totalXp.toLocaleString(),
                accent: 'bg-white/95',
              },
              {
                label: 'Close Calls (70–90%)',
                val: String(profile.progress.closeMatchTotal ?? 0),
                accent: 'bg-white/95',
              },
              {
                label: 'Times Roasted',
                val: String(
                  Math.max(
                    0,
                    profile.progress.questionsAnswered - profile.progress.corporateApprovedTotal
                  )
                ),
                accent: 'bg-white/95',
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className={`rounded-xl ${stat.accent} text-[#18181B] border-2 border-[#18181B] px-3 py-2`}
              >
                <div className="font-mono text-[10px] uppercase font-bold text-[#71717A]">
                  {stat.label}
                </div>
                <div className="font-display font-extrabold text-lg">{stat.val}</div>
              </div>
            ))}
          </div>

          <div className="mt-3 rounded-xl bg-[#18181B] text-[#FFFBF2] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-bold">
            <span>
              Signup Grants:{' '}
              <span className="text-[#FFC93C]">বড় সাহেব +500</span> +{' '}
              <span className="text-[#2EC4B6]">ছোট সাহেব +250</span> ={' '}
              <span className="text-[#B8EA14]">750 PTS</span>
            </span>
            <span className="text-[#D4D4D8]">
              Earn: <span className="text-[#2EC4B6]">3x</span> · Close (70–90%):{' '}
              <span className="text-[#B8EA14]">1.2x</span> · Wrong:{' '}
              <span className="text-[#FF5A36]">-45 PTS</span>
            </span>
          </div>
        </div>
      </motion.section>

      {/* TAB SWITCHER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setActiveTab('customize');
            }}
            className={`brutal-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl font-display font-extrabold text-sm sm:text-base cursor-pointer ${
              activeTab === 'customize'
                ? 'bg-[#FFC93C] text-[#18181B]'
                : 'bg-white text-[#52525B]'
            }`}
          >
            <Palette className="w-4 h-4" strokeWidth={2.5} />
            <span>Customize Profile</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setActiveTab('badges');
            }}
            className={`brutal-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl font-display font-extrabold text-sm sm:text-base cursor-pointer ${
              activeTab === 'badges'
                ? 'bg-[#2EC4B6] text-[#18181B]'
                : 'bg-white text-[#52525B]'
            }`}
          >
            <Award className="w-4 h-4" strokeWidth={2.5} />
            <span>Milestone Badges ({unlockedBadges.length}/100)</span>
          </button>
        </div>

        {statusMessage && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D6F7F3] border-2 border-[#18181B] font-mono text-xs font-bold text-[#18181B]">
            <Check className="w-3.5 h-3.5" strokeWidth={2.75} />
            {statusMessage}
          </span>
        )}
      </div>

      {/* TAB 1: CUSTOMIZATIONS & PERSONAL PHOTO UPLOAD */}
      {activeTab === 'customize' && (
        <section className="brutal-card rounded-3xl p-5 sm:p-7 space-y-6">
          {/* Personal Photo Upload Box */}
          <div className="rounded-2xl bg-[#FFFBF2] border-2 border-[#18181B] p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <ProfileAvatar
                avatarId={avatarId}
                designerAvatarIndex={designerAvatarIndex}
                customPhotoUrl={customPhoto}
                size="md"
              />
              <div>
                <h3 className="font-display font-extrabold text-base text-[#18181B]">
                  Personal Profile Photo
                </h3>
                <p className="text-xs text-[#52525B]">
                  নিজের ছবি আপলোড করো—অটো স্কয়ার-ক্রপ হয়ে ব্রাউজারের localStorage-এ সেভ থাকবে!
                </p>
                {photoError && (
                  <p className="text-xs font-bold text-[#DC2626] mt-1">{photoError}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="brutal-btn inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFC93C] text-[#18181B] font-display font-bold text-xs sm:text-sm cursor-pointer"
              >
                <Upload className="w-4 h-4" strokeWidth={2.5} />
                <span>{customPhoto ? 'Change Photo' : 'Upload Photo'}</span>
              </button>

              {customPhoto && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border-2 border-[#18181B] hover:bg-[#FEE2E2] font-mono text-xs font-bold text-[#B91C1C] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block font-mono text-xs font-bold uppercase text-[#52525B] mb-1.5">
                Designer Name
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={28}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="তোমার নাম লেখো..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FFFBF2] border-2 border-[#18181B] font-bold text-base text-[#18181B]"
                />
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playHoverPop();
                    setName(
                      FUNNY_RANDOM_NAMES[Math.floor(Math.random() * FUNNY_RANDOM_NAMES.length)]
                    );
                  }}
                  className="brutal-btn px-3 py-2.5 rounded-xl bg-[#FFC93C] text-[#18181B] cursor-pointer"
                  title="Funny Banglish name"
                >
                  <Shuffle className="w-4 h-4" strokeWidth={2.5} />
                </button>
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs font-bold uppercase text-[#52525B] mb-1.5">
                Custom Agency Bio / Tagline
              </label>
              <input
                type="text"
                maxLength={70}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="যেমন: চায়ের কাপ আর Ctrl+Z-ই আমার সম্বল"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFBF2] border-2 border-[#18181B] font-semibold text-base text-[#18181B]"
              />
            </div>
          </div>

          {/* 4 Unique Chibi Cartoon Graphic Designer Avatars (used when no photo uploaded) */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="font-mono text-xs font-bold uppercase text-[#52525B]">
                Or Pick One of 4 Unique Designer Character Avatars
              </label>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playHoverPop();
                  const nextIdx = pickRandomDesignerAvatarIndex(designerAvatarIndex);
                  setDesignerAvatarIndex(nextIdx);
                  setCustomPhoto(null);
                  persistNow(
                    { designerAvatarIndex: nextIdx, customAvatarDataUrl: null },
                    'Switched to random Designer Avatar!'
                  );
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#FFF9E5] border-2 border-[#18181B] font-mono text-[11px] font-bold text-[#18181B] hover:bg-[#FFC93C] cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" strokeWidth={2.5} />
                <span>Random Avatar</span>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {DESIGNER_CARTOON_AVATARS.map((av) => (
                <button
                  key={av.index}
                  type="button"
                  onClick={() => {
                    soundEngine.playHoverPop();
                    setDesignerAvatarIndex(av.index);
                    setCustomPhoto(null);
                    persistNow(
                      { designerAvatarIndex: av.index, customAvatarDataUrl: null },
                      `Selected ${av.label}!`
                    );
                  }}
                  className={`flex flex-col items-center p-2.5 rounded-2xl border-2 text-center transition-all cursor-pointer ${
                    !customPhoto && designerAvatarIndex === av.index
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
                  <span className="text-[10px] font-semibold text-[#52525B]">{av.vibe}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Card Theme + Avatar Frame */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block font-mono text-xs font-bold uppercase text-[#52525B] mb-2">
                Profile Card Theme
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PROFILE_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setThemeId(t.id);
                    }}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 text-xs font-bold cursor-pointer ${
                      themeId === t.id
                        ? 'bg-[#FFF3CC] border-[#18181B] shadow-[2px_2px_0px_#18181B]'
                        : 'bg-white border-[#E4E4E7] hover:border-[#18181B]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border-[1.5px] border-[#18181B] shrink-0"
                      style={{ backgroundColor: t.swatch }}
                    />
                    <span className="truncate">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs font-bold uppercase text-[#52525B] mb-2">
                Avatar Frame Style
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {AVATAR_FRAMES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setFrameId(f.id);
                    }}
                    className={`px-3 py-2 rounded-xl border-2 text-xs font-bold cursor-pointer ${
                      frameId === f.id
                        ? 'bg-[#D6F7F3] border-[#18181B] shadow-[2px_2px_0px_#18181B]'
                        : 'bg-white border-[#E4E4E7] hover:border-[#18181B]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Designation + Coping Style */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block font-mono text-xs font-bold uppercase text-[#52525B] mb-2">
                Agency Designation
              </label>
              <div className="grid grid-cols-2 gap-2">
                {DESIGNATION_OPTIONS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setDesignation(d.id);
                    }}
                    className={`px-3 py-2 rounded-xl border-2 text-left text-xs font-bold cursor-pointer ${
                      designation === d.id
                        ? 'bg-[#FFF1EC] border-[#18181B] shadow-[2px_2px_0px_#18181B]'
                        : 'bg-white border-[#E4E4E7] hover:border-[#18181B]'
                    }`}
                  >
                    {d.title}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs font-bold uppercase text-[#52525B] mb-2">
                Survival Motto
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {COPING_OPTIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setCopingStyle(c.id);
                    }}
                    className={`px-3 py-2 rounded-xl border-2 text-left text-xs font-semibold cursor-pointer ${
                      copingStyle === c.id
                        ? 'bg-[#EFF6FF] border-[#18181B] shadow-[2px_2px_0px_#18181B]'
                        : 'bg-white border-[#E4E4E7] hover:border-[#18181B]'
                    }`}
                  >
                    {c.title}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Account LocalStorage Backup + Save */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t-2 border-dashed border-[#E4E4E7]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportAccount}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border-2 border-[#18181B] hover:bg-[#FFF9E5] font-mono text-xs font-bold text-[#18181B] cursor-pointer"
                title="Download local account backup"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Backup Account</span>
              </button>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border-2 border-[#18181B] hover:bg-[#D6F7F3] font-mono text-xs font-bold text-[#18181B] cursor-pointer"
                title="Restore account from JSON backup"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Restore</span>
              </button>
              <button
                type="button"
                onClick={handleResetAccount}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-mono font-bold text-[#71717A] hover:text-[#B91C1C] cursor-pointer"
              >
                Reset
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playCorporateApproved();
                persistNow();
              }}
              className="brutal-btn inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#FF5A36] hover:bg-[#FF461F] text-white font-display font-extrabold text-sm sm:text-base cursor-pointer"
            >
              <Sparkles className="w-4 h-4" strokeWidth={2.5} />
              <span>Save Profile</span>
            </button>
          </div>
        </section>
      )}

      {/* TAB 2: 100 MEME-ROAST MILESTONE BADGES (EVERY 10 LEVELS UP TO 999) */}
      {activeTab === 'badges' && (
        <section className="brutal-card rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#18181B]">
                Every 10 Levels = 1 Unique Agency Roast Badge
              </h2>
              <p className="text-sm text-[#52525B]">
                লেভেল ১০, ২০, ৩০ ... ৯৯০ আর লেভেল ৯৯৯-এ আনলক করো মোট ১০০টি ফানি মিম প্রোফাইল ব্যাজ!
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'featured', label: 'Upcoming & Unlocked' },
                  { id: 'unlocked', label: `Unlocked (${unlockedBadges.length})` },
                  { id: 'all', label: 'All 100 (Lv. 10–999)' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setBadgeFilter(f.id);
                  }}
                  className={`px-3 py-1.5 rounded-xl border-2 font-mono text-xs font-bold cursor-pointer ${
                    badgeFilter === f.id
                      ? 'bg-[#FFC93C] border-[#18181B] shadow-[2px_2px_0px_#18181B]'
                      : 'bg-white border-[#E4E4E7] text-[#52525B] hover:border-[#18181B]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {visibleBadges.length === 0 ? (
            <div className="rounded-2xl bg-[#FFFBF2] border-2 border-dashed border-[#18181B] p-8 text-center">
              <p className="font-display font-bold text-lg text-[#18181B]">
                এখনো কোনো রোস্ট ব্যাজ আনলক হয়নি!
              </p>
              <p className="text-sm text-[#52525B] mt-1">
                গেম খেলে XP জমাও—<strong>Level 10</strong> পার করলেই তোর প্রথম মিম ব্যাজ (<strong>Free-te Kaj Kora Baccha</strong>) আনলক হবে!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 max-h-[540px] overflow-y-auto pr-1">
              {visibleBadges.map((badge) => {
                const isUnlocked = badge.level <= levelInfo.level;
                const isEquipped = equippedBadgeLevel === badge.level;

                return (
                  <div
                    key={badge.level}
                    className={`rounded-2xl border-2 p-3.5 flex flex-col justify-between gap-3 transition-all ${
                      isEquipped
                        ? 'bg-[#D6F7F3] border-[#18181B] shadow-[4px_4px_0px_#18181B]'
                        : isUnlocked
                          ? 'bg-white border-[#18181B] shadow-[3px_3px_0px_#18181B]'
                          : 'bg-[#FAFAFA] border-[#E4E4E7] opacity-80'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <MilestoneBadgeIcon badge={badge} unlocked={isUnlocked} size="md" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-[10px] font-extrabold uppercase text-[#71717A]">
                            {badge.serial} · {badge.tierName}
                          </span>
                          <span className="font-mono text-[10px] font-black px-1.5 py-0.5 rounded bg-[#18181B] text-[#FFC93C]">
                            LV.{badge.level}
                          </span>
                        </div>
                        <h3 className="font-display font-extrabold text-sm text-[#18181B] mt-0.5 leading-snug">
                          {badge.title}
                        </h3>
                        <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
                          {badge.banglaSubtitle}
                        </p>
                      </div>
                    </div>

                    {isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => handleEquipBadge(badge.level)}
                        className={`w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-xl border-2 border-[#18181B] font-mono text-xs font-bold cursor-pointer ${
                          isEquipped
                            ? 'bg-[#18181B] text-[#FFC93C]'
                            : 'bg-[#FFF9E5] hover:bg-[#FFC93C] text-[#18181B]'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                        <span>{isEquipped ? 'Displayed on Profile' : 'Display on Profile'}</span>
                      </button>
                    ) : (
                      <div className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-[#F4F4F5] border border-[#D4D4D8] font-mono text-[11px] font-bold text-[#71717A]">
                        <Lock className="w-3 h-3" />
                        <span>Unlock at Level {badge.level}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
