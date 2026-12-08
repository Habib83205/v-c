import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Eye, Heart, Timer } from 'lucide-react';
import { CHARACTERS } from '../../data/characters';
import { MiniGameResultCard } from '../../components/MiniGameResultCard';
import type { XpAwardSummary } from '../../utils/progression';
import { soundEngine } from '../../utils/sound';
import type { MiniGameProps } from './types';

const W = 740;
const H = 430;
const TOTAL_FLOORS = 3;
const TIME_LIMIT = 55;

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

interface Loot {
  x: number;
  y: number;
  emoji: string;
  collected: boolean;
}

interface Guard {
  x: number;
  y: number;
  waypoints: { x: number; y: number }[];
  wpIdx: number;
  angle: number;
  speed: number;
  coneLen: number;
  coneHalfAngle: number;
  name: string;
}

interface FloorSpec {
  desks: Rect[];
  loot: Loot[];
  guards: Guard[];
  exit: { x: number; y: number; r: number };
}

function makeFloor(idx: number): FloorSpec {
  if (idx === 0) {
    return {
      desks: [
        { x: 180, y: 110, w: 120, h: 68, label: 'DESIGN DESK' },
        { x: 430, y: 110, w: 120, h: 68, label: 'MEETING' },
        { x: 200, y: 265, w: 135, h: 68, label: 'PRINT ZONE' },
        { x: 460, y: 265, w: 115, h: 68, label: 'CHA TABLE' },
      ],
      loot: [
        { x: 245, y: 55, emoji: '🥟', collected: false },
        { x: 375, y: 215, emoji: '🔑', collected: false },
        { x: 525, y: 380, emoji: '🪪', collected: false },
      ],
      guards: [
        {
          x: 370,
          y: 95,
          waypoints: [
            { x: 370, y: 90 },
            { x: 370, y: 345 },
          ],
          wpIdx: 1,
          angle: Math.PI / 2,
          speed: 86,
          coneLen: 145,
          coneHalfAngle: 0.48,
          name: 'বড় সাহেব',
        },
      ],
      exit: { x: 685, y: 215, r: 28 },
    };
  }
  if (idx === 1) {
    return {
      desks: [
        { x: 165, y: 85, w: 115, h: 62, label: 'STUDIO A' },
        { x: 410, y: 95, w: 130, h: 62, label: 'CLIENT POD' },
        { x: 175, y: 270, w: 120, h: 66, label: 'STUDIO B' },
        { x: 425, y: 275, w: 125, h: 64, label: 'SERVER' },
      ],
      loot: [
        { x: 225, y: 382, emoji: '🥟', collected: false },
        { x: 475, y: 48, emoji: '🔑', collected: false },
        { x: 590, y: 215, emoji: '🪪', collected: false },
      ],
      guards: [
        {
          x: 345,
          y: 75,
          waypoints: [
            { x: 345, y: 75 },
            { x: 345, y: 355 },
          ],
          wpIdx: 1,
          angle: Math.PI / 2,
          speed: 98,
          coneLen: 150,
          coneHalfAngle: 0.48,
          name: 'বড় সাহেব',
        },
        {
          x: 600,
          y: 340,
          waypoints: [
            { x: 600, y: 355 },
            { x: 600, y: 85 },
          ],
          wpIdx: 1,
          angle: -Math.PI / 2,
          speed: 92,
          coneLen: 145,
          coneHalfAngle: 0.46,
          name: 'ছোট সাহেব',
        },
      ],
      exit: { x: 688, y: 72, r: 28 },
    };
  }
  return {
    desks: [
      { x: 160, y: 90, w: 110, h: 62, label: 'DESK 1' },
      { x: 345, y: 180, w: 115, h: 68, label: 'CENTER HUB' },
      { x: 175, y: 285, w: 110, h: 62, label: 'DESK 2' },
      { x: 515, y: 105, w: 105, h: 62, label: 'BOSS ROOM' },
      { x: 515, y: 280, w: 105, h: 62, label: 'PANTRY' },
    ],
    loot: [
      { x: 215, y: 45, emoji: '🥟', collected: false },
      { x: 402, y: 380, emoji: '🔑', collected: false },
      { x: 565, y: 215, emoji: '🪪', collected: false },
    ],
    guards: [
      {
        x: 310,
        y: 85,
        waypoints: [
          { x: 310, y: 85 },
          { x: 485, y: 85 },
          { x: 485, y: 355 },
          { x: 310, y: 355 },
        ],
        wpIdx: 1,
        angle: 0,
        speed: 106,
        coneLen: 155,
        coneHalfAngle: 0.48,
        name: 'বড় সাহেব',
      },
      {
        x: 650,
        y: 355,
        waypoints: [
          { x: 650, y: 355 },
          { x: 650, y: 95 },
        ],
        wpIdx: 1,
        angle: -Math.PI / 2,
        speed: 102,
        coneLen: 145,
        coneHalfAngle: 0.46,
        name: 'ছোট সাহেব',
      },
    ],
    exit: { x: 690, y: 375, r: 28 },
  };
}

function segIntersectsRect(x1: number, y1: number, x2: number, y2: number, r: Rect): boolean {
  const steps = 12;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return true;
  }
  return false;
}

export function BossRadarGame({
  bestScore,
  onComplete,
  onBackToHub,
  onOpenProfile,
}: MiniGameProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [floorIdx, setFloorIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT);
  const [lootCount, setLootCount] = useState(0);
  const [statusMsg, setStatusMsg] = useState('৩টা আইটেম কুড়িয়ে লিফট গেটে পালাও—চশমার আলো থেকে লুকাও!');
  const [reward, setReward] = useState<XpAwardSummary | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef({ up: false, down: false, left: false, right: false });
  const targetPtrRef = useRef<{ x: number; y: number } | null>(null);
  const stRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'ended',
    floorIdx: 0,
    floor: makeFloor(0),
    px: 58,
    py: H / 2,
    score: 0,
    lives: 3,
    timeLeft: TIME_LIMIT,
    alertFlash: 0,
    wonAll: false,
  });

  const host = CHARACTERS[0];

  const finishGame = useCallback(
    (wonAll: boolean) => {
      const st = stRef.current;
      if (st.phase === 'ended') return;
      st.phase = 'ended';
      st.wonAll = wonAll;
      soundEngine.stopAllSfx();
      const timeBonus = wonAll ? Math.round(st.timeLeft * 10) : 0;
      const total = Math.round(st.score + timeBonus);
      setScore(total);
      setIsNewBest(total > bestScore);
      const xp = Math.max(45, Math.round(total * 0.36));
      const pts = Math.max(15, Math.round(total / 5));
      const summary = onComplete(total, xp, pts);
      setReward(summary);
      setPhase('ended');
      soundEngine.playClip(wonAll ? 'yay_cheer' : 'sad_fail', 0.9, 0);
    },
    [bestScore, onComplete]
  );

  useEffect(() => {
    return () => soundEngine.stopAllSfx();
  }, []);

  useEffect(() => {
    const setKey = (k: string, val: boolean) => {
      if (k === 'ArrowUp' || k === 'w' || k === 'W') keysRef.current.up = val;
      if (k === 'ArrowDown' || k === 's' || k === 'S') keysRef.current.down = val;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') keysRef.current.left = val;
      if (k === 'ArrowRight' || k === 'd' || k === 'D') keysRef.current.right = val;
    };
    const dn = (e: KeyboardEvent) => setKey(e.key, true);
    const up = (e: KeyboardEvent) => setKey(e.key, false);
    window.addEventListener('keydown', dn);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', dn);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const startGame = useCallback(() => {
    soundEngine.stopAllSfx();
    soundEngine.playClick();
    targetPtrRef.current = null;
    stRef.current = {
      phase: 'playing',
      floorIdx: 0,
      floor: makeFloor(0),
      px: 58,
      py: H / 2,
      score: 0,
      lives: 3,
      timeLeft: TIME_LIMIT,
      alertFlash: 0,
      wonAll: false,
    };
    setFloorIdx(0);
    setScore(0);
    setLives(3);
    setTimeLeft(TIME_LIMIT);
    setLootCount(0);
    setStatusMsg('ডেস্কের আড়ালে লুকিয়ে ৩টা আইটেম (🥟🔑🪪) নিয়ে সবুজ LIFT-এ ঢোকো!');
    setReward(null);
    setIsNewBest(false);
    setPhase('playing');
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;
    let raf = 0;
    let last = performance.now();
    let uiTick = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const st = stRef.current;
      if (st.phase !== 'playing') return;

      st.timeLeft = Math.max(0, st.timeLeft - dt);
      if (st.timeLeft <= 0) {
        finishGame(false);
        return;
      }
      if (st.alertFlash > 0) st.alertFlash = Math.max(0, st.alertFlash - dt);

      // Player movement
      let dx = 0;
      let dy = 0;
      if (keysRef.current.left) dx -= 1;
      if (keysRef.current.right) dx += 1;
      if (keysRef.current.up) dy -= 1;
      if (keysRef.current.down) dy += 1;

      if (dx === 0 && dy === 0 && targetPtrRef.current) {
        const pdx = targetPtrRef.current.x - st.px;
        const pdy = targetPtrRef.current.y - st.py;
        const pdist = Math.hypot(pdx, pdy);
        if (pdist > 8) {
          dx = pdx / pdist;
          dy = pdy / pdist;
        }
      } else if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        dx /= len;
        dy /= len;
      }

      const speed = 185;
      const tryX = Math.max(22, Math.min(W - 22, st.px + dx * speed * dt));
      const tryY = Math.max(22, Math.min(H - 22, st.py + dy * speed * dt));
      const pr = 15;

      const hitsDesk = (cx: number, cy: number) =>
        st.floor.desks.some(
          (d) => cx + pr > d.x && cx - pr < d.x + d.w && cy + pr > d.y && cy - pr < d.y + d.h
        );

      if (!hitsDesk(tryX, st.py)) st.px = tryX;
      if (!hitsDesk(st.px, tryY)) st.py = tryY;

      // Collect loot
      let collectedNow = 0;
      for (const l of st.floor.loot) {
        if (!l.collected && Math.hypot(st.px - l.x, st.py - l.y) < 28) {
          l.collected = true;
          st.score += 75;
          setScore(st.score);
          soundEngine.playClip('ding', 0.85, 0);
        }
        if (l.collected) collectedNow++;
      }
      setLootCount(collectedNow);

      // Check exit door when all 3 items collected
      const allLoot = collectedNow === st.floor.loot.length;
      if (allLoot && Math.hypot(st.px - st.floor.exit.x, st.py - st.floor.exit.y) < st.floor.exit.r + 12) {
        st.score += 150;
        setScore(st.score);
        if (st.floorIdx + 1 >= TOTAL_FLOORS) {
          finishGame(true);
          return;
        }
        st.floorIdx += 1;
        st.floor = makeFloor(st.floorIdx);
        st.px = 58;
        st.py = H / 2;
        targetPtrRef.current = null;
        setFloorIdx(st.floorIdx);
        setLootCount(0);
        setStatusMsg(`🎉 ফ্লোর ${st.floorIdx + 1}/${TOTAL_FLOORS}! এবার আরও কড়া পাহারা—লুকিয়ে পালাও!`);
        soundEngine.playClip('yay_cheer', 0.8, 0);
      }

      // Guard patrol + vision cone detection (occluded by desks!)
      for (const g of st.floor.guards) {
        const wp = g.waypoints[g.wpIdx];
        const gdx = wp.x - g.x;
        const gdy = wp.y - g.y;
        const gdist = Math.hypot(gdx, gdy);
        if (gdist < 6) {
          g.wpIdx = (g.wpIdx + 1) % g.waypoints.length;
        } else {
          g.x += (gdx / gdist) * g.speed * dt;
          g.y += (gdy / gdist) * g.speed * dt;
          const desiredAngle = Math.atan2(gdy, gdx);
          let diff = desiredAngle - g.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          g.angle += diff * Math.min(1, dt * 6);
        }

        // Check if player inside cone and unblocked by desks
        if (st.alertFlash <= 0) {
          const toPx = st.px - g.x;
          const toPy = st.py - g.y;
          const dToP = Math.hypot(toPx, toPy);
          if (dToP < g.coneLen) {
            const angToP = Math.atan2(toPy, toPx);
            let aDiff = angToP - g.angle;
            while (aDiff > Math.PI) aDiff -= Math.PI * 2;
            while (aDiff < -Math.PI) aDiff += Math.PI * 2;
            if (Math.abs(aDiff) < g.coneHalfAngle) {
              const blocked = st.floor.desks.some((desk) =>
                segIntersectsRect(g.x, g.y, st.px, st.py, desk)
              );
              if (!blocked) {
                st.lives -= 1;
                st.alertFlash = 1.25;
                st.px = 58;
                st.py = H / 2;
                targetPtrRef.current = null;
                setLives(st.lives);
                setStatusMsg(`🚨 ${g.name} ধরে ফেলেছে! “কই যাস?! ৫ মিনিটের আর্জেন্ট চেঞ্জ আছে!”`);
                soundEngine.playClip('oh_no_sting', 0.85, 0);
                if (st.lives <= 0) {
                  finishGame(false);
                  return;
                }
              }
            }
          }
        }
      }

      uiTick += dt;
      if (uiTick >= 0.15) {
        uiTick = 0;
        setTimeLeft(Math.ceil(st.timeLeft));
      }

      // Render floorplan
      const cvs = canvasRef.current;
      const ctx = cvs?.getContext('2d');
      if (cvs && ctx) {
        ctx.fillStyle = st.alertFlash > 0.7 ? '#FEE2E2' : '#1E1B4B';
        ctx.fillRect(0, 0, W, H);

        // Subtle studio floor grid
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx < W; gx += 36) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, H);
          ctx.stroke();
        }
        for (let gy = 0; gy < H; gy += 36) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(W, gy);
          ctx.stroke();
        }

        // Guard Vision Cones (drawn under desks)
        for (const g of st.floor.guards) {
          ctx.save();
          ctx.fillStyle = 'rgba(255, 201, 60, 0.28)';
          ctx.strokeStyle = 'rgba(255, 201, 60, 0.85)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(g.x, g.y);
          ctx.arc(g.x, g.y, g.coneLen, g.angle - g.coneHalfAngle, g.angle + g.coneHalfAngle);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Cubicle Desks (solid hiding cover)
        for (const d of st.floor.desks) {
          ctx.fillStyle = '#FFFBF2';
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(d.x, d.y, d.w, d.h, 10);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#52525B';
          ctx.font = 'bold 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(d.label, d.x + d.w / 2, d.y + d.h / 2);
        }

        // Lift Exit Door
        ctx.fillStyle = allLoot ? '#B8EA14' : '#3F3F46';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(st.floor.exit.x, st.floor.exit.y, st.floor.exit.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = allLoot ? '#18181B' : '#A1A1AA';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(allLoot ? 'LIFT!' : 'LOCK', st.floor.exit.x, st.floor.exit.y);

        // Loot items
        for (const l of st.floor.loot) {
          if (l.collected) continue;
          ctx.fillStyle = '#FFC93C';
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(l.x, l.y, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(l.emoji, l.x, l.y + 1);
        }

        // Guards
        for (const g of st.floor.guards) {
          ctx.fillStyle = '#FF5A36';
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(g.x, g.y, 19, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🕶️', g.x, g.y + 1);
        }

        // Player Designer
        ctx.fillStyle = '#2EC4B6';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(st.px, st.py, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = '16px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🥷', st.px, st.py + 1);
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [phase, finishGame]);

  const setPtr = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    targetPtrRef.current = {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  if (phase === 'ended') {
    const won = stRef.current.wonAll;
    return (
      <main className="w-full max-w-3xl mx-auto px-4 py-4 flex-1 flex items-center justify-center">
        <MiniGameResultCard
          gameTitle="BORO SAHEB-ER CHOSMA: লুকাচুরি!"
          headline={won ? '5:00 PM Invisible Ninja Escape!' : 'Caught by the Boss Radar!'}
          roastQuote={
            won
              ? `৩টা ফ্লোরের পাহারা ফাঁকি দিয়ে সিঙ্গাড়া আর চাবি নিয়ে লিফটে উধাও (${score} PTS)! স্টিলথ মাস্টার!`
              : `বড় সাহেবের সানগ্লাস রাডারে ধরা পড়ে গেছিস! আজকে রাত ৯টা পর্যন্ত আর্জেন্ট রিভিশন করতে হবে!`
          }
          boss={host}
          bossExpression={won ? 'shocked' : 'evil_plotting'}
          scoreLabel="STEALTH SCORE"
          scoreValue={`${score} PTS`}
          bestValue={`${Math.max(bestScore, score)} PTS`}
          isNewBest={isNewBest}
          reward={reward}
          onPlayAgain={startGame}
          onBackToHub={() => {
            soundEngine.stopAllSfx();
            onBackToHub();
          }}
          onOpenProfile={onOpenProfile}
        />
      </main>
    );
  }

  return (
    <main className="w-full max-w-4xl mx-auto px-3 sm:px-6 pt-2 pb-8 flex-1 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            soundEngine.stopAllSfx();
            soundEngine.playClick();
            onBackToHub();
          }}
          className="brutal-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#18181B] font-display font-bold text-xs sm:text-sm cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Arcade Hub</span>
        </button>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-black">
          <span className="px-3 py-1.5 rounded-xl bg-[#18181B] text-[#FFC93C] border-2 border-[#18181B]">
            FLOOR {floorIdx + 1}/{TOTAL_FLOORS}
          </span>
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white text-[#18181B] border-2 border-[#18181B]">
            <Timer className="w-3.5 h-3.5" />
            <span>{timeLeft}s</span>
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#FFC93C] text-[#18181B] border-2 border-[#18181B]">
            LOOT {lootCount}/3
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white text-[#E11D48] border-2 border-[#18181B]">
            {Array.from({ length: 3 }, (_, i) => (
              <Heart key={i} className={`w-3.5 h-3.5 ${i < lives ? 'fill-[#E11D48]' : 'opacity-25'}`} />
            ))}
          </span>
        </div>
      </div>

      <div className="brutal-card rounded-3xl p-4 sm:p-5 bg-[#FFFBF2] border-[3px] border-[#18181B] shadow-[6px_6px_0px_#18181B] space-y-3">
        {phase === 'ready' ? (
          <div className="py-6 text-center space-y-4">
            <img
              src={host.expressions.evil_plotting}
              alt={host.satireName}
              draggable={false}
              className="w-28 h-28 mx-auto object-contain"
            />
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#18181B] text-[#FFC93C] font-mono text-[11px] font-black">
                <Eye className="w-3.5 h-3.5" />
                <span>TOP-DOWN STEALTH HEIST · 3 FLOORS</span>
              </span>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-[#18181B]">
                Boro Saheb-er Chosma: লুকাচুরি!
              </h1>
              <p className="text-sm text-[#3F3F46] max-w-lg mx-auto">
                বড় সাহেব আর ছোট সাহেবের <b>হলুদ রাডার লাইট</b> এড়িয়ে ডেস্কের আড়ালে লুকিয়ে ৩টা
                আইটেম (🥟🔑🪪) সংগ্রহ করো এবং সবুজ <b>LIFT!</b> গেট দিয়ে ৫:০০টায় পালাও!
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="brutal-btn px-8 py-3 rounded-2xl bg-[#18181B] hover:bg-[#27272A] text-[#B8EA14] font-display font-black text-base cursor-pointer"
            >
              Start Stealth Escape!
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#18181B] text-white text-xs sm:text-sm font-display font-bold">
              <span>{statusMsg}</span>
              <span className="font-mono text-[11px] text-[#B8EA14] shrink-0">WASD / CLICK-DRAG</span>
            </div>
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              onPointerDown={setPtr}
              onPointerMove={(e) => {
                if (e.buttons > 0 || e.pointerType === 'touch') setPtr(e);
              }}
              onPointerUp={() => {
                targetPtrRef.current = null;
              }}
              style={{ touchAction: 'none' }}
              className="w-full aspect-[74/43] rounded-2xl border-[2.5px] border-[#18181B] cursor-crosshair block"
            />
          </>
        )}
      </div>
    </main>
  );
}
