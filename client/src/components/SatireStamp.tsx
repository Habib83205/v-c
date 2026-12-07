import { motion } from 'framer-motion';

interface SatireStampProps {
  isMiracleRight: boolean;
  questionIndex: number;
}

interface StampVariant {
  headline: string;
  subline: string;
  code: string;
  inkColor: string;
  paperBg: string;
  tilt: number;
}

const MIRACLE_STAMP: StampVariant = {
  headline: 'AGENCY APPROVED!!',
  subline: 'UNBELIEVABLE · PROMOTION PENDING',
  code: 'VIP-01',
  inkColor: '#065F46',
  paperBg: '#A7F3D0',
  tilt: -2.2,
};

const AGENCY_ROAST_STAMPS: StampVariant[] = [
  {
    headline: 'REJECTED · SENT TO REVISION #14',
    subline: 'CLIENT SAYS: MAKE IT POP MORE',
    code: 'REV-14',
    inkColor: '#B91C1C',
    paperBg: '#FEE2E2',
    tilt: -3.2,
  },
  {
    headline: 'TOO LOGICAL FOR THIS AGENCY',
    subline: 'TRY LESS COMMON SENSE, BHAI',
    code: 'ERR-404',
    inkColor: '#9A3412',
    paperBg: '#FFEDD5',
    tilt: 2.9,
  },
  {
    headline: 'RESIZE KORTE BOSH BHAI',
    subline: '32 SOCIAL SIZES NEEDED BY 7 PM',
    code: 'RSZ-32',
    inkColor: '#854D0E',
    paperBg: '#FEF08A',
    tilt: -2.5,
  },
  {
    headline: 'PORTFOLIO IGNORED · ROASTED',
    subline: 'PROJECT ALREADY ASSIGNED',
    code: 'SKIP-01',
    inkColor: '#5B21B6',
    paperBg: '#EDE9FE',
    tilt: 2.6,
  },
  {
    headline: 'AGENCY VIBE CHECK FAILED',
    subline: 'NEXT PROJECT-E DEKBO (MAYBE 2029)',
    code: 'PND-99',
    inkColor: '#BE123C',
    paperBg: '#FFE4E6',
    tilt: -3.1,
  },
  {
    headline: 'LOGO 200% BORO KOR',
    subline: 'WHITE SPACE = WASTED SPACE',
    code: 'POP-2X',
    inkColor: '#1E3A8A',
    paperBg: '#DBEAFE',
    tilt: 2.4,
  },
  {
    headline: 'PROMOTED TO STANDBY',
    subline: 'FREE SINGARA · ZERO INCREMENT',
    code: 'CHA-00',
    inkColor: '#0F766E',
    paperBg: '#D6F7F3',
    tilt: -2.8,
  },
];

/**
 * Unique tactile double-bordered Agency ink rubber stamp seal
 * with energetic stamp-slam entrance animation.
 */
export function SatireStamp({ isMiracleRight, questionIndex }: SatireStampProps) {
  const stamp = isMiracleRight
    ? MIRACLE_STAMP
    : AGENCY_ROAST_STAMPS[questionIndex % AGENCY_ROAST_STAMPS.length];

  return (
    <motion.div
      key={`${isMiracleRight}-${questionIndex}`}
      initial={{ scale: 2.25, opacity: 0, rotate: stamp.tilt - 14, y: -26 }}
      animate={{ scale: [2.25, 0.9, 1.04, 1], opacity: 1, rotate: stamp.tilt, y: 0 }}
      transition={{ duration: 0.36, times: [0, 0.52, 0.78, 1], ease: 'easeOut' }}
      className="relative inline-flex select-none"
    >
      <div
        className="relative rounded-xl border-[3px] px-4 py-2 shadow-[4px_4px_0px_#18181B]"
        style={{
          borderColor: stamp.inkColor,
          backgroundColor: stamp.paperBg,
          color: stamp.inkColor,
        }}
      >
        <div
          className="border-[1.5px] border-dashed rounded-lg px-3.5 py-1.5 flex items-center gap-3"
          style={{ borderColor: stamp.inkColor }}
        >
          <div
            className="hidden sm:flex flex-col items-center justify-center pr-2.5 border-r-[1.5px] border-dashed"
            style={{ borderColor: stamp.inkColor }}
          >
            <span className="font-mono text-[9px] font-extrabold tracking-widest opacity-80">
              V&amp;C
            </span>
            <span className="font-mono text-[10px] font-black leading-none mt-0.5">
              {stamp.code}
            </span>
          </div>

          <div className="flex flex-col items-center sm:items-start leading-tight">
            <span className="font-display font-black text-sm sm:text-base tracking-wider uppercase">
              {stamp.headline}
            </span>
            <span className="font-mono text-[10px] font-bold tracking-widest uppercase opacity-85 mt-0.5">
              ★ {stamp.subline} ★
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
