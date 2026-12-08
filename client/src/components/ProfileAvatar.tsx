import type { AvatarId, PlayerProfile } from '../../../shared/types';
import { MilestoneAvatarFrame } from './MilestoneAvatarFrame';

export interface DesignerCartoonAvatar {
  index: number;
  label: string;
  vibe: string;
  bg: string;
  src: string;
}

export const DESIGNER_CARTOON_AVATARS: readonly DesignerCartoonAvatar[] = [
  {
    index: 0,
    label: 'Hoodie Pixel',
    vibe: 'Headphones + Ctrl+S',
    bg: '#ECFCCB',
    src: '/assets/avatars/designer_1.png?v=1',
  },
  {
    index: 1,
    label: 'Chashma Artist',
    vibe: 'Vector Queen',
    bg: '#FFF1EC',
    src: '/assets/avatars/designer_2.png?v=1',
  },
  {
    index: 2,
    label: '3AM Beanie',
    vibe: 'Deadline Survivor',
    bg: '#EFF6FF',
    src: '/assets/avatars/designer_3.png?v=1',
  },
  {
    index: 3,
    label: 'Denim Creative',
    vibe: 'Art Direction Pro',
    bg: '#F3E8FF',
    src: '/assets/avatars/designer_4.png?v=1',
  },
] as const;

export function pickRandomDesignerAvatarIndex(exclude?: number): number {
  const pool = [0, 1, 2, 3].filter((i) => i !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getDesignerCartoonAvatar(index?: number): DesignerCartoonAvatar {
  const safe =
    typeof index === 'number' && Number.isInteger(index)
      ? ((index % DESIGNER_CARTOON_AVATARS.length) + DESIGNER_CARTOON_AVATARS.length) %
        DESIGNER_CARTOON_AVATARS.length
      : 0;
  return DESIGNER_CARTOON_AVATARS[safe];
}

/**
 * Resolves the active portrait image for any player:
 * - Uploaded personal photo (data:image/...) whenever provided
 * - Otherwise one of the 4 unique chibi-cartoon graphic designer avatars!
 */
export function resolvePlayerPortrait(
  profile: Pick<PlayerProfile, 'customAvatarDataUrl' | 'designerAvatarIndex'>
): { src: string; isCustomPhoto: boolean; bg: string; label: string } {
  if (
    typeof profile.customAvatarDataUrl === 'string' &&
    profile.customAvatarDataUrl.startsWith('data:image/')
  ) {
    return {
      src: profile.customAvatarDataUrl,
      isCustomPhoto: true,
      bg: '#FFFBF2',
      label: 'Uploaded Photo',
    };
  }
  const cartoon = getDesignerCartoonAvatar(profile.designerAvatarIndex);
  return {
    src: cartoon.src,
    isCustomPhoto: false,
    bg: cartoon.bg,
    label: cartoon.label,
  };
}

export interface AvatarMeta {
  id: AvatarId;
  label: string;
  bg: string;
  accent: string;
}

export const AVATAR_OPTIONS: AvatarMeta[] = [
  { id: 'pen_ninja', label: 'Pen Tool Ninja', bg: '#FFF1EC', accent: '#FF5A36' },
  { id: 'coffee_fuel', label: 'Cha & Coffee', bg: '#FFF9E5', accent: '#FFC93C' },
  { id: 'ctrl_z_hero', label: 'Ctrl+Z Hero', bg: '#EFF6FF', accent: '#3B82F6' },
  { id: 'pixel_owl', label: 'Night Pixel Owl', bg: '#F3E8FF', accent: '#8B5CF6' },
  { id: 'layer_beast', label: 'Layer 999', bg: '#ECFEFB', accent: '#2EC4B6' },
  { id: 'behance_star', label: 'Portfolio Star', bg: '#FEF3C7', accent: '#F59E0B' },
  { id: 'font_wizard', label: 'Font Hoarder', bg: '#FCE7F3', accent: '#EC4899' },
  { id: 'midnight_render', label: '3AM Renderer', bg: '#E0E7FF', accent: '#6366F1' },
];

export const DESIGNATION_OPTIONS = [
  {
    id: 'Junior Designer',
    title: 'Junior Designer',
    quips: 'সব রিসাইজ আর আর্জেন্ট কাজ আমার ঘাড়ে',
    tag: 'RESIZE SQUAD',
    bg: '#FFF1EC',
  },
  {
    id: 'Senior Designer',
    title: 'Senior Designer',
    quips: 'ডিজাইনের চেয়ে মিটিং আর ফিডব্যাক বেশি',
    tag: 'DECK VETERAN',
    bg: '#EFF6FF',
  },
  {
    id: 'Intern / Fresher',
    title: 'Intern / Fresher',
    quips: 'এক্সপেরিয়েন্সের খোঁজে রেফারেন্স খুঁজছি ভাই',
    tag: 'XP HUNTER',
    bg: '#FFF9E5',
  },
  {
    id: 'Freelance Survivor',
    title: 'Freelance Survivor',
    quips: 'ক্লায়েন্ট, লোডশেডিং আর চা—তিনটাই সামলাই',
    tag: 'SOLO BOSS',
    bg: '#ECFEFB',
  },
] as const;

export const COPING_OPTIONS = [
  {
    id: 'প্রতি ২ সেকেন্ডে Ctrl+S',
    title: 'প্রতি ২ সেকেন্ডে Ctrl+S',
    sub: 'ফটোশপ ক্র্যাশ ট্রমা সার্ভাইভার',
    code: 'SAVE_SPAM',
  },
  {
    id: 'চা ছাড়া ফটোশপ ওপেন হয় না',
    title: 'চা ছাড়া ফটোশপ ওপেন হয় না',
    sub: 'ক্রিয়েটিভিটি চালিত হয় দুধ-চায়ে',
    code: 'CHA_POWERED',
  },
  {
    id: 'Portfolio রেডি, সুযোগ পেন্ডিং',
    title: 'Portfolio রেডি, সুযোগ পেন্ডিং',
    sub: 'Behance চকচকে, অ্যাসাইনমেন্ট খালি',
    code: 'PENDING_VIP',
  },
  {
    id: '“একটু পপ করো” শুনেও হাসি',
    title: '“একটু পপ করো” শুনেও হাসি',
    sub: 'অসীম এজেন্সি ধৈর্যের অধিকারী',
    code: 'ZEN_MASTER',
  },
] as const;

export const FUNNY_RANDOM_NAMES = [
  'রিসাইজ রাকিব',
  'পিক্সেল প্রিয়া',
  'ভেক্টর ভাই',
  'লেয়ার লাবিব',
  'ফন্ট ফারহান',
  'ব্রিফ বিপাশা',
  'মকআপ মাহিন',
  'ড্রাফট দিয়া',
];

export function getAvatarMeta(id: AvatarId): AvatarMeta {
  return AVATAR_OPTIONS.find((a) => a.id === id) ?? AVATAR_OPTIONS[0];
}

interface ProfileAvatarProps {
  avatarId: AvatarId;
  designerAvatarIndex?: number;
  customPhotoUrl?: string | null;
  milestoneFrameLevel?: number | null;
  frameLocked?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Renders either the player's uploaded personal photo or one of the 4 unique chibi-cartoon
 * graphic designer portraits, optionally wrapped in an unlocked funny Milestone Profile Frame!
 */
export function ProfileAvatar({
  avatarId: _avatarId,
  designerAvatarIndex,
  customPhotoUrl,
  milestoneFrameLevel = null,
  frameLocked = false,
  size = 'md',
  className = '',
}: ProfileAvatarProps) {
  const hasMilestoneFrame =
    typeof milestoneFrameLevel === 'number' && milestoneFrameLevel > 0;

  const dims =
    size === 'xs'
      ? 'w-7 h-7 rounded-lg border-[1.5px]'
      : size === 'sm'
        ? 'w-9 h-9 rounded-xl border-2'
        : size === 'lg'
          ? `w-20 h-20 rounded-2xl ${hasMilestoneFrame ? 'border-0' : 'border-[2.5px] shadow-[3px_3px_0px_#18181B]'}`
          : `w-12 h-12 rounded-xl ${hasMilestoneFrame ? 'border-0' : 'border-2 shadow-[2px_2px_0px_#18181B]'}`;

  const cartoon = getDesignerCartoonAvatar(designerAvatarIndex);
  const portraitEl =
    customPhotoUrl && customPhotoUrl.startsWith('data:image/') ? (
      <span
        className={`inline-flex items-center justify-center shrink-0 border-[#18181B] overflow-hidden select-none bg-[#FFFBF2] ${dims} ${className}`}
      >
        <img
          src={customPhotoUrl}
          alt="Player profile photo"
          className="w-full h-full object-cover"
          draggable={false}
        />
      </span>
    ) : (
      <span
        className={`inline-flex items-end justify-center shrink-0 border-[#18181B] overflow-hidden select-none ${dims} ${className}`}
        style={{ backgroundColor: cartoon.bg }}
        aria-label={cartoon.label}
      >
        <img
          src={cartoon.src}
          alt={cartoon.label}
          className="w-[96%] h-[96%] object-contain object-bottom"
          draggable={false}
        />
      </span>
    );

  if (hasMilestoneFrame) {
    return (
      <MilestoneAvatarFrame
        level={milestoneFrameLevel}
        size={size}
        locked={frameLocked}
      >
        {portraitEl}
      </MilestoneAvatarFrame>
    );
  }

  return portraitEl;
}
