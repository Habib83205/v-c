import type { AvatarId } from '../../../shared/types';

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
    sub: 'অসীম কর্পোরেট ধৈর্যের অধিকারী',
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
  customPhotoUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Renders either the player's uploaded personal photo or one of the 8 bespoke cartoon designer icons.
 */
export function ProfileAvatar({
  avatarId,
  customPhotoUrl,
  size = 'md',
  className = '',
}: ProfileAvatarProps) {
  const meta = getAvatarMeta(avatarId);

  const dims =
    size === 'xs'
      ? 'w-7 h-7 rounded-lg border-[1.5px]'
      : size === 'sm'
        ? 'w-9 h-9 rounded-xl border-2'
        : size === 'lg'
          ? 'w-20 h-20 rounded-2xl border-[2.5px] shadow-[3px_3px_0px_#18181B]'
          : 'w-12 h-12 rounded-xl border-2 shadow-[2px_2px_0px_#18181B]';

  if (customPhotoUrl && customPhotoUrl.startsWith('data:image/')) {
    return (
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
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 border-[#18181B] select-none ${dims} ${className}`}
      style={{ backgroundColor: meta.bg }}
      aria-label={meta.label}
    >
      <svg viewBox="0 0 48 48" className="w-[78%] h-[78%]" fill="none">
        {avatarId === 'pen_ninja' && (
          <>
            <path
              d="M24 6L36 26L28 32L24 41L20 32L12 26L24 6Z"
              fill="#FF5A36"
              stroke="#18181B"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <line x1="24" y1="6" x2="24" y2="21" stroke="#18181B" strokeWidth="2.6" />
            <circle cx="24" cy="23" r="3.6" fill="#FFFBF2" stroke="#18181B" strokeWidth="2.5" />
            <rect x="17" y="37" width="14" height="5" rx="2" fill="#FFC93C" stroke="#18181B" strokeWidth="2.4" />
          </>
        )}

        {avatarId === 'coffee_fuel' && (
          <>
            <path d="M17 13C17 9 20 9 20 6" stroke="#18181B" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M25 13C25 9 28 9 28 6" stroke="#18181B" strokeWidth="2.6" strokeLinecap="round" />
            <path
              d="M34 21H38C40.5 21 42 23 42 26C42 29 40.5 31 38 31H34"
              stroke="#18181B"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <rect x="10" y="17" width="24" height="23" rx="6" fill="#FFC93C" stroke="#18181B" strokeWidth="2.8" />
            <circle cx="18" cy="27" r="2" fill="#18181B" />
            <circle cx="26" cy="27" r="2" fill="#18181B" />
            <path d="M19 32.5C20.5 34.5 23.5 34.5 25 32.5" stroke="#18181B" strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}

        {avatarId === 'ctrl_z_hero' && (
          <>
            <rect x="7" y="9" width="34" height="30" rx="8" fill="#3B82F6" stroke="#18181B" strokeWidth="2.8" />
            <path
              d="M17 21H29C32.3 21 35 23.7 35 27C35 30.3 32.3 33 29 33H21"
              stroke="#FFFBF2"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              d="M21 16L15 21L21 26"
              stroke="#FFC93C"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}

        {avatarId === 'pixel_owl' && (
          <>
            <path
              d="M12 18C12 12 17 9 24 9C31 9 36 12 36 18V33C36 37 31 40 24 40C17 40 12 37 12 33V18Z"
              fill="#8B5CF6"
              stroke="#18181B"
              strokeWidth="2.8"
            />
            <circle cx="18.5" cy="22" r="5.5" fill="#FFFBF2" stroke="#18181B" strokeWidth="2.5" />
            <circle cx="29.5" cy="22" r="5.5" fill="#FFFBF2" stroke="#18181B" strokeWidth="2.5" />
            <circle cx="19.5" cy="22" r="2.2" fill="#18181B" />
            <circle cx="30.5" cy="22" r="2.2" fill="#18181B" />
            <path d="M21.5 28L24 32L26.5 28H21.5Z" fill="#FFC93C" stroke="#18181B" strokeWidth="2" strokeLinejoin="round" />
          </>
        )}

        {avatarId === 'layer_beast' && (
          <>
            <path d="M24 8L40 16L24 24L8 16L24 8Z" fill="#2EC4B6" stroke="#18181B" strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M8 24L24 32L40 24" stroke="#18181B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M8 32L24 40L40 32" stroke="#FF5A36" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {avatarId === 'behance_star' && (
          <>
            <path
              d="M24 6L29.4 17.2L41.8 18.8L32.7 27.4L35 39.8L24 33.8L13 39.8L15.3 27.4L6.2 18.8L18.6 17.2L24 6Z"
              fill="#FFC93C"
              stroke="#18181B"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <circle cx="20.5" cy="23" r="1.8" fill="#18181B" />
            <circle cx="27.5" cy="23" r="1.8" fill="#18181B" />
            <path d="M21 27.5C22.5 29.2 25.5 29.2 27 27.5" stroke="#18181B" strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}

        {avatarId === 'font_wizard' && (
          <>
            <rect x="8" y="8" width="32" height="32" rx="8" fill="#EC4899" stroke="#18181B" strokeWidth="2.8" />
            <path
              d="M16 33L24 14L32 33M19 27H29"
              stroke="#FFFBF2"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="34" cy="14" r="3" fill="#FFC93C" stroke="#18181B" strokeWidth="1.8" />
          </>
        )}

        {avatarId === 'midnight_render' && (
          <>
            <path
              d="M33 32.5C25.5 32.5 19.5 26.5 19.5 19C19.5 15.2 21 11.7 23.5 9.2C15.5 10.2 9.5 17 9.5 25.2C9.5 34.1 16.7 41.3 25.6 41.3C32.2 41.3 37.9 37.3 40.3 31.6C38.1 32.2 35.6 32.5 33 32.5Z"
              fill="#6366F1"
              stroke="#18181B"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path d="M32 10L34 15L39 17L34 19L32 24L30 19L25 17L30 15L32 10Z" fill="#FFC93C" stroke="#18181B" strokeWidth="1.8" />
          </>
        )}
      </svg>
    </span>
  );
}
