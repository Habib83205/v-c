import type { ReactNode } from 'react';
import { getMilestoneFrameSpec, type MilestoneFrameSpec } from '../utils/milestoneFrames';

interface MilestoneAvatarFrameProps {
  level: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  locked?: boolean;
  children: ReactNode;
}

function FrameBorderSvg({ spec, compact }: { spec: MilestoneFrameSpec; compact: boolean }) {
  const p = spec.primaryColor;
  const s = spec.secondaryColor;
  const a = spec.accentColor;

  switch (spec.borderStyle) {
    case 'caution_tape':
      return (
        <g>
          {/* Yellow & Ink Hazard Caution Border */}
          <rect x="-5" y="-5" width="110" height="110" rx="22" fill="none" stroke="#18181B" strokeWidth="9" />
          <rect
            x="-5"
            y="-5"
            width="110"
            height="110"
            rx="22"
            fill="none"
            stroke={p}
            strokeWidth="5.5"
            strokeDasharray="11 8"
          />
          <rect x="-1" y="-1" width="102" height="102" rx="18" fill="none" stroke="#18181B" strokeWidth="2" />
        </g>
      );

    case 'ps_transform':
      return (
        <g>
          {/* Photoshop Bounding Box + 8 Resize Handles */}
          <rect x="-4" y="-4" width="108" height="108" rx="16" fill="none" stroke={p} strokeWidth="3.5" />
          <rect
            x="-7"
            y="-7"
            width="114"
            height="114"
            rx="4"
            fill="none"
            stroke={a}
            strokeWidth="1.8"
            strokeDasharray="5 3"
          />
          {!compact &&
            [
              [-10, -10],
              [46, -10],
              [102, -10],
              [-10, 46],
              [102, 46],
              [-10, 102],
              [46, 102],
              [102, 102],
            ].map(([hx, hy], idx) => (
              <rect
                key={idx}
                x={hx}
                y={hy}
                width="8"
                height="8"
                fill="#FFFFFF"
                stroke={p}
                strokeWidth="2"
              />
            ))}
        </g>
      );

    case 'retro_window':
      return (
        <g>
          {/* Classic OS App Window Frame with top bar & traffic lights */}
          <rect x="-5" y="-12" width="110" height="117" rx="12" fill="none" stroke="#18181B" strokeWidth="4" />
          <path d="M-5 2 L-5 -4 Q-5 -12 4 -12 L96 -12 Q105 -12 105 -4 L105 2 Z" fill={p} stroke="#18181B" strokeWidth="2.5" />
          <circle cx="6" cy="-5" r="3" fill="#EF4444" stroke="#18181B" strokeWidth="1.2" />
          <circle cx="16" cy="-5" r="3" fill="#FFC93C" stroke="#18181B" strokeWidth="1.2" />
          <circle cx="26" cy="-5" r="3" fill="#22C55E" stroke="#18181B" strokeWidth="1.2" />
          <rect x="-3" y="1" width="106" height="102" rx="10" fill="none" stroke={s} strokeWidth="2" />
        </g>
      );

    case 'revision_stack':
      return (
        <g>
          {/* Messy Stacked Offset Paper Frames behind portrait */}
          <rect
            x="-6"
            y="-6"
            width="112"
            height="112"
            rx="19"
            fill="none"
            stroke={a}
            strokeWidth="4"
            transform="rotate(-4 50 50)"
          />
          <rect
            x="-5"
            y="-5"
            width="110"
            height="110"
            rx="19"
            fill="none"
            stroke="#18181B"
            strokeWidth="6.5"
          />
          <rect x="-5" y="-5" width="110" height="110" rx="19" fill="none" stroke={p} strokeWidth="3.8" />
        </g>
      );

    case 'comic_burst':
      return (
        <g>
          {/* Pop-Art Spiked Comic Action Frame */}
          <polygon
            points="50,-14 63,-5 82,-12 87,4 106,8 103,26 114,42 103,58 112,76 96,86 96,104 78,103 65,113 50,104 35,113 22,103 4,104 4,86 -12,76 -3,58 -14,42 -3,26 -6,8 13,4 18,-12 37,-5"
            fill="none"
            stroke="#18181B"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <polygon
            points="50,-14 63,-5 82,-12 87,4 106,8 103,26 114,42 103,58 112,76 96,86 96,104 78,103 65,113 50,104 35,113 22,103 4,104 4,86 -12,76 -3,58 -14,42 -3,26 -6,8 13,4 18,-12 37,-5"
            fill="none"
            stroke={p}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect x="-2" y="-2" width="104" height="104" rx="18" fill="none" stroke={a} strokeWidth="3.5" />
        </g>
      );

    case 'alarm_siren':
      return (
        <g>
          {/* Flashing Red/Blue Emergency Deadline Border */}
          <rect x="-5" y="-5" width="110" height="110" rx="22" fill="none" stroke="#18181B" strokeWidth="8" />
          <path d="M16 -5 H50" stroke={p} strokeWidth="4.8" strokeLinecap="round" />
          <path d="M50 -5 H84" stroke={a} strokeWidth="4.8" strokeLinecap="round" />
          <path d="M105 16 V84" stroke={a} strokeWidth="4.8" strokeLinecap="round" />
          <path d="M-5 16 V84" stroke={p} strokeWidth="4.8" strokeLinecap="round" />
          <path d="M16 105 H84" stroke={p} strokeWidth="4.8" strokeLinecap="round" />
        </g>
      );

    case 'cha_scallop':
      return (
        <g>
          {/* Warm Festive Scalloped Dhaka Tea-Stall Frame */}
          <rect x="-5" y="-5" width="110" height="110" rx="24" fill="none" stroke="#18181B" strokeWidth="8.5" />
          <rect x="-5" y="-5" width="110" height="110" rx="24" fill="none" stroke={p} strokeWidth="5.2" />
          <rect
            x="-5"
            y="-5"
            width="110"
            height="110"
            rx="24"
            fill="none"
            stroke={a}
            strokeWidth="2.4"
            strokeDasharray="2 7"
            strokeLinecap="round"
          />
        </g>
      );

    case 'stamp_perforated':
      return (
        <g>
          {/* Postage / Official Agency Rubber Stamp Border */}
          <rect
            x="-6"
            y="-6"
            width="112"
            height="112"
            rx="16"
            fill="none"
            stroke="#18181B"
            strokeWidth="7"
            strokeDasharray="6 4"
          />
          <rect x="-2" y="-2" width="104" height="104" rx="16" fill="none" stroke={p} strokeWidth="4" />
          <circle cx="-4" cy="-4" r="4" fill={a} stroke="#18181B" strokeWidth="1.6" />
          <circle cx="104" cy="-4" r="4" fill={a} stroke="#18181B" strokeWidth="1.6" />
          <circle cx="-4" cy="104" r="4" fill={a} stroke="#18181B" strokeWidth="1.6" />
          <circle cx="104" cy="104" r="4" fill={a} stroke="#18181B" strokeWidth="1.6" />
        </g>
      );

    case 'glitch_rgb':
      return (
        <g>
          {/* Cyber RGB Glitch Split Frame */}
          <rect x="-7" y="-5" width="110" height="110" rx="20" fill="none" stroke="#EF4444" strokeWidth="3.5" opacity="0.88" />
          <rect x="-3" y="-5" width="110" height="110" rx="20" fill="none" stroke="#06B6D4" strokeWidth="3.5" opacity="0.88" />
          <rect x="-5" y="-5" width="110" height="110" rx="20" fill="none" stroke="#18181B" strokeWidth="4.5" />
          <rect x="-5" y="-5" width="110" height="110" rx="20" fill="none" stroke={p} strokeWidth="2" />
        </g>
      );

    case 'mythic_royal':
    default:
      return (
        <g>
          {/* Royal Golden Laurel & Prestige Double Frame */}
          <rect x="-6" y="-6" width="112" height="112" rx="24" fill="none" stroke="#18181B" strokeWidth="9.5" />
          <rect x="-6" y="-6" width="112" height="112" rx="24" fill="none" stroke={p} strokeWidth="5.5" />
          <rect x="-1" y="-1" width="102" height="102" rx="19" fill="none" stroke={a} strokeWidth="2.2" />
          {/* Side gold laurel dots */}
          {!compact &&
            [24, 42, 60, 78].map((ly) => (
              <g key={ly}>
                <circle cx="-6" cy={ly} r="3.2" fill={a} stroke="#18181B" strokeWidth="1.4" />
                <circle cx="106" cy={ly} r="3.2" fill={a} stroke="#18181B" strokeWidth="1.4" />
              </g>
            ))}
        </g>
      );
  }
}

function FunnyTopperProp({ spec, compact }: { spec: MilestoneFrameSpec; compact: boolean }) {
  const p = spec.primaryColor;
  const a = spec.accentColor;

  switch (spec.propType) {
    case 'free_ot_tag':
      return (
        <g>
          {/* Hanging "FREE!" price tag top-left + cartoon sweat drop top-right */}
          <g transform="translate(-8, -14) rotate(-14)">
            <rect x="0" y="0" width="38" height="18" rx="5" fill="#FF5A36" stroke="#18181B" strokeWidth="2.2" />
            <circle cx="6" cy="9" r="2.2" fill="#FFFBF2" />
            {!compact && (
              <text x="23" y="12.5" textAnchor="middle" fill="#FFFBF2" fontSize="8.5" fontWeight="900" fontFamily="JetBrains Mono, monospace">
                ৳0
              </text>
            )}
          </g>
          {/* Blue comic sweat drop */}
          <path
            d="M102 -12 C102 -12 110 0 110 5 A8 8 0 1 1 94 5 C94 0 102 -12 102 -12 Z"
            fill="#38BDF8"
            stroke="#18181B"
            strokeWidth="2.2"
          />
        </g>
      );

    case 'crop_handles':
      return (
        <g>
          {/* Mini Crop Tool badge top-right */}
          <g transform="translate(82, -16)">
            <rect x="0" y="0" width="26" height="26" rx="7" fill="#0EA5E9" stroke="#18181B" strokeWidth="2.4" />
            <path d="M7 4 V18 H21 M11 8 H18 V22" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        </g>
      );

    case 'error_404':
      return (
        <g>
          {/* Red Warning Alert Triangle top-right */}
          <g transform="translate(80, -18)">
            <polygon points="15,0 30,26 0,26" fill="#FFC93C" stroke="#18181B" strokeWidth="2.5" strokeLinejoin="round" />
            <text x="15" y="21" textAnchor="middle" fill="#18181B" fontSize="14" fontWeight="900">
              !
            </text>
          </g>
        </g>
      );

    case 'revision_tabs':
      return (
        <g>
          {/* 3 Messy Stacked Revision File Tabs poking out top */}
          <rect x="10" y="-16" width="24" height="12" rx="4" fill="#FFC93C" stroke="#18181B" strokeWidth="2" />
          <rect x="38" y="-19" width="26" height="15" rx="4" fill="#FB7185" stroke="#18181B" strokeWidth="2" />
          <rect x="68" y="-15" width="24" height="11" rx="4" fill="#2EC4B6" stroke="#18181B" strokeWidth="2" />
          {!compact && (
            <text x="51" y="-9" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="900" fontFamily="JetBrains Mono, monospace">
              v99
            </text>
          )}
        </g>
      );

    case 'zoom_200':
      return (
        <g>
          {/* Magnifying Glass with 200% pop top-right */}
          <g transform="translate(76, -18)">
            <circle cx="14" cy="14" r="13" fill="#FFC93C" stroke="#18181B" strokeWidth="2.6" />
            <line x1="23" y1="23" x2="32" y2="32" stroke="#18181B" strokeWidth="4.5" strokeLinecap="round" />
            <text x="14" y="17.5" textAnchor="middle" fill="#18181B" fontSize="8.5" fontWeight="900" fontFamily="JetBrains Mono, monospace">
              2X
            </text>
          </g>
        </g>
      );

    case 'clock_515':
      return (
        <g>
          {/* Ringing 5:15 Office Exit Alarm Clock top-left & Siren top-right */}
          <g transform="translate(-10, -16)">
            <circle cx="14" cy="14" r="13" fill="#FFFBF2" stroke="#18181B" strokeWidth="2.5" />
            <path d="M5 3 L1 0 M23 3 L27 0" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" />
            <path d="M14 14 V8 M14 14 L20 16" stroke="#18181B" strokeWidth="2.3" strokeLinecap="round" />
          </g>
          <path d="M88 -5 L92 -17 L104 -17 L108 -5 Z" fill="#EF4444" stroke="#18181B" strokeWidth="2.2" />
        </g>
      );

    case 'pen_bezier':
      return (
        <g>
          {/* Illustrator Pen Tool Nib top-right + Crown top-left */}
          <g transform="translate(80, -18) rotate(22)">
            <polygon points="14,0 24,18 14,26 4,18" fill={a} stroke="#18181B" strokeWidth="2.3" strokeLinejoin="round" />
            <circle cx="14" cy="14" r="2.5" fill="#18181B" />
            <line x1="14" y1="0" x2="14" y2="11" stroke="#18181B" strokeWidth="2" />
          </g>
          <path d="M2 -6 L0 -17 L8 -12 L14 -19 L20 -12 L28 -17 L26 -6 Z" fill="#FFC93C" stroke="#18181B" strokeWidth="2" strokeLinejoin="round" />
        </g>
      );

    case 'singara_cha':
      return (
        <g>
          {/* Crispy Golden Triangular Singara top-left */}
          <g transform="translate(-10, -15) rotate(-10)">
            <polygon points="14,0 28,22 0,22" fill="#F59E0B" stroke="#18181B" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="12" cy="14" r="1.5" fill="#78350F" />
            <circle cx="18" cy="16" r="1.5" fill="#78350F" />
          </g>
          {/* Steaming Milk-Cha Cup top-right */}
          <g transform="translate(80, -16)">
            <rect x="3" y="8" width="19" height="16" rx="4" fill="#FFFBF2" stroke="#18181B" strokeWidth="2.3" />
            <path d="M22 11 H26 A3 3 0 0 1 26 19 H22" fill="none" stroke="#18181B" strokeWidth="2.2" />
            <rect x="6" y="10" width="13" height="4" rx="1" fill="#B45309" />
            <path d="M9 5 Q8 2 10 0 M16 5 Q15 2 17 0" fill="none" stroke="#EA580C" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </g>
      );

    case 'seen_airplane':
      return (
        <g>
          {/* Blue Double-Ticks (Seen!) top-left + Airplane Mode Jet top-right */}
          <g transform="translate(-8, -14)">
            <rect x="0" y="0" width="32" height="18" rx="9" fill="#0F172A" stroke="#18181B" strokeWidth="2" />
            <path d="M7 9 L11 13 L18 5 M13 9 L17 13 L24 5" fill="none" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <g transform="translate(80, -16)">
            <circle cx="13" cy="13" r="12" fill="#FFC93C" stroke="#18181B" strokeWidth="2.2" />
            <path d="M6 14 L20 7 L15 20 L13 15 Z" fill="#18181B" />
          </g>
        </g>
      );

    case 'shohid_halo':
      return (
        <g>
          {/* Glowing Golden Angel Halo hovering over portrait */}
          <ellipse cx="50" cy="-12" rx="28" ry="7" fill="none" stroke="#18181B" strokeWidth="6.5" />
          <ellipse cx="50" cy="-12" rx="28" ry="7" fill="none" stroke="#FDE047" strokeWidth="3.8" />
        </g>
      );

    case 'layer_stack':
      return (
        <g>
          {/* Stacked Isometric Layers Badge top-right */}
          <g transform="translate(78, -17)">
            <polygon points="15,0 30,8 15,16 0,8" fill={p} stroke="#18181B" strokeWidth="2" />
            <polyline points="2,14 15,21 28,14" fill="none" stroke="#18181B" strokeWidth="2.4" />
            <polyline points="2,20 15,27 28,20" fill="none" stroke={a} strokeWidth="2.4" />
          </g>
        </g>
      );

    case 'sparkle_pop':
      return (
        <g>
          {/* Giant "Make It Pop" Four-Point Comic Stars */}
          <path d="M10 -18 L13 -8 L23 -5 L13 -2 L10 8 L7 -2 L-3 -5 L7 -8 Z" fill="#FFC93C" stroke="#18181B" strokeWidth="2" />
          <path d="M94 -16 L96 -9 L103 -7 L96 -5 L94 2 L92 -5 L85 -7 L92 -9 Z" fill={a} stroke="#18181B" strokeWidth="1.8" />
        </g>
      );

    case 'voice_wave':
      return (
        <g>
          {/* 7-Minute Voice Note Audio Pill floating at top */}
          <rect x="20" y="-17" width="60" height="17" rx="8.5" fill="#10B981" stroke="#18181B" strokeWidth="2.2" />
          <polygon points="28,-12 35,-8.5 28,-5" fill="#18181B" />
          <line x1="41" y1="-12" x2="41" y2="-5" stroke="#18181B" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="47" y1="-14" x2="47" y2="-3" stroke="#18181B" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="53" y1="-11" x2="53" y2="-6" stroke="#18181B" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="59" y1="-13" x2="59" y2="-4" stroke="#18181B" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="65" y1="-10" x2="65" y2="-7" stroke="#18181B" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case 'friday_phone':
      return (
        <g>
          {/* Ringing Red Phone Icon top-right */}
          <g transform="translate(80, -17)">
            <circle cx="13" cy="13" r="12.5" fill="#EF4444" stroke="#18181B" strokeWidth="2.3" />
            <path
              d="M8 9 C8 7 11 7 11 9 L12 11 C11 12 10 12 12 14 C14 16 14 15 15 14 L17 15 C19 15 19 18 17 18 C12 18 8 14 8 9 Z"
              fill="#FFFFFF"
            />
          </g>
        </g>
      );

    case 'mythic_crown':
    default:
      return (
        <g>
          {/* Supreme Boro Saheb Royal Jeweled Crown + Stars */}
          <path
            d="M20 -4 L14 -21 L34 -11 L50 -24 L66 -11 L86 -21 L80 -4 Z"
            fill="#FFD700"
            stroke="#18181B"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <circle cx="50" cy="-12" r="3.4" fill="#FF2E7E" stroke="#18181B" strokeWidth="1.4" />
          <circle cx="32" cy="-8" r="2.5" fill="#2EC4B6" stroke="#18181B" strokeWidth="1.2" />
          <circle cx="68" cy="-8" r="2.5" fill="#2EC4B6" stroke="#18181B" strokeWidth="1.2" />
        </g>
      );
  }
}

/**
 * Wraps any square/rounded ProfileAvatar in the unique funny SVG frame unlocked by a milestone level.
 */
export function MilestoneAvatarFrame({
  level,
  size = 'md',
  locked = false,
  children,
}: MilestoneAvatarFrameProps) {
  const spec = getMilestoneFrameSpec(level);
  const compact = size === 'xs' || size === 'sm';

  // Outer margin/padding reserves room so crowns, props & bottom ribbons never clip parent layouts
  const padClass =
    size === 'xs'
      ? 'p-[3px]'
      : size === 'sm'
        ? 'p-[5px]'
        : size === 'lg'
          ? 'px-[12px] pt-[18px] pb-[14px]'
          : 'px-[8px] pt-[12px] pb-[10px]';

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${padClass} ${
        locked ? 'opacity-80 saturate-50' : ''
      }`}
      title={`${spec.frameName} (Lv. ${spec.level})`}
    >
      {/* Portrait box + exact 1:1 coordinate SVG overlay (0..100 maps pixel-exact to portrait!) */}
      <span className="relative inline-flex items-center justify-center">
        {/* Optional ambient aura glow for high-tier & mythic frames */}
        {!locked && spec.animatedGlow && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1.5 rounded-2xl opacity-50 blur-[6px] animate-pulse"
            style={{
              background: `linear-gradient(135deg, ${spec.primaryColor}, ${spec.accentColor})`,
            }}
          />
        )}

        <span className="relative z-10 inline-flex">{children}</span>

        <svg
          viewBox="0 0 100 100"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full z-20 overflow-visible"
        >
          <FrameBorderSvg spec={spec} compact={compact} />
          <FunnyTopperProp spec={spec} compact={compact} />

          {/* Punchy Funny Bottom Ribbon Plaque (hidden at tiny xs/sm so TopBar stays ultra-crisp) */}
          {!compact && (
            <g>
              <rect
                x="6"
                y="93"
                width="88"
                height="19"
                rx="6"
                fill={spec.ribbonBg}
                stroke="#18181B"
                strokeWidth="2.4"
              />
              <text
                x="50"
                y="106"
                textAnchor="middle"
                fill={spec.ribbonTextColor}
                fontFamily="JetBrains Mono, monospace"
                fontWeight="900"
                fontSize={spec.ribbonText.length > 10 ? '8' : '9.4'}
              >
                {spec.ribbonText}
              </text>
            </g>
          )}
        </svg>
      </span>
    </span>
  );
}
