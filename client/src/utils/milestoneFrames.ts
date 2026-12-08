import { getMilestoneBadge, MAX_LEVEL } from './progression';

export type FrameBorderStyle =
  | 'caution_tape'
  | 'ps_transform'
  | 'retro_window'
  | 'revision_stack'
  | 'comic_burst'
  | 'alarm_siren'
  | 'cha_scallop'
  | 'stamp_perforated'
  | 'glitch_rgb'
  | 'mythic_royal';

export type FrameFunnyProp =
  | 'free_ot_tag'
  | 'crop_handles'
  | 'error_404'
  | 'revision_tabs'
  | 'zoom_200'
  | 'clock_515'
  | 'pen_bezier'
  | 'singara_cha'
  | 'seen_airplane'
  | 'shohid_halo'
  | 'layer_stack'
  | 'sparkle_pop'
  | 'voice_wave'
  | 'friday_phone'
  | 'mythic_crown';

export interface MilestoneFrameSpec {
  level: number;
  serial: string;
  frameName: string;
  ribbonText: string;
  borderStyle: FrameBorderStyle;
  propType: FrameFunnyProp;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  ribbonBg: string;
  ribbonTextColor: string;
  animatedGlow: boolean;
}

const TIER_BORDER_STYLES: FrameBorderStyle[] = [
  'caution_tape',
  'ps_transform',
  'retro_window',
  'revision_stack',
  'cha_scallop',
  'comic_burst',
  'stamp_perforated',
  'alarm_siren',
  'glitch_rgb',
  'mythic_royal',
];

const TIER_ACCENTS: Array<{ accent: string; ribbonBg: string; ribbonText: string }> = [
  { accent: '#FFC93C', ribbonBg: '#18181B', ribbonText: '#FFC93C' },
  { accent: '#38BDF8', ribbonBg: '#0F172A', ribbonText: '#38BDF8' },
  { accent: '#FF5A36', ribbonBg: '#18181B', ribbonText: '#FFFBF2' },
  { accent: '#A855F7', ribbonBg: '#1E1B4B', ribbonText: '#FDE047' },
  { accent: '#F472B6', ribbonBg: '#2E1065', ribbonText: '#FDE68A' },
  { accent: '#B8EA14', ribbonBg: '#18181B', ribbonText: '#B8EA14' },
  { accent: '#F97316', ribbonBg: '#431407', ribbonText: '#FEF08A' },
  { accent: '#2DD4BF', ribbonBg: '#064E3B', ribbonText: '#FEF9C3' },
  { accent: '#FB7185', ribbonBg: '#4C0519', ribbonText: '#FFF1F2' },
  { accent: '#FFD700', ribbonBg: '#18181B', ribbonText: '#FFD700' },
];

// First 10 iconic hand-crafted funny frames (Lv. 10 .. Lv. 100)
const FIRST_TEN_FRAMES: Record<
  number,
  {
    frameName: string;
    ribbonText: string;
    borderStyle: FrameBorderStyle;
    propType: FrameFunnyProp;
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    ribbonBg: string;
    ribbonTextColor: string;
  }
> = {
  10: {
    frameName: 'Free Overtime Tape Frame',
    ribbonText: 'FREE OT',
    borderStyle: 'caution_tape',
    propType: 'free_ot_tag',
    primaryColor: '#FFC93C',
    secondaryColor: '#18181B',
    accentColor: '#FF5A36',
    ribbonBg: '#18181B',
    ribbonTextColor: '#FFC93C',
  },
  20: {
    frameName: 'Photoshop Transform Box',
    ribbonText: '32x RESIZE',
    borderStyle: 'ps_transform',
    propType: 'crop_handles',
    primaryColor: '#0EA5E9',
    secondaryColor: '#E0F2FE',
    accentColor: '#38BDF8',
    ribbonBg: '#0369A1',
    ribbonTextColor: '#FFFFFF',
  },
  30: {
    frameName: 'Portfolio.exe 404 Window',
    ribbonText: '404 JOB',
    borderStyle: 'retro_window',
    propType: 'error_404',
    primaryColor: '#6366F1',
    secondaryColor: '#EEF2FF',
    accentColor: '#EF4444',
    ribbonBg: '#DC2626',
    ribbonTextColor: '#FFFFFF',
  },
  40: {
    frameName: 'Final_v99 Revision Tabs',
    ribbonText: 'FINAL v99',
    borderStyle: 'revision_stack',
    propType: 'revision_tabs',
    primaryColor: '#F59E0B',
    secondaryColor: '#FEF3C7',
    accentColor: '#E11D48',
    ribbonBg: '#E11D48',
    ribbonTextColor: '#FFFFFF',
  },
  50: {
    frameName: 'Logo 200% Zoom Burst',
    ribbonText: 'LOGO 200%',
    borderStyle: 'comic_burst',
    propType: 'zoom_200',
    primaryColor: '#FF5A36',
    secondaryColor: '#FFE4DC',
    accentColor: '#FFC93C',
    ribbonBg: '#18181B',
    ribbonTextColor: '#FFC93C',
  },
  60: {
    frameName: '5:14 PM Emergency Siren',
    ribbonText: '5:14 PM!',
    borderStyle: 'alarm_siren',
    propType: 'clock_515',
    primaryColor: '#EF4444',
    secondaryColor: '#FEE2E2',
    accentColor: '#3B82F6',
    ribbonBg: '#B91C1C',
    ribbonTextColor: '#FEF08A',
  },
  70: {
    frameName: 'Vector Pen & Freepik Crown',
    ribbonText: 'NO CANVA',
    borderStyle: 'stamp_perforated',
    propType: 'pen_bezier',
    primaryColor: '#10B981',
    secondaryColor: '#D1FAE5',
    accentColor: '#F59E0B',
    ribbonBg: '#065F46',
    ribbonTextColor: '#FEF08A',
  },
  80: {
    frameName: 'Singara & Cha Increment Frame',
    ribbonText: 'FREE CHA',
    borderStyle: 'cha_scallop',
    propType: 'singara_cha',
    primaryColor: '#EA580C',
    secondaryColor: '#FFEDD5',
    accentColor: '#FACC15',
    ribbonBg: '#7C2D12',
    ribbonTextColor: '#FEF08A',
  },
  90: {
    frameName: 'Seen Double-Tick Ninja Frame',
    ribbonText: 'SEEN ✓✓',
    borderStyle: 'glitch_rgb',
    propType: 'seen_airplane',
    primaryColor: '#2563EB',
    secondaryColor: '#DBEAFE',
    accentColor: '#06B6D4',
    ribbonBg: '#0F172A',
    ribbonTextColor: '#38BDF8',
  },
  100: {
    frameName: '100-Level Agency Shohid Halo',
    ribbonText: '100 SHOHID',
    borderStyle: 'mythic_royal',
    propType: 'shohid_halo',
    primaryColor: '#EAB308',
    secondaryColor: '#FEF9C3',
    accentColor: '#E11D48',
    ribbonBg: '#18181B',
    ribbonTextColor: '#FDE047',
  },
};

// 10 distinct funny sub-role props & tags for Levels 110 .. 990 (combined with 10 tier borders & palettes = 100 unique frames!)
const SUBROLE_PROPS: Array<{ prop: FrameFunnyProp; tag: string; label: string }> = [
  { prop: 'layer_stack', tag: 'LAYER 999', label: 'Unnamed Layer Chaos' },
  { prop: 'pen_bezier', tag: 'PEN DASI', label: 'Bezier Trauma Frame' },
  { prop: 'sparkle_pop', tag: 'POP BABA', label: 'Make-It-Pop Glow' },
  { prop: 'clock_515', tag: 'Q4 WAIT', label: 'Next-Quarter Pending' },
  { prop: 'crop_handles', tag: 'FONT CHOR', label: 'Cracked Font Frame' },
  { prop: 'voice_wave', tag: '7M VOICE', label: '7-Min Audio Note' },
  { prop: 'revision_tabs', tag: 'V1 LIVE', label: 'Behance vs Reality' },
  { prop: 'friday_phone', tag: 'FRI CALL', label: 'Friday Open-File Alert' },
  { prop: 'error_404', tag: 'APPROVAL?', label: 'Approval Pending' },
  { prop: 'singara_cha', tag: 'ROAST TANK', label: '4-Saheb Survivor' },
];

/**
 * Returns a 100% unique, funny satirical profile picture frame specification
 * for every single milestone badge (Lv. 10, 20, ..., 990, 999).
 */
export function getMilestoneFrameSpec(level: number): MilestoneFrameSpec {
  const badge = getMilestoneBadge(level);

  if (level === MAX_LEVEL) {
    return {
      level: 999,
      serial: '#100',
      frameName: 'Supreme Boro Saheb Mythic Crown',
      ribbonText: 'LV.999 KING',
      borderStyle: 'mythic_royal',
      propType: 'mythic_crown',
      primaryColor: '#FFD700',
      secondaryColor: '#18181B',
      accentColor: '#FF2E7E',
      ribbonBg: '#18181B',
      ribbonTextColor: '#FFD700',
      animatedGlow: true,
    };
  }

  const special = FIRST_TEN_FRAMES[level];
  if (special) {
    return {
      level,
      serial: badge.serial,
      ...special,
      animatedGlow: level >= 80,
    };
  }

  const tierIndex = badge.tierIndex; // 1..9
  const subIndex = Math.floor(((level - 10) % 100) / 10); // 0..9
  const roleInfo = SUBROLE_PROPS[subIndex % SUBROLE_PROPS.length];
  // Rotate border style per tier+subIndex so every milestone in a tier ALSO varies visually
  const borderStyle = TIER_BORDER_STYLES[(tierIndex * 3 + subIndex) % TIER_BORDER_STYLES.length];
  const tierAccent = TIER_ACCENTS[tierIndex % TIER_ACCENTS.length];

  return {
    level,
    serial: badge.serial,
    frameName: `${badge.tierName} · ${roleInfo.label}`,
    ribbonText: `${roleInfo.tag} · ${level}`,
    borderStyle,
    propType: roleInfo.prop,
    primaryColor: badge.primaryColor,
    secondaryColor: badge.secondaryColor,
    accentColor: tierAccent.accent,
    ribbonBg: tierAccent.ribbonBg,
    ribbonTextColor: tierAccent.ribbonText,
    animatedGlow: tierIndex >= 4,
  };
}
