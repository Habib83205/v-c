import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Award,
  Camera,
  Check,
  Download,
  HardDrive,
  LayoutDashboard,
  Lock,
  Palette,
  Pin,
  Printer,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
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
import { getMilestoneFrameSpec } from '../utils/milestoneFrames';
import { SoundControlsPanel } from '../components/SoundControlsPanel';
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

type ProfileSection = 'overview' | 'customize' | 'badges' | 'sound' | 'backup';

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
  const [section, setSection] = useState<ProfileSection>('overview');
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
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? null : curr));
    }, 2600);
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
        : (customNotice ?? 'Changes saved!')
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
    persistNow({ customAvatarDataUrl: null }, 'Switched back to Designer Avatar.');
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
      nextEquipped
        ? `Equipped Lv.${nextEquipped} funny profile frame & badge!`
        : 'Milestone frame unequipped.'
    );
  };

  const handleExportAccount = () => {
    soundEngine.playClick();
    const blob = new Blob([exportAccountJson(profile)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vnc-exe-account-${(profile.name.trim() || 'designer').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showNotice('Account backup JSON downloaded!');
  };

  const handleImportAccount = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const restored = parseImportedAccountJson(text);
      soundEngine.playCorporateApproved();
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

  const navItems: Array<{
    id: ProfileSection;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: string;
  }> = [
    { id: 'overview', label: 'Studio Overview', icon: LayoutDashboard },
    { id: 'customize', label: 'Customize Profile', icon: Palette },
    {
      id: 'badges',
      label: 'Milestone Frames',
      icon: Award,
      badge: `${unlockedBadges.length}/100`,
    },
    { id: 'sound', label: 'Sound & Volume', icon: SlidersHorizontal },
    { id: 'backup', label: 'Save & Backup', icon: HardDrive },
  ];

  return (
    <main className="w-full max-w-[1160px] mx-auto px-3 sm:px-6 pt-2 pb-10 flex-1 flex flex-col gap-4">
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

      {/* CLEAN PREMIUM SIDEBAR + FOCUSED MAIN PANEL LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT NAVIGATION SIDEBAR */}
        <aside className="lg:col-span-3 lg:sticky lg:top-4 brutal-card rounded-3xl p-4 flex flex-col gap-4">
          {/* Compact Sidebar Identity Header */}
          <div className="flex items-center gap-3 pb-3.5 border-b-2 border-dashed border-[#E4E4E7]">
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className={`group relative rounded-2xl cursor-pointer shrink-0 transition-transform hover:scale-105 ${
                equippedBadge ? '' : frame.ringClass
              }`}
              title={
                equippedBadge
                  ? `Active Frame: ${getMilestoneFrameSpec(equippedBadge.level).frameName} · Click to change photo`
                  : 'Click to upload your personal photo'
              }
            >
              <ProfileAvatar
                avatarId={avatarId}
                designerAvatarIndex={designerAvatarIndex}
                customPhotoUrl={customPhoto}
                milestoneFrameLevel={equippedBadge ? equippedBadge.level : null}
                size="md"
              />
              <span className="absolute -bottom-1 -right-1 z-30 w-6 h-6 rounded-lg bg-[#FFC93C] border-[1.5px] border-[#18181B] flex items-center justify-center text-[#18181B] group-hover:bg-[#FF5A36] group-hover:text-white transition-colors">
                <Camera className="w-3 h-3" strokeWidth={2.5} />
              </span>
            </button>

            <div className="min-w-0 flex-1 text-left">
              <div className="font-display font-extrabold text-base text-[#18181B] truncate leading-tight">
                {name.trim() || 'Unnamed Designer'}
              </div>
              <div className="text-[11px] font-semibold text-[#71717A] truncate">
                {designation}
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="font-mono text-[10px] font-black px-1.5 py-0.5 rounded bg-[#18181B] text-[#FFC93C]">
                  LV.{levelInfo.level}
                </span>
                <span
                  className={`font-mono text-[10px] font-black px-1.5 py-0.5 rounded border border-[#18181B] ${
                    (profile.progress.points ?? 0) >= 0
                      ? 'bg-[#B8EA14] text-[#18181B]'
                      : 'bg-[#FFE4E6] text-[#E11D48]'
                  }`}
                >
                  {profile.progress.points ?? 0} PTS
                </span>
              </div>
            </div>
          </div>

          {/* Sidebar Section Menu (Horizontal pills on mobile, Vertical nav on desktop) */}
          <nav
            aria-label="Profile sections"
            className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setSection(item.id);
                  }}
                  className={`shrink-0 lg:w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border-2 font-display font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                    active
                      ? 'bg-[#18181B] text-white border-[#18181B] shadow-[3px_3px_0px_#FFC93C]'
                      : 'bg-[#FFFBF2] text-[#3F3F46] border-transparent hover:border-[#18181B] hover:text-[#18181B]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${active ? 'text-[#FFC93C]' : 'text-[#52525B]'}`}
                      strokeWidth={2.5}
                    />
                    <span className="whitespace-nowrap">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`font-mono text-[10px] font-black px-1.5 py-0.5 rounded ${
                        active ? 'bg-[#FFC93C] text-[#18181B]' : 'bg-white border border-[#18181B]/30 text-[#52525B]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Sidebar Quick Actions */}
          <div className="pt-3 border-t-2 border-dashed border-[#E4E4E7] flex lg:flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenIdCard();
              }}
              className="flex-1 lg:w-full brutal-btn inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#B8EA14] hover:bg-[#FFC93C] text-[#18181B] font-display font-extrabold text-xs sm:text-sm cursor-pointer"
            >
              <Printer className="w-4 h-4" strokeWidth={2.5} />
              <span>Agency ID Card</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onBack();
              }}
              className="flex-1 lg:w-full brutal-btn inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#FFFBF2] text-[#18181B] font-display font-bold text-xs sm:text-sm cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={2.5} />
              <span>Back to Game</span>
            </button>
          </div>
        </aside>

        {/* RIGHT FOCUSED CONTENT PANEL */}
        <div className="lg:col-span-9 flex flex-col gap-4 min-w-0">
          {/* Save Confirmation Toast Banner */}
          <AnimatePresence>
            {statusMessage && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="inline-flex items-center gap-2 self-end px-3.5 py-2 rounded-xl bg-[#18181B] text-[#B8EA14] border-2 border-[#18181B] shadow-[3px_3px_0px_#FFC93C] font-mono text-xs font-bold"
              >
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
                <span>{statusMessage}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {/* ==================== 1. STUDIO OVERVIEW ==================== */}
            {section === 'overview' && (
              <motion.div
                key="sec-overview"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="space-y-5"
              >
                {/* Live Themed Agency Pass Card */}
                <section
                  className="rounded-3xl border-[2.5px] border-[#18181B] shadow-[6px_6px_0px_#18181B] overflow-hidden"
                  style={{ backgroundColor: theme.cardBg, color: theme.textColor }}
                >
                  <div
                    className="px-5 sm:px-6 py-3 border-b-2 border-[#18181B] flex flex-wrap items-center justify-between gap-2"
                    style={{ backgroundColor: theme.headerBg }}
                  >
                    <span className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#18181B] bg-white/90 px-2.5 py-0.5 rounded-md border border-[#18181B]">
                      V&amp;C.exe Agency Pass · LV. {levelInfo.level} / {MAX_LEVEL}
                    </span>
                    <span className="font-mono text-xs font-extrabold text-[#18181B] bg-white/90 px-2.5 py-0.5 rounded-md border border-[#18181B]">
                      {unlockedBadges.length} / {ALL_MILESTONE_BADGES.length} Roast Badges
                    </span>
                  </div>

                  <div className="p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className={`group relative rounded-2xl cursor-pointer transition-transform hover:scale-103 ${
                          equippedBadge ? '' : frame.ringClass
                        }`}
                        title={
                          equippedBadge
                            ? `Active Frame: ${getMilestoneFrameSpec(equippedBadge.level).frameName} · Click to upload photo`
                            : 'Click to upload your personal photo'
                        }
                      >
                        <ProfileAvatar
                          avatarId={avatarId}
                          designerAvatarIndex={designerAvatarIndex}
                          customPhotoUrl={customPhoto}
                          milestoneFrameLevel={equippedBadge ? equippedBadge.level : null}
                          size="lg"
                        />
                        <span className="absolute bottom-0 right-0 z-30 w-8 h-8 rounded-xl bg-[#FFC93C] border-2 border-[#18181B] shadow-[2px_2px_0px_#18181B] flex items-center justify-center text-[#18181B] group-hover:bg-[#FF5A36] group-hover:text-white transition-colors">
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

                    {/* Equipped Badge Showcase */}
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSection('badges');
                      }}
                      className="w-full md:w-auto flex items-center gap-3 px-4 py-3 rounded-2xl bg-white text-[#18181B] border-2 border-[#18181B] shadow-[3px_3px_0px_#18181B] hover:bg-[#FFFBF2] text-left cursor-pointer"
                    >
                      {equippedBadge ? (
                        <>
                          <MilestoneBadgeIcon badge={equippedBadge} unlocked size="md" />
                          <div>
                            <span className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#FF5A36]">
                              Active Frame · {equippedBadge.serial}
                            </span>
                            <div className="font-display font-extrabold text-sm text-[#18181B]">
                              {equippedBadge.title}
                            </div>
                            <div className="text-xs text-[#52525B]">
                              {getMilestoneFrameSpec(equippedBadge.level).frameName}
                            </div>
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
                              Next Badge
                            </span>
                            <div className="font-display font-extrabold text-sm text-[#18181B]">
                              {getMilestoneBadge(levelInfo.nextBadgeLevel ?? 10).title}
                            </div>
                            <div className="text-xs text-[#52525B]">
                              Unlock at Lv. {levelInfo.nextBadgeLevel ?? 10}
                            </div>
                          </div>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Level XP Bar + Clean Stats Grid */}
                  <div className="px-5 sm:px-6 pb-6">
                    <div className="flex items-center justify-between text-xs font-mono font-bold mb-1.5">
                      <span>
                        LEVEL {levelInfo.level} XP:{' '}
                        {levelInfo.isMaxLevel
                          ? 'MAXED OUT (999!)'
                          : `${levelInfo.currentLevelXp} / ${levelInfo.xpForNextLevel} XP`}
                      </span>
                      <span>
                        {levelInfo.nextBadgeLevel
                          ? `Next Badge at Lv. ${levelInfo.nextBadgeLevel}`
                          : 'All 100 Badges Unlocked!'}
                      </span>
                    </div>
                    <div className="w-full h-3.5 rounded-full bg-white border-2 border-[#18181B] overflow-hidden p-0.5">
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
                          label: 'Questions Played',
                          val: String(profile.progress.questionsAnswered ?? 0),
                          accent: 'bg-white/95',
                        },
                        {
                          label: 'Times Roasted',
                          val: String(
                            Math.max(
                              0,
                              profile.progress.questionsAnswered -
                                profile.progress.corporateApprovedTotal
                            )
                          ),
                          accent: 'bg-white/95',
                        },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className={`rounded-xl ${stat.accent} text-[#18181B] border-2 border-[#18181B] px-3 py-2.5`}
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
                    </div>
                  </div>
                </section>

                {/* Quick Shortcut Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setSection('customize');
                    }}
                    className="brutal-card-sm rounded-2xl p-4 text-left hover:bg-[#FFFBF2] transition-colors cursor-pointer"
                  >
                    <Palette className="w-5 h-5 text-[#FF5A36] mb-1.5" strokeWidth={2.5} />
                    <div className="font-display font-extrabold text-sm text-[#18181B]">
                      Edit Photo &amp; Theme
                    </div>
                    <p className="text-xs text-[#52525B] mt-0.5">
                      ছবি, ক্যারেক্টার অ্যাভাটার আর কার্ড থিম কাস্টমাইজ করো।
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setSection('sound');
                    }}
                    className="brutal-card-sm rounded-2xl p-4 text-left hover:bg-[#FFFBF2] transition-colors cursor-pointer"
                  >
                    <SlidersHorizontal className="w-5 h-5 text-[#8B5CF6] mb-1.5" strokeWidth={2.5} />
                    <div className="font-display font-extrabold text-sm text-[#18181B]">
                      Audio &amp; Volume Mixer
                    </div>
                    <p className="text-xs text-[#52525B] mt-0.5">
                      ব্যাকগ্রাউন্ড মিউজিক আর কমেডি SFX ভলিউম সেট করো।
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenIdCard();
                    }}
                    className="brutal-card-sm rounded-2xl p-4 text-left hover:bg-[#ECFCCB] transition-colors cursor-pointer"
                  >
                    <Printer className="w-5 h-5 text-[#18181B] mb-1.5" strokeWidth={2.5} />
                    <div className="font-display font-extrabold text-sm text-[#18181B]">
                      Print Agency ID Card
                    </div>
                    <p className="text-xs text-[#52525B] mt-0.5">
                      সিল-ছাপ্পড়সহ হাই-রেজ ID কার্ড ডাউনলোড ও শেয়ার করো।
                    </p>
                  </button>
                </div>
              </motion.div>
            )}

            {/* ==================== 2. CUSTOMIZE PROFILE ==================== */}
            {section === 'customize' && (
              <motion.section
                key="sec-customize"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="brutal-card rounded-3xl p-5 sm:p-7 space-y-6 text-left"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-dashed border-[#E4E4E7]">
                  <div>
                    <h2 className="font-display font-extrabold text-xl text-[#18181B]">
                      Customize Agency Profile
                    </h2>
                    <p className="text-xs text-[#52525B]">
                      ছবি, নাম, ডেজিগনেশন আর থিম চেঞ্জ করে সেভ করো।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playCorporateApproved();
                      persistNow(undefined, 'All profile customizations saved!');
                    }}
                    className="brutal-btn inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#FF5A36] hover:bg-[#FF461F] text-white font-display font-extrabold text-xs sm:text-sm cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Save Changes</span>
                  </button>
                </div>

                {/* Personal Photo Upload Box */}
                <div className="rounded-2xl bg-[#FFFBF2] border-2 border-[#18181B] p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <ProfileAvatar
                      avatarId={avatarId}
                      designerAvatarIndex={designerAvatarIndex}
                      customPhotoUrl={customPhoto}
                      milestoneFrameLevel={equippedBadge ? equippedBadge.level : null}
                      size="md"
                    />
                    <div>
                      <h3 className="font-display font-extrabold text-sm sm:text-base text-[#18181B]">
                        Personal Profile Photo
                      </h3>
                      <p className="text-xs text-[#52525B]">
                        নিজের ছবি আপলোড করো—ID Card ও Newspaper-এ অটোমেটিক দেখাবে।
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

                {/* 4 Unique Chibi Designer Avatars */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <label className="font-mono text-xs font-bold uppercase text-[#52525B]">
                      4 Unique Chibi Designer Avatars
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
                          className="w-18 h-18 rounded-xl border-2 border-[#18181B] overflow-hidden flex items-end justify-center mb-1.5"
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

                {/* Name & Bio */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FFFBF2] border-2 border-[#18181B] font-bold text-sm sm:text-base text-[#18181B]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playHoverPop();
                          setName(
                            FUNNY_RANDOM_NAMES[
                              Math.floor(Math.random() * FUNNY_RANDOM_NAMES.length)
                            ]
                          );
                        }}
                        className="brutal-btn px-3 rounded-xl bg-[#FFC93C] text-[#18181B] cursor-pointer"
                        title="Random funny designer name"
                      >
                        <Shuffle className="w-4 h-4" />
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
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFBF2] border-2 border-[#18181B] font-semibold text-sm sm:text-base text-[#18181B]"
                    />
                  </div>
                </div>

                {/* Card Theme & Avatar Frame */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <label className="block font-mono text-xs font-bold uppercase text-[#52525B]">
                        Basic Frame Ring
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setSection('badges');
                        }}
                        className="font-mono text-[10px] font-extrabold text-[#FF5A36] hover:underline cursor-pointer"
                      >
                        100 Funny Milestone Frames →
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {AVATAR_FRAMES.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setFrameId(f.id);
                            if (equippedBadgeLevel !== null) {
                              setEquippedBadgeLevel(null);
                              persistNow(
                                {
                                  frameId: f.id,
                                  progress: { ...profile.progress, equippedBadgeLevel: null },
                                },
                                `Switched to ${f.label} basic ring.`
                              );
                            }
                          }}
                          className={`px-3 py-2 rounded-xl border-2 text-xs font-bold cursor-pointer ${
                            !equippedBadge && frameId === f.id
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

                {/* Designation & Superpower */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                          className={`px-3 py-2 rounded-xl border-2 text-xs font-bold text-left cursor-pointer ${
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
                      Agency Survival Superpower
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                      {COPING_OPTIONS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setCopingStyle(c.id);
                          }}
                          className={`px-3 py-2 rounded-xl border-2 text-xs font-bold text-left cursor-pointer ${
                            copingStyle === c.id
                              ? 'bg-[#D6F7F3] border-[#18181B] shadow-[2px_2px_0px_#18181B]'
                              : 'bg-white border-[#E4E4E7] hover:border-[#18181B]'
                          }`}
                        >
                          {c.title}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.section>
            )}

            {/* ==================== 3. MILESTONE BADGES & FUNNY PROFILE FRAMES ==================== */}
            {section === 'badges' && (
              <motion.section
                key="sec-badges"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="brutal-card rounded-3xl p-5 sm:p-7 space-y-5 text-left"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display font-extrabold text-xl text-[#18181B]">
                      100 Unique Roast Badges &amp; Funny Profile Frames
                    </h2>
                    <p className="text-xs sm:text-sm text-[#52525B]">
                      প্রতিটি মাইলস্টোনে আনলক হবে একেবারে আলাদা ফানি প্রোফাইল ফ্রেম (Lv. 10 → Lv. 999)—আনলক করে নিজের ছবির ফ্রেম হিসেবে Equip করো!
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: 'featured', label: 'Upcoming' },
                        { id: 'unlocked', label: `Unlocked (${unlockedBadges.length})` },
                        { id: 'all', label: 'All 100' },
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
                            ? 'bg-[#18181B] text-[#FFC93C] border-[#18181B]'
                            : 'bg-white text-[#52525B] border-[#D4D4D8] hover:border-[#18181B]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {visibleBadges.length === 0 ? (
                  <div className="rounded-2xl bg-[#FFFBF2] border-2 border-dashed border-[#18181B]/30 p-8 text-center">
                    <p className="font-display font-bold text-base text-[#18181B]">
                      এখনো কোনো রোস্ট ফ্রেম আনলক হয়নি!
                    </p>
                    <p className="text-sm text-[#52525B] mt-1">
                      লেভেল ১০-এ পৌঁছালেই প্রথম ইউনিক ফানি ফ্রেম “Free Overtime Tape” আনলক হবে!
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5 max-h-[620px] overflow-y-auto pr-1 pt-1">
                    {visibleBadges.map((badge) => {
                      const unlocked = badge.level <= levelInfo.level;
                      const isEquipped = equippedBadgeLevel === badge.level;
                      const frameSpec = getMilestoneFrameSpec(badge.level);
                      return (
                        <div
                          key={badge.level}
                          className={`rounded-2xl border-2 p-3.5 flex flex-col justify-between gap-2.5 transition-all ${
                            isEquipped
                              ? 'bg-[#FFF9E5] border-[#18181B] shadow-[4px_4px_0px_#18181B]'
                              : unlocked
                                ? 'bg-white border-[#18181B] shadow-[3px_3px_0px_#18181B]'
                                : 'bg-[#FAFAFA] border-[#E4E4E7]'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            {/* Live Preview of THIS Milestone's Unique Funny Frame around Player's Portrait! */}
                            <div className="relative shrink-0 mt-1">
                              <ProfileAvatar
                                avatarId={avatarId}
                                designerAvatarIndex={designerAvatarIndex}
                                customPhotoUrl={customPhoto}
                                milestoneFrameLevel={badge.level}
                                frameLocked={!unlocked}
                                size="md"
                              />
                              {!unlocked && (
                                <span
                                  className="absolute -top-1 -right-1 z-30 w-5 h-5 rounded-full bg-[#18181B] text-[#FFC93C] flex items-center justify-center border border-white"
                                  title={`Unlocks at Level ${badge.level}`}
                                >
                                  <Lock className="w-2.5 h-2.5" strokeWidth={2.8} />
                                </span>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1 flex-wrap">
                                <span className="font-mono text-[10px] font-extrabold text-[#71717A]">
                                  {badge.serial} · LV.{badge.level}
                                </span>
                                <span
                                  className="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded border border-[#18181B]/20 truncate max-w-[110px]"
                                  style={{
                                    backgroundColor: unlocked ? badge.secondaryColor : '#F4F4F5',
                                    color: '#18181B',
                                  }}
                                >
                                  {badge.tierName}
                                </span>
                              </div>
                              <h3 className="font-display font-extrabold text-sm text-[#18181B] leading-tight mt-0.5">
                                {badge.title}
                              </h3>
                              <div className="mt-0.5 font-mono text-[10px] font-extrabold text-[#FF5A36] truncate">
                                Frame: {frameSpec.frameName}
                              </div>
                              <p className="text-[11px] text-[#52525B] leading-snug mt-1">
                                {badge.banglaSubtitle}
                              </p>
                            </div>
                          </div>

                          <div className="pt-1.5 border-t border-dashed border-[#E4E4E7] flex items-center justify-between">
                            {unlocked ? (
                              <button
                                type="button"
                                onClick={() => handleEquipBadge(badge.level)}
                                className={`w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-xl border-2 border-[#18181B] font-mono text-[11px] font-extrabold cursor-pointer transition-colors ${
                                  isEquipped
                                    ? 'bg-[#2EC4B6] text-[#18181B]'
                                    : 'bg-[#FFFBF2] hover:bg-[#FFC93C] text-[#18181B]'
                                }`}
                              >
                                <Pin className="w-3 h-3" />
                                <span>
                                  {isEquipped ? 'Equipped Frame on Profile' : 'Equip Frame on Profile'}
                                </span>
                              </button>
                            ) : (
                              <span className="w-full inline-flex items-center justify-center gap-1.5 py-1 font-mono text-[10px] font-bold text-[#A1A1AA]">
                                <Lock className="w-3 h-3" />
                                <span>Unlock Frame at Level {badge.level}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </motion.section>
            )}

            {/* ==================== 4. SOUND & VOLUME SETTINGS ==================== */}
            {section === 'sound' && (
              <motion.section
                key="sec-sound"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="brutal-card rounded-3xl p-5 sm:p-7 text-left"
              >
                <SoundControlsPanel />
              </motion.section>
            )}

            {/* ==================== 5. SAVE & BACKUP ==================== */}
            {section === 'backup' && (
              <motion.section
                key="sec-backup"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="brutal-card rounded-3xl p-5 sm:p-7 space-y-5 text-left"
              >
                <div className="pb-3 border-b-2 border-dashed border-[#E4E4E7]">
                  <h2 className="font-display font-extrabold text-xl text-[#18181B] flex items-center gap-2">
                    <HardDrive className="w-5 h-5 text-[#2EC4B6]" strokeWidth={2.5} />
                    <span>Local Account Storage &amp; Backup</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#52525B] mt-1">
                    তোর নাম, ছবি, XP, পয়েন্ট, লেভেল আর সব ব্যাজ অটোমেটিক ব্রাউজারের localStorage-এ সেভ থাকে। চাইলে ব্যাকআপ JSON ডাউনলোড বা রিস্টোর করতে পারিস।
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleExportAccount}
                    className="brutal-btn flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#D6F7F3] hover:bg-[#99F6E4] text-[#18181B] font-display font-extrabold text-sm cursor-pointer"
                  >
                    <Download className="w-4 h-4" strokeWidth={2.5} />
                    <span>Export Account Backup (.json)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="brutal-btn flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#FFFBF2] hover:bg-[#FFC93C] text-[#18181B] font-display font-extrabold text-sm cursor-pointer"
                  >
                    <Upload className="w-4 h-4" strokeWidth={2.5} />
                    <span>Import Backup (.json)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onReplayOnboarding();
                    }}
                    className="brutal-btn flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-white hover:bg-[#FFF9E5] text-[#18181B] font-display font-bold text-sm cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" strokeWidth={2.5} />
                    <span>Replay 3-Step Onboarding</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetAccount}
                    className="brutal-btn flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] font-display font-extrabold text-sm cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={2.5} />
                    <span>Reset Local Account</span>
                  </button>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </div>
    </main>
  );
}
