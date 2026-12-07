import type { MilestoneBadge } from '../utils/progression';

interface MilestoneBadgeIconProps {
  badge: MilestoneBadge;
  unlocked: boolean;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Crisp bespoke neo-brutalist SVG emblem for every 10-level milestone badge (Lv. 10 .. Lv. 999).
 */
export function MilestoneBadgeIcon({
  badge,
  unlocked,
  size = 'md',
}: MilestoneBadgeIconProps) {
  const dims =
    size === 'sm'
      ? 'w-9 h-9'
      : size === 'lg'
        ? 'w-16 h-16'
        : 'w-12 h-12';

  const fill = unlocked ? badge.primaryColor : '#D4D4D8';
  const bg = unlocked ? badge.secondaryColor : '#F4F4F5';
  const stroke = unlocked ? '#18181B' : '#71717A';
  const labelColor =
    unlocked && (badge.primaryColor === '#18181B' || badge.primaryColor === '#3B82F6' || badge.primaryColor === '#8B5CF6' || badge.primaryColor === '#E11D48' || badge.primaryColor === '#EC4899')
      ? '#FFFBF2'
      : '#18181B';

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${dims} ${
        unlocked ? '' : 'opacity-65 grayscale'
      }`}
      title={`${badge.title} (Lv. ${badge.level})`}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[2px_2px_0_rgba(24,24,27,0.9)]">
        {/* Emblem shape per Prestige Tier */}
        {badge.emblemType === 'shield' && (
          <path
            d="M32 5L54 13V30C54 45 44 54 32 59C20 54 10 45 10 30V13L32 5Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        )}
        {badge.emblemType === 'hex' && (
          <polygon
            points="32,5 56,18 56,46 32,59 8,46 8,18"
            fill={fill}
            stroke={stroke}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        )}
        {badge.emblemType === 'star' && (
          <polygon
            points="32,4 39,20 57,22 44,34 47,52 32,43 17,52 20,34 7,22 25,20"
            fill={fill}
            stroke={stroke}
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
        )}
        {badge.emblemType === 'diamond' && (
          <polygon
            points="32,4 58,32 32,60 6,32"
            fill={fill}
            stroke={stroke}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        )}
        {badge.emblemType === 'seal' && (
          <>
            <circle cx="32" cy="32" r="26" fill={bg} stroke={stroke} strokeWidth="3.5" />
            <circle cx="32" cy="32" r="20" fill={fill} stroke={stroke} strokeWidth="2.5" strokeDasharray="4 2" />
          </>
        )}
        {badge.emblemType === 'bolt' && (
          <rect
            x="9"
            y="9"
            width="46"
            height="46"
            rx="14"
            fill={fill}
            stroke={stroke}
            strokeWidth="3.5"
          />
        )}
        {badge.emblemType === 'prism' && (
          <polygon
            points="32,5 57,24 47,55 17,55 7,24"
            fill={fill}
            stroke={stroke}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        )}
        {badge.emblemType === 'laurel' && (
          <>
            <circle cx="32" cy="32" r="25" fill={fill} stroke={stroke} strokeWidth="3.5" />
            <circle cx="32" cy="32" r="19" fill="none" stroke="#FFFBF2" strokeWidth="2" strokeDasharray="3 3" />
          </>
        )}
        {badge.emblemType === 'crown' && (
          <path
            d="M10 48L6 20L21 31L32 11L43 31L58 20L54 48Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        )}
        {badge.emblemType === 'mythic' && (
          <>
            <polygon
              points="32,3 41,16 57,17 48,31 55,46 40,48 32,61 24,48 9,46 16,31 7,17 23,16"
              fill={fill}
              stroke="#FFC93C"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
          </>
        )}

        {/* Inner level number */}
        <text
          x="32"
          y={badge.emblemType === 'crown' ? '42' : '37'}
          textAnchor="middle"
          fill={unlocked ? (badge.emblemType === 'mythic' ? '#FFC93C' : labelColor) : '#52525B'}
          fontFamily="JetBrains Mono, monospace"
          fontWeight="800"
          fontSize={badge.level >= 100 ? '14' : '16'}
        >
          {badge.level}
        </text>
      </svg>
    </span>
  );
}
