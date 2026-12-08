import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Volume2, VolumeX, Music, SlidersHorizontal, X, Gamepad2 } from 'lucide-react';
import type { PlayerProfile } from '../../../shared/types';
import { ProfileAvatar } from './ProfileAvatar';
import { MilestoneBadgeIcon } from './MilestoneBadge';
import { SoundControlsPanel } from './SoundControlsPanel';
import { computeLevelInfo, getMilestoneBadge } from '../utils/progression';

interface TopBarProps {
  phase:
    | 'welcome'
    | 'onboarding'
    | 'id_card'
    | 'hub'
    | 'profile'
    | 'loading'
    | 'question'
    | 'reaction'
    | 'result'
    | 'game_escape'
    | 'game_whack'
    | 'game_scaler'
    | 'game_chat'
    | 'game_catcher'
    | 'game_ctrls'
    | 'game_pixeleye'
    | 'game_memory';
  currentQuestionNumber?: number;
  totalQuestions?: number;
  soundEnabled: boolean;
  bgmEnabled: boolean;
  playerProfile: PlayerProfile;
  onToggleSound: () => void;
  onToggleBgm: () => void;
  onOpenProfile: () => void;
  onOpenHub?: () => void;
  onBrandClick?: () => void;
}

export function TopBar({
  phase,
  currentQuestionNumber,
  totalQuestions,
  soundEnabled,
  bgmEnabled,
  playerProfile,
  onToggleSound,
  onToggleBgm,
  onOpenProfile,
  onOpenHub,
  onBrandClick,
}: TopBarProps) {
  const [mixerOpen, setMixerOpen] = useState(false);
  const mixerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mixerOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (mixerRef.current && !mixerRef.current.contains(e.target as Node)) {
        setMixerOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMixerOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [mixerOpen]);

  const showProgress =
    (phase === 'question' || phase === 'reaction') &&
    typeof currentQuestionNumber === 'number' &&
    typeof totalQuestions === 'number' &&
    totalQuestions > 0;

  const progressPct = showProgress
    ? Math.min(100, Math.round((currentQuestionNumber! / totalQuestions!) * 100))
    : 0;

  const levelInfo = computeLevelInfo(playerProfile.progress.totalXp);
  const equippedBadge =
    playerProfile.progress.equippedBadgeLevel !== null &&
    playerProfile.progress.equippedBadgeLevel <= levelInfo.level
      ? getMilestoneBadge(playerProfile.progress.equippedBadgeLevel)
      : null;

  return (
    <header
      className={`w-full ${
        phase === 'result'
          ? 'max-w-7xl'
          : phase === 'welcome' || phase === 'profile' || phase === 'hub'
            ? 'max-w-[1160px]'
            : 'max-w-5xl'
      } mx-auto px-3 sm:px-6 pt-3.5 pb-2 flex items-center justify-between gap-2 sm:gap-3 relative z-40`}
    >
      {/* Brand Pill + Quick Game Hub Shortcut */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBrandClick}
          className="group inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white border-2 border-[#18181B] shadow-[3px_3px_0px_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#18181B] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_#18181B] transition-all cursor-pointer"
          title="Return to Welcome Screen"
        >
          <span className="flex items-center gap-1" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF5A36] border border-[#18181B]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#FFC93C] border border-[#18181B]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#2EC4B6] border border-[#18181B]" />
          </span>
          <span className="font-mono font-bold text-sm sm:text-base tracking-tight text-[#18181B]">
            V&amp;C<span className="text-[#FF5A36]">.exe</span>
          </span>
        </button>

        {playerProfile.onboarded && onOpenHub && phase !== 'hub' && phase !== 'onboarding' && (
          <button
            type="button"
            onClick={onOpenHub}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFC93C] hover:bg-[#FBBF24] border-2 border-[#18181B] shadow-[3px_3px_0px_#18181B] font-display font-extrabold text-xs text-[#18181B] transition-all hover:-translate-y-0.5 cursor-pointer"
            title="Switch to another V&C.exe Mini-Game"
          >
            <Gamepad2 className="w-3.5 h-3.5" strokeWidth={2.5} />
            <span>All Games</span>
          </button>
        )}
      </div>

      {/* Center Progress Bar (Question / Reaction Screens Only) */}
      {showProgress ? (
        <div className="flex-1 max-w-sm mx-2 hidden md:flex items-center gap-3">
          <div className="flex-1 h-4 bg-white border-2 border-[#18181B] rounded-full overflow-hidden p-0.5 shadow-[2px_2px_0px_#18181B]">
            <div
              className="h-full rounded-full bg-[#FF5A36] transition-all duration-400 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="font-mono font-bold text-xs px-2.5 py-1 rounded-lg bg-[#FFC93C] border-2 border-[#18181B] whitespace-nowrap">
            {String(currentQuestionNumber).padStart(2, '0')} /{' '}
            {String(totalQuestions).padStart(2, '0')}
          </span>
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* Right Controls: Profile Chip + BGM + SFX + Audio Mixer Popover */}
      <div className="flex items-center gap-1.5 sm:gap-2" ref={mixerRef}>
        <button
          type="button"
          onClick={onOpenProfile}
          className={`inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border-2 border-[#18181B] shadow-[3px_3px_0px_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#18181B] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_#18181B] transition-all cursor-pointer ${
            phase === 'profile' ? 'bg-[#FFC93C]' : 'bg-white'
          }`}
          title="Open Studio Profile, Badges & Settings"
        >
          <ProfileAvatar
            avatarId={playerProfile.avatarId}
            designerAvatarIndex={playerProfile.designerAvatarIndex}
            customPhotoUrl={playerProfile.customAvatarDataUrl}
            milestoneFrameLevel={equippedBadge ? equippedBadge.level : null}
            size="xs"
          />
          <span className="max-w-[90px] truncate font-display font-bold text-xs text-[#18181B]">
            {playerProfile.onboarded && playerProfile.name.trim()
              ? playerProfile.name.trim()
              : 'Profile'}
          </span>
          <span className="font-mono text-[10px] font-black px-1.5 py-0.5 rounded-md bg-[#18181B] text-[#FFC93C]">
            LV.{levelInfo.level}
          </span>
          <span
            className={`hidden sm:inline-block font-mono text-[10px] font-black px-1.5 py-0.5 rounded-md border border-[#18181B] ${
              (playerProfile.progress.points ?? 0) >= 0
                ? 'bg-[#B8EA14] text-[#18181B]'
                : 'bg-[#FFE4E6] text-[#E11D48]'
            }`}
            title="Agency Points Balance"
          >
            {playerProfile.progress.points ?? 0} PTS
          </span>
          {equippedBadge && (
            <span className="hidden md:inline-flex -mr-0.5">
              <MilestoneBadgeIcon badge={equippedBadge} unlocked size="sm" />
            </span>
          )}
        </button>

        {/* Subtle BGM Quick Toggle */}
        <button
          type="button"
          onClick={onToggleBgm}
          aria-label={bgmEnabled ? 'Mute background music' : 'Enable background music'}
          aria-pressed={bgmEnabled}
          title={bgmEnabled ? 'Background Ambience: ON' : 'Background Ambience: OFF'}
          className={`inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-2 border-[#18181B] shadow-[3px_3px_0px_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#18181B] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_#18181B] transition-all cursor-pointer ${
            bgmEnabled ? 'bg-[#F3E8FF] text-[#18181B]' : 'bg-[#F4F4F5] text-[#A1A1AA]'
          }`}
        >
          <Music className="w-4 h-4" strokeWidth={2.5} />
        </button>

        {/* SFX Quick Toggle */}
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          aria-pressed={soundEnabled}
          title={soundEnabled ? 'Comedy SFX: ON' : 'Comedy SFX MUTED — Click to turn ON!'}
          className={`inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-2 border-[#18181B] shadow-[3px_3px_0px_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#18181B] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_#18181B] transition-all cursor-pointer ${
            soundEnabled ? 'bg-[#D6F7F3] text-[#18181B]' : 'bg-[#FFE4E6] text-[#E11D48]'
          }`}
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4" strokeWidth={2.5} />
          ) : (
            <VolumeX className="w-4 h-4" strokeWidth={2.5} />
          )}
        </button>

        {/* Quick Volume & Sound Settings Mixer Popover Button */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMixerOpen((v) => !v)}
            aria-label="Sound & Volume Settings"
            aria-expanded={mixerOpen}
            title="Sound & Volume Mixer Settings"
            className={`inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-2 border-[#18181B] shadow-[3px_3px_0px_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#18181B] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_#18181B] transition-all cursor-pointer ${
              mixerOpen ? 'bg-[#FFC93C] text-[#18181B]' : 'bg-white text-[#18181B]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" strokeWidth={2.5} />
          </button>

          <AnimatePresence>
            {mixerOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ duration: 0.16 }}
                className="absolute right-0 top-12 w-80 sm:w-88 brutal-card rounded-2xl p-4 z-50 text-left"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#18181B]">
                    Audio &amp; Volume Mixer
                  </span>
                  <button
                    type="button"
                    onClick={() => setMixerOpen(false)}
                    className="w-6 h-6 rounded-lg border border-[#18181B] bg-[#F4F4F5] hover:bg-[#FFC93C] flex items-center justify-center cursor-pointer"
                    aria-label="Close mixer"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={2.5} />
                  </button>
                </div>
                <SoundControlsPanel compact />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
