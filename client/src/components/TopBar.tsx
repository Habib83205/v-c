import { Volume2, VolumeX, Music } from 'lucide-react';
import type { PlayerProfile } from '../../../shared/types';
import { ProfileAvatar } from './ProfileAvatar';
import { MilestoneBadgeIcon } from './MilestoneBadge';
import { computeLevelInfo, getMilestoneBadge } from '../utils/progression';

interface TopBarProps {
  phase:
    | 'welcome'
    | 'onboarding'
    | 'id_card'
    | 'profile'
    | 'loading'
    | 'question'
    | 'reaction'
    | 'result';
  currentQuestionNumber?: number;
  totalQuestions?: number;
  soundEnabled: boolean;
  bgmEnabled: boolean;
  playerProfile: PlayerProfile;
  onToggleSound: () => void;
  onToggleBgm: () => void;
  onOpenProfile: () => void;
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
  onBrandClick,
}: TopBarProps) {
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
          : phase === 'welcome'
            ? 'max-w-[1160px]'
            : 'max-w-5xl'
      } mx-auto px-3 sm:px-6 pt-3.5 pb-2 flex items-center justify-between gap-2 sm:gap-3`}
    >
      {/* Brand Pill */}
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

      {/* Right Controls: Clean Profile Chip + BGM + SFX (NO Live AI badge!) */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenProfile}
          className={`inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border-2 border-[#18181B] shadow-[3px_3px_0px_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#18181B] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_#18181B] transition-all cursor-pointer ${
            phase === 'profile' ? 'bg-[#FFC93C]' : 'bg-white'
          }`}
          title="Open Personalized Profile & Milestone Badges"
        >
          <ProfileAvatar
            avatarId={playerProfile.avatarId}
            designerAvatarIndex={playerProfile.designerAvatarIndex}
            customPhotoUrl={playerProfile.customAvatarDataUrl}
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
            className={`font-mono text-[10px] font-black px-1.5 py-0.5 rounded-md border border-[#18181B] ${
              (playerProfile.progress.points ?? 0) >= 0
                ? 'bg-[#B8EA14] text-[#18181B]'
                : 'bg-[#FFE4E6] text-[#E11D48]'
            }`}
            title="Agency Points Balance"
          >
            {playerProfile.progress.points ?? 0} PTS
          </span>
          {equippedBadge && (
            <span className="hidden sm:inline-flex -mr-0.5">
              <MilestoneBadgeIcon badge={equippedBadge} unlocked size="sm" />
            </span>
          )}
        </button>

        {/* Background Groove (BGM) Toggle */}
        <button
          type="button"
          onClick={onToggleBgm}
          aria-label={bgmEnabled ? 'Mute background music' : 'Enable background music'}
          aria-pressed={bgmEnabled && soundEnabled}
          title={bgmEnabled && soundEnabled ? 'Background groove: ON' : 'Background groove: OFF'}
          className={`inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-2 border-[#18181B] shadow-[3px_3px_0px_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#18181B] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_#18181B] transition-all cursor-pointer ${
            bgmEnabled && soundEnabled
              ? 'bg-[#FFF9E5] text-[#18181B]'
              : 'bg-[#F4F4F5] text-[#A1A1AA]'
          }`}
        >
          <Music className="w-4 h-4" strokeWidth={2.5} />
        </button>

        {/* Master SFX Toggle */}
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          aria-pressed={soundEnabled}
          title={soundEnabled ? 'Sound effects: ON' : 'Sound MUTED — Click to turn ON!'}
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
      </div>
    </header>
  );
}
