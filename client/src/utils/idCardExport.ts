import type { PlayerProfile } from '../../../shared/types';
import { resolvePlayerPortrait } from '../components/ProfileAvatar';
import { computeLevelInfo } from './progression';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function getAgencyEmployeeCode(name: string): string {
  const seed = name.trim() || 'DESIGNER';
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const num = (Math.abs(hash) % 9000) + 1000;
  return `VNC-${num}`;
}

export function getBarcodeBars(seedStr: string): number[] {
  const bars: number[] = [];
  let h = 1337;
  for (let i = 0; i < seedStr.length; i++) {
    h = (h * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = 0; i < 42; i++) {
    h = (h * 1664525 + 1013904223) >>> 0;
    const w = ((h >>> 24) % 3) + 1;
    bars.push(w);
  }
  return bars;
}

/**
 * Generates a realistic deterministic 15x15 QR-style finder matrix for the ID card back.
 */
export function getQrMatrix(seedStr: string): boolean[][] {
  const N = 15;
  const grid: boolean[][] = Array.from({ length: N }, () => Array<boolean>(N).fill(false));

  const placeFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const edge = r === 0 || r === 4 || c === 0 || c === 4;
        const center = r === 2 && c === 2;
        grid[r0 + r][c0 + c] = edge || center;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, N - 5);
  placeFinder(N - 5, 0);

  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const inTL = r < 6 && c < 6;
      const inTR = r < 6 && c >= N - 6;
      const inBL = r >= N - 6 && c < 6;
      if (inTL || inTR || inBL) continue;
      h = (h * 1664525 + 1013904223) >>> 0;
      grid[r][c] = ((h >>> 27) & 1) === 1;
    }
  }
  return grid;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.split(/\s+/).filter(Boolean);
  let line = '';
  let cy = y;
  let count = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      count++;
      if (count >= maxLines) {
        ctx.fillText(`${line}…`, x, cy, maxWidth);
        return cy + lineHeight;
      }
      ctx.fillText(line, x, cy, maxWidth);
      cy += lineHeight;
      line = words[i];
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, cy, maxWidth);
    cy += lineHeight;
  }
  return cy;
}

function drawAgencySeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.22);
  ctx.globalAlpha = 0.92;

  const ink = '#E11D48';

  ctx.beginPath();
  ctx.arc(0, 0, radius + 3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 251, 242, 0.84)';
  ctx.fill();

  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.8;
  ctx.setLineDash([5, 3]);
  ctx.beginPath();
  ctx.arc(0, 0, radius - 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 26, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.font = '800 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const drawCurvedText = (
    text: string,
    r: number,
    startAngle: number,
    step: number,
    flip = false
  ) => {
    for (let i = 0; i < text.length; i++) {
      const angle = startAngle + i * step;
      ctx.save();
      ctx.rotate(angle);
      if (flip) {
        ctx.translate(0, r);
        ctx.rotate(Math.PI);
      } else {
        ctx.translate(0, -r);
      }
      ctx.fillText(text[i], 0, 0);
      ctx.restore();
    }
  };

  const topStr = '★ V&C.EXE AGENCY ★';
  drawCurvedText(topStr, radius - 16, -((topStr.length - 1) * 0.145) / 2, 0.145, false);

  const botStr = 'APPROVED · 5:15 PM';
  drawCurvedText(botStr, radius - 16, ((botStr.length - 1) * 0.14) / 2, -0.14, true);

  drawRoundedRect(ctx, -radius + 5, -16, (radius - 5) * 2, 32, 5);
  ctx.fillStyle = ink;
  ctx.fill();

  ctx.fillStyle = '#FFFBF2';
  ctx.font = '900 15px "Space Grotesk", "Poppins", sans-serif';
  ctx.fillText('VERIFIED', 0, 1);

  ctx.restore();
}

function drawCardBase(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string
) {
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 44;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 24;
  ctx.fillStyle = fill;
  drawRoundedRect(ctx, x, y, w, h, 32);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, x, y, w, h, 32);
  ctx.stroke();
}

function drawPunchSlot(ctx: CanvasRenderingContext2D, cardX: number, cardY: number, cardW: number) {
  const slotW = 104;
  const slotH = 22;
  const sx = cardX + (cardW - slotW) / 2;
  const sy = cardY + 22;
  ctx.fillStyle = '#140E24';
  drawRoundedRect(ctx, sx, sy, slotW, slotH, 11);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

async function drawFrontCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  profile: PlayerProfile,
  empCode: string,
  level: number
) {
  const displayName = profile.name.trim() || 'Unnamed Designer';
  drawCardBase(ctx, x, y, w, h, '#FFFDF7');

  // Clip card interior cleanly
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 32);
  ctx.clip();

  // Top dark obsidian corporate header band
  const hdrH = 148;
  const hdrGrad = ctx.createLinearGradient(x, y, x + w, y + hdrH);
  hdrGrad.addColorStop(0, '#120D22');
  hdrGrad.addColorStop(1, '#26184C');
  ctx.fillStyle = hdrGrad;
  ctx.fillRect(x, y, w, hdrH);

  // Electric acid-lime + coral dual accent strip under header
  ctx.fillStyle = '#B8EA14';
  ctx.fillRect(x, y + hdrH, w * 0.68, 8);
  ctx.fillStyle = '#FF5A36';
  ctx.fillRect(x + w * 0.68, y + hdrH, w * 0.32, 8);

  // Subtle decorative studio dot grid inside header
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 12; c++) {
      ctx.beginPath();
      ctx.arc(x + 28 + c * 42, y + 66 + r * 20, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Brand mark & agency title in header
  const dotY = y + 84;
  [
    [x + 40, '#FF5A36'],
    [x + 56, '#FFC93C'],
    [x + 72, '#2EC4B6'],
  ].forEach(([dx, color]) => {
    ctx.beginPath();
    ctx.arc(dx as number, dotY, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = color as string;
    ctx.fill();
  });

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '900 32px "Space Grotesk", "Poppins", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('V&C', x + 90, y + 95);
  const vcW = ctx.measureText('V&C').width;
  ctx.fillStyle = '#FFD43B';
  ctx.fillText('.exe', x + 90 + vcW, y + 95);

  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.fillText('CREATIVE AGENCY · DHAKA HQ', x + 40, y + 124);

  // Top-right STAFF badge pill
  ctx.fillStyle = '#B8EA14';
  drawRoundedRect(ctx, x + w - 134, y + 72, 98, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#18181B';
  ctx.font = '900 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('STAFF ID', x + w - 85, y + 92);

  // Smart Gold RFID Chip on left beside portrait
  const chipX = x + 36;
  const chipY = y + 230;
  const chipGrad = ctx.createLinearGradient(chipX, chipY, chipX + 54, chipY + 42);
  chipGrad.addColorStop(0, '#FDE047');
  chipGrad.addColorStop(0.5, '#F59E0B');
  chipGrad.addColorStop(1, '#FDE68A');
  ctx.fillStyle = chipGrad;
  drawRoundedRect(ctx, chipX, chipY, 54, 42, 8);
  ctx.fill();
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(chipX + 18, chipY);
  ctx.lineTo(chipX + 18, chipY + 42);
  ctx.moveTo(chipX + 36, chipY);
  ctx.lineTo(chipX + 36, chipY + 42);
  ctx.moveTo(chipX, chipY + 21);
  ctx.lineTo(chipX + 54, chipY + 21);
  ctx.stroke();

  // Centered Crisp Portrait Frame
  const pSize = 236;
  const pX = x + (w - pSize) / 2 + 12;
  const pY = y + 184;

  ctx.save();
  drawRoundedRect(ctx, pX, pY, pSize, pSize, 26);
  ctx.clip();

  const pGrad = ctx.createRadialGradient(
    pX + pSize * 0.5,
    pY + pSize * 0.4,
    20,
    pX + pSize * 0.5,
    pY + pSize * 0.5,
    pSize * 0.72
  );
  pGrad.addColorStop(0, '#D9F99D');
  pGrad.addColorStop(0.6, '#A3E635');
  pGrad.addColorStop(1, '#65A30D');
  ctx.fillStyle = pGrad;
  ctx.fillRect(pX, pY, pSize, pSize);

  const portrait = resolvePlayerPortrait(profile);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = portrait.src;
    });
    if (portrait.isCustomPhoto) {
      const scale = Math.max(pSize / img.width, pSize / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, pX + (pSize - dw) / 2, pY + (pSize - dh) / 2, dw, dh);
    } else {
      const pad = 10;
      const scale = Math.min((pSize - pad * 2) / img.width, (pSize - pad) / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, pX + (pSize - dw) / 2, pY + pSize - dh, dw, dh);
    }
  } catch {
    ctx.fillStyle = '#18181B';
    ctx.font = '900 84px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(displayName.slice(0, 2).toUpperCase(), pX + pSize / 2, pY + pSize / 2 + 28);
  }
  ctx.restore();

  // Portrait crisp border
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, pX, pY, pSize, pSize, 26);
  ctx.stroke();

  // Centered Name & Role Pill
  ctx.textAlign = 'center';
  ctx.fillStyle = '#18181B';
  ctx.font = '900 36px "Noto Sans Bengali", "Space Grotesk", "Poppins", sans-serif';
  ctx.fillText(displayName, x + w / 2, y + 468, w - 64);

  // Role Pill
  const roleLabel = profile.designation.toUpperCase();
  ctx.font = '800 14px "JetBrains Mono", monospace';
  const roleW = Math.min(w - 80, ctx.measureText(roleLabel).width + 38);
  ctx.fillStyle = '#FF5A36';
  drawRoundedRect(ctx, x + (w - roleW) / 2, y + 482, roleW, 30, 15);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(roleLabel, x + w / 2, y + 502);

  // Structured 2x2 Official Corporate Staff Metadata Grid
  const gridY = y + 532;
  const padX = 36;
  const colW = (w - padX * 2 - 14) / 2;
  const fields: Array<[string, string]> = [
    ['EMPLOYEE ID', empCode],
    ['DEPARTMENT', 'Creative & Design'],
    ['AGENCY LEVEL', `LV. ${level}`],
    ['ACCESS STATUS', 'OPPORTUNITY PENDING'],
  ];

  fields.forEach(([label, value], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const fx = x + padX + col * (colW + 14);
    const fy = gridY + row * 62;
    ctx.fillStyle = '#F4F2EA';
    drawRoundedRect(ctx, fx, fy, colW, 52, 12);
    ctx.fill();
    ctx.strokeStyle = '#E4E2D8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#71717A';
    ctx.font = '700 10.5px "JetBrains Mono", monospace';
    ctx.fillText(label, fx + 12, fy + 19, colW - 24);
    ctx.fillStyle = '#18181B';
    ctx.font = '800 14px "JetBrains Mono", "Noto Sans Bengali", sans-serif';
    ctx.fillText(value, fx + 12, fy + 40, colW - 24);
  });

  // Bottom Barcode + Serial Bar
  const barY = y + h - 102;
  ctx.strokeStyle = '#E4E2D8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 36, barY - 14);
  ctx.lineTo(x + w - 36, barY - 14);
  ctx.stroke();

  const bars = getBarcodeBars(`${displayName}-${empCode}`);
  ctx.fillStyle = '#18181B';
  let bx = x + 40;
  for (let i = 0; i < bars.length; i++) {
    const bw = bars[i] * 2.2;
    if (i % 2 === 0) ctx.fillRect(bx, barY, bw, 46);
    bx += bw + 1.8;
    if (bx > x + w - 180) break;
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#52525B';
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.fillText(`${empCode} · FRONT PASS`, x + 40, barY + 64);

  // Official Crimson Rubber Verification Seal
  drawAgencySeal(ctx, x + w - 92, y + h - 86, 58);

  ctx.restore();
  drawPunchSlot(ctx, x, y, w);
}

function drawBackCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  profile: PlayerProfile,
  empCode: string
) {
  drawCardBase(ctx, x, y, w, h, '#17122B');

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 32);
  ctx.clip();

  // 1. Glossy Black Magnetic Stripe near top (below punch slot)
  const magY = y + 66;
  ctx.fillStyle = '#07060B';
  ctx.fillRect(x, magY, w, 64);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(x, magY + 12, w, 6);
  ctx.fillStyle = '#B8EA14';
  ctx.fillRect(x, magY + 64, w, 4);

  // 2. Back Title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#B8EA14';
  ctx.font = '800 12px "JetBrains Mono", monospace';
  ctx.fillText('OFFICIAL PROPERTY OF V&C.EXE AGENCY · DHAKA', x + w / 2, magY + 98);

  // 3. Official Agency Rules Card (Satirical Banglish)
  const rulesX = x + 34;
  const rulesY = magY + 116;
  const rulesW = w - 68;
  const rulesH = 226;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  drawRoundedRect(ctx, rulesX, rulesY, rulesW, rulesH, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFD43B';
  ctx.font = '800 13px "JetBrains Mono", monospace';
  ctx.fillText('AGENCY RULES & TERMS', rulesX + 18, rulesY + 28);

  const rules = [
    '01. অফিস শেষ ৫:১৫ PM — তবে ৫:১৪-তে আর্জেন্ট চেঞ্জ এলে বসতেই হবে।',
    '02. এই কার্ড হারালে বড় সাহেবকে ২ কাপ দুধ-চা ও ৪টা সিঙ্গাড়া জরিমানা।',
    '03. ট্যালেন্ট ইনস্টলড থাকলেও ইনক্রিমেন্ট নেক্সট কোয়ার্টারে পেন্ডিং।',
  ];
  let ry = rulesY + 58;
  ctx.fillStyle = '#E4E4E7';
  ctx.font = '600 14.5px "Noto Sans Bengali", sans-serif';
  for (const r of rules) {
    ry = wrapText(ctx, r, rulesX + 18, ry, rulesW - 36, 22, 2) + 10;
  }

  // 4. Staff Emergency / Superpower Metadata Rows
  const infoY = rulesY + rulesH + 20;
  const infoRows: Array<[string, string]> = [
    ['SUPERPOWER', profile.copingStyle],
    ['BLOOD GROUP', 'Cha+ (Milk Tea Positive)'],
    ['RETURN IF FOUND', 'বড় সাহেবের ডেস্ক · ঢাকা এজেন্সি হেডকোয়ার্টার'],
    ['OFFICIAL PORTAL', 'vnc-exe.vercel.app'],
  ];
  infoRows.forEach(([k, v], idx) => {
    const iy = infoY + idx * 42;
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    drawRoundedRect(ctx, rulesX, iy, rulesW, 34, 8);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText(k, rulesX + 12, iy + 21);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFBF2';
    ctx.font = '700 13px "Noto Sans Bengali", "JetBrains Mono", sans-serif';
    ctx.fillText(v, rulesX + rulesW - 12, iy + 21, rulesW - 150);
  });

  // 5. Authorized Signature Panel (Left) + Crisp QR Matrix (Right)
  const botY = y + h - 196;
  const sigW = rulesW - 148;
  ctx.fillStyle = '#FFFBF2';
  drawRoundedRect(ctx, rulesX, botY, sigW, 124, 14);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#71717A';
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.fillText('AUTHORIZED SIGNATURE', rulesX + 14, botY + 22);

  // Stylized cursive signature stroke ("Boro Saheb")
  ctx.fillStyle = '#18181B';
  ctx.font = 'italic 700 32px Georgia, serif';
  ctx.fillText('Boro Saheb', rulesX + 16, botY + 72);

  ctx.strokeStyle = '#A1A1AA';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(rulesX + 14, botY + 86);
  ctx.lineTo(rulesX + sigW - 14, botY + 86);
  ctx.stroke();

  ctx.fillStyle = '#52525B';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.fillText('Managing Director · V&C.exe', rulesX + 14, botY + 106);

  // QR Code Box
  const qrSize = 124;
  const qrX = rulesX + rulesW - qrSize;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, qrX, botY, qrSize, qrSize, 14);
  ctx.fill();

  const matrix = getQrMatrix(`VNC-${empCode}-${profile.name}`);
  const cell = (qrSize - 24) / matrix.length;
  ctx.fillStyle = '#18181B';
  matrix.forEach((row, r) => {
    row.forEach((on, c) => {
      if (on) {
        ctx.fillRect(qrX + 12 + c * cell, botY + 12 + r * cell, Math.ceil(cell), Math.ceil(cell));
      }
    });
  });

  // Bottom Validity Bar
  ctx.fillStyle = '#FF5A36';
  ctx.fillRect(x, y + h - 46, w, 46);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 12px "JetBrains Mono", monospace';
  ctx.fillText(`VALID UNTIL: NEXT QUARTER INCREMENT · ${empCode}`, x + w / 2, y + h - 19);

  ctx.restore();
  drawPunchSlot(ctx, x, y, w);
}

/**
 * Renders a crisp 1560x1080 Dual-Side (Front + Back) Studio Presentation Sheet PNG
 * of the official V&C.exe Agency PVC ID Card.
 */
export async function renderIdCardCanvas(profile: PlayerProfile): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const width = 1560;
  const height = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  const displayName = profile.name.trim() || 'Unnamed Designer';
  const levelInfo = computeLevelInfo(profile.progress.totalXp);
  const empCode = getAgencyEmployeeCode(displayName);

  // Studio Backdrop
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#120D22');
  bg.addColorStop(0.5, '#1D1438');
  bg.addColorStop(1, '#120D22');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient purple/lime spotlights behind both cards
  const g1 = ctx.createRadialGradient(460, 540, 40, 460, 540, 420);
  g1.addColorStop(0, 'rgba(184, 234, 20, 0.16)');
  g1.addColorStop(1, 'rgba(184, 234, 20, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, width, height);

  const g2 = ctx.createRadialGradient(1100, 540, 40, 1100, 540, 420);
  g2.addColorStop(0, 'rgba(255, 90, 54, 0.18)');
  g2.addColorStop(1, 'rgba(255, 90, 54, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, width, height);

  // Header label
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '800 15px "JetBrains Mono", monospace';
  ctx.fillText(
    `V&C.EXE OFFICIAL AGENCY STAFF PASS · FRONT & BACK EDITION · ${empCode}`,
    width / 2,
    56
  );

  // Card dimensions (CR80 vertical PVC card ratio)
  const cardW = 540;
  const cardH = 840;
  const gap = 90;
  const frontX = (width - (cardW * 2 + gap)) / 2;
  const backX = frontX + cardW + gap;
  const cardY = 124;

  // Front & Back side labels above each card
  ctx.fillStyle = '#B8EA14';
  ctx.font = '800 13px "JetBrains Mono", monospace';
  ctx.fillText('● FRONT SIDE', frontX + cardW / 2, 102);
  ctx.fillStyle = '#FFD43B';
  ctx.fillText('● BACK SIDE', backX + cardW / 2, 102);

  await drawFrontCard(ctx, frontX, cardY, cardW, cardH, profile, empCode, levelInfo.level);
  drawBackCard(ctx, backX, cardY, cardW, cardH, profile, empCode);

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillText('V&C.EXE — TALENT INSTALLED. OPPORTUNITY PENDING. · VNC-EXE.VERCEL.APP', width / 2, height - 34);

  return canvas;
}

export async function renderIdCardBlob(profile: PlayerProfile): Promise<Blob> {
  const canvas = await renderIdCardCanvas(profile);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to export ID card PNG'));
    }, 'image/png');
  });
}

export async function downloadIdCardPng(profile: PlayerProfile): Promise<void> {
  const canvas = await renderIdCardCanvas(profile);
  const slug = (profile.name.trim() || 'designer')
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09ff]+/g, '-')
    .replace(/^-|-$/g, '');
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = `vnc-agency-id-front-back-${slug || 'card'}.png`;
  link.click();
}

export async function shareIdCard(profile: PlayerProfile): Promise<string> {
  const displayName = profile.name.trim() || 'Designer';
  const shareText = `V&C.exe Official Agency ID Card (Front & Back) — ${displayName} (${profile.designation})\nTalent installed. Opportunity pending.`;

  try {
    const blob = await renderIdCardBlob(profile);
    const file = new File([blob], 'vnc-agency-id-front-back.png', { type: 'image/png' });

    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        title: `V&C.exe ID — ${displayName}`,
        text: shareText,
        files: [file],
      });
      return 'ID Card (Front + Back) shared!';
    }

    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.write === 'function' &&
      typeof ClipboardItem !== 'undefined'
    ) {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return 'Front + Back ID Card PNG copied to clipboard!';
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return '';
    }
  }

  try {
    await navigator.clipboard?.writeText(shareText);
  } catch {
    // ignore clipboard errors
  }
  await downloadIdCardPng(profile);
  return 'Front + Back ID Card PNG saved & caption copied!';
}
