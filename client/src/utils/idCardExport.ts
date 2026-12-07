import type { PlayerProfile } from '../../../shared/types';
import { AVATAR_OPTIONS } from '../components/ProfileAvatar';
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

function drawStarburst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number,
  rotation = 0
) {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = rotation + (i * Math.PI) / spikes;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function getAgencyEmployeeCode(name: string): string {
  const seed = name.trim() || 'DESIGNER';
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const num = Math.abs(hash) % 9000 + 1000;
  return `VNC-${num}`;
}

export function getBarcodeBars(seedStr: string): number[] {
  const bars: number[] = [];
  let h = 1337;
  for (let i = 0; i < seedStr.length; i++) {
    h = (h * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = 0; i < 36; i++) {
    h = (h * 1664525 + 1013904223) >>> 0;
    const w = ((h >>> 24) % 3) + 1;
    bars.push(w);
  }
  return bars;
}

function drawAgencySeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.24);
  ctx.globalAlpha = 0.92;

  const ink = '#E11D48';

  // Soft translucent white backing glow so stamp stays ultra-legible
  ctx.beginPath();
  ctx.arc(0, 0, radius + 3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(246, 244, 232, 0.72)';
  ctx.fill();

  // Outer solid & inner dashed rubber-stamp rings
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, radius - 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 30, 0, Math.PI * 2);
  ctx.stroke();

  // Top & bottom stamp arc labels
  ctx.fillStyle = ink;
  ctx.font = '800 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const drawCurvedText = (text: string, r: number, startAngle: number, step: number, flip = false) => {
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
  drawCurvedText(topStr, radius - 19, -((topStr.length - 1) * 0.145) / 2, 0.145, false);

  const botStr = 'APPROVED · 5:15 PM';
  drawCurvedText(botStr, radius - 19, ((botStr.length - 1) * 0.14) / 2, -0.14, true);

  // Center stamped banner bar
  drawRoundedRect(ctx, -radius + 6, -18, (radius - 6) * 2, 36, 6);
  ctx.fillStyle = ink;
  ctx.fill();

  ctx.fillStyle = '#FFFBF2';
  ctx.font = '900 18px "Space Grotesk", "Poppins", sans-serif';
  ctx.fillText('VERIFIED', 0, 1);

  ctx.restore();
}

/**
 * Renders a crisp 1080x1350 (4:5 poster) PNG of the hanging V&C.exe Graphic Designer ID Card.
 */
export async function renderIdCardCanvas(profile: PlayerProfile): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  const displayName = profile.name.trim() || 'Unnamed Designer';
  const levelInfo = computeLevelInfo(profile.progress.totalXp);
  const empCode = getAgencyEmployeeCode(displayName);

  // 1. Vibrant Electric Royal Purple Background
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#7230E6');
  bgGrad.addColorStop(0.55, '#6624D9');
  bgGrad.addColorStop(1, '#581CC4');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle corner dot grids (exact reference vibe)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 6; c++) {
      ctx.beginPath();
      ctx.arc(54 + c * 22, 68 + r * 22, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(width - 170 + c * 22, height - 160 + r * 22, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Oversized Background Typography: Ps / Photoshop / Ai / Illustrator
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.font = '800 260px "Space Grotesk", "Poppins", sans-serif';
  ctx.translate(width - 140, 260);
  ctx.rotate(0.12);
  ctx.textAlign = 'center';
  ctx.fillText('Ps', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 2.5;
  ctx.font = '700 162px "Space Grotesk", "Poppins", sans-serif';
  ctx.translate(width / 2 - 40, 355);
  ctx.rotate(0.08);
  ctx.textAlign = 'center';
  ctx.strokeText('Photoshop', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.font = '800 250px "Space Grotesk", "Poppins", sans-serif';
  ctx.translate(155, height - 110);
  ctx.rotate(-0.14);
  ctx.textAlign = 'center';
  ctx.fillText('Ai', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 2.2;
  ctx.font = '600 96px "Space Grotesk", "Poppins", sans-serif';
  ctx.translate(515, height - 108);
  ctx.rotate(-0.12);
  ctx.textAlign = 'center';
  ctx.strokeText('Illustrator', 0, 0);
  ctx.restore();

  // 3. Flowing Acid-Lime Squiggle Ribbon + Big Starburst behind left edge of card
  ctx.save();
  ctx.strokeStyle = '#B8EA14';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-20, 960);
  ctx.bezierCurveTo(90, 900, 120, 1020, 240, 945);
  ctx.bezierCurveTo(360, 870, 740, 910, 880, 940);
  ctx.bezierCurveTo(960, 960, 1030, 900, 1110, 825);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = '#B8EA14';
  drawStarburst(ctx, 290, 625, 10, 240, 95, -0.2);
  ctx.fill();
  ctx.restore();

  // 4. Hanging Acid-Lime Lanyard Strap + Chrome Swivel Clasp
  const lanyardW = 132;
  const lanyardX = (width - lanyardW) / 2;
  const strapGrad = ctx.createLinearGradient(lanyardX, 0, lanyardX + lanyardW, 0);
  strapGrad.addColorStop(0, '#9AD60A');
  strapGrad.addColorStop(0.5, '#BAEE18');
  strapGrad.addColorStop(1, '#92CC08');
  ctx.fillStyle = strapGrad;
  ctx.fillRect(lanyardX, 0, lanyardW, 175);

  // Subtle woven strap lines
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.08)';
  ctx.lineWidth = 1.5;
  for (let y = 12; y < 170; y += 8) {
    ctx.beginPath();
    ctx.moveTo(lanyardX, y);
    ctx.lineTo(lanyardX + lanyardW, y);
    ctx.stroke();
  }

  // Tiny black starburst on strap + silver rivet
  ctx.fillStyle = '#18181B';
  drawStarburst(ctx, width / 2, 56, 12, 24, 11, 0);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(width / 2, 124, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#18181B';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(width / 2 - 2, 122, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = '#E4E4E7';
  ctx.fill();

  // Metallic triangular wire D-ring
  ctx.save();
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 20;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(width / 2 - 74, 168);
  ctx.lineTo(width / 2 + 74, 168);
  ctx.lineTo(width / 2, 260);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 12;
  ctx.stroke();
  ctx.restore();

  // Metallic swivel barrel + hook body
  ctx.fillStyle = '#D4D4D8';
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, width / 2 - 22, 244, 44, 34, 10);
  ctx.fill();
  ctx.stroke();

  // 5. Cream Off-White PVC ID Card Surface
  const cardW = 492;
  const cardH = 760;
  const cardX = (width - cardW) / 2;
  const cardY = 415;

  // Soft realistic cast shadow behind ID card
  ctx.save();
  ctx.shadowColor = 'rgba(20, 8, 52, 0.45)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 26;
  ctx.fillStyle = '#F5F3E7';
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.fill();
  ctx.restore();

  // Crisp subtle card rim
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.14)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.stroke();

  // Card top punch slot
  ctx.fillStyle = '#6624D9';
  drawRoundedRect(ctx, width / 2 - 58, cardY + 34, 116, 26, 13);
  ctx.fill();
  ctx.strokeStyle = 'rgba(24,24,27,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Silver lobster clasp hooked neatly through the punch slot
  ctx.save();
  ctx.fillStyle = '#E4E4E7';
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 22, 278);
  ctx.lineTo(width / 2 + 22, 278);
  ctx.lineTo(width / 2 + 34, 386);
  ctx.quadraticCurveTo(width / 2 + 38, 466, width / 2, 466);
  ctx.quadraticCurveTo(width / 2 - 36, 466, width / 2 - 30, 392);
  ctx.lineTo(width / 2 - 14, 392);
  ctx.quadraticCurveTo(width / 2 - 18, 444, width / 2, 444);
  ctx.quadraticCurveTo(width / 2 + 18, 444, width / 2 + 16, 386);
  ctx.lineTo(width / 2 - 22, 386);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 6. Stacked Editorial Header ("official / graphic / designer.")
  ctx.textAlign = 'left';
  const hdrX = cardX + 62;
  ctx.fillStyle = '#18181B';
  ctx.font = '600 32px "Space Grotesk", "Poppins", sans-serif';
  ctx.fillText('official', hdrX, cardY + 116);

  ctx.font = '900 76px "Space Grotesk", "Poppins", sans-serif';
  ctx.fillText('graphic', hdrX - 2, cardY + 178);

  ctx.font = '500 62px "Space Grotesk", "Poppins", sans-serif';
  ctx.fillText('designer', hdrX - 2, cardY + 234);
  const designerWidth = ctx.measureText('designer').width;
  ctx.beginPath();
  ctx.arc(hdrX + designerWidth + 12, cardY + 226, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#B4E812';
  ctx.fill();

  // 7. Left Vertical Tool Icons + Hairline Divider
  const toolX = cardX + 52;
  const dividerX = cardX + 116;

  // Ps icon (black square)
  ctx.fillStyle = '#18181B';
  drawRoundedRect(ctx, toolX, cardY + 286, 42, 42, 7);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 21px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Ps', toolX + 21, cardY + 314);

  // Ai icon (lime square)
  ctx.fillStyle = '#B8EA14';
  drawRoundedRect(ctx, toolX, cardY + 344, 42, 42, 7);
  ctx.fill();
  ctx.fillStyle = '#18181B';
  ctx.fillText('Ai', toolX + 21, cardY + 372);

  // Pen Tool nib icon
  ctx.strokeStyle = '#18181B';
  ctx.fillStyle = '#18181B';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(toolX + 21, cardY + 404);
  ctx.lineTo(toolX + 34, cardY + 426);
  ctx.lineTo(toolX + 27, cardY + 440);
  ctx.lineTo(toolX + 15, cardY + 440);
  ctx.lineTo(toolX + 8, cardY + 426);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(toolX + 21, cardY + 424, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = '#F5F3E7';
  ctx.fill();

  // Type [T] dotted box icon
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 3]);
  ctx.strokeRect(toolX + 4, cardY + 462, 34, 34);
  ctx.setLineDash([]);
  ctx.fillStyle = '#18181B';
  ctx.font = '800 22px Georgia, serif';
  ctx.fillText('T', toolX + 21, cardY + 487);

  // Crop icon
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(toolX + 12, cardY + 516);
  ctx.lineTo(toolX + 12, cardY + 542);
  ctx.lineTo(toolX + 38, cardY + 542);
  ctx.moveTo(toolX + 6, cardY + 523);
  ctx.lineTo(toolX + 31, cardY + 523);
  ctx.lineTo(toolX + 31, cardY + 548);
  ctx.stroke();

  // Vertical divider line
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(dividerX, cardY + 282);
  ctx.lineTo(dividerX, cardY + 595);
  ctx.stroke();

  // 8. Center-Right Portrait Frame (Acid-Lime Studio Glow + Player Photo/Avatar)
  const photoX = cardX + 140;
  const photoY = cardY + 274;
  const photoSize = 296;

  ctx.save();
  drawRoundedRect(ctx, photoX, photoY, photoSize, photoSize, 26);
  ctx.clip();

  const pGrad = ctx.createRadialGradient(
    photoX + photoSize * 0.5,
    photoY + photoSize * 0.42,
    24,
    photoX + photoSize * 0.5,
    photoY + photoSize * 0.5,
    photoSize * 0.72
  );
  pGrad.addColorStop(0, '#C8F724');
  pGrad.addColorStop(0.6, '#A3DF0B');
  pGrad.addColorStop(1, '#79B604');
  ctx.fillStyle = pGrad;
  ctx.fillRect(photoX, photoY, photoSize, photoSize);

  if (profile.customAvatarDataUrl) {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.crossOrigin = 'anonymous';
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = profile.customAvatarDataUrl!;
      });
      // Center-crop cover fill inside portrait box
      const scale = Math.max(photoSize / img.width, photoSize / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, photoX + (photoSize - dw) / 2, photoY + (photoSize - dh) / 2, dw, dh);
    } catch {
      // Fallback monogram if photo fails
      ctx.fillStyle = '#18181B';
      ctx.font = '900 112px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(displayName.slice(0, 2).toUpperCase(), photoX + photoSize / 2, photoY + photoSize / 2 + 36);
    }
  } else {
    // Stylized Designer Emblem Badge when no custom photo is uploaded
    const avatarMeta = AVATAR_OPTIONS.find((a) => a.id === profile.avatarId);
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.arc(photoX + photoSize / 2, photoY + photoSize / 2 - 14, 78, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#B8EA14';
    ctx.font = '900 66px "Space Grotesk", "Noto Sans Bengali", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      displayName.slice(0, 2).toUpperCase(),
      photoX + photoSize / 2,
      photoY + photoSize / 2 + 8
    );

    ctx.fillStyle = '#18181B';
    ctx.font = '800 18px "JetBrains Mono", monospace';
    ctx.fillText(
      (avatarMeta?.label ?? 'DESIGNER').toUpperCase(),
      photoX + photoSize / 2,
      photoY + photoSize - 32
    );
  }
  ctx.restore();

  // 9. Player Name (with Acid-Lime Highlighter Underline) + Designation + Perk
  ctx.textAlign = 'left';
  const infoX = photoX;
  const nameY = photoY + photoSize + 48;

  // Acid-lime highlighter bar directly behind bottom half of player name
  ctx.fillStyle = '#B8EA14';
  drawRoundedRect(ctx, infoX - 4, nameY - 12, 294, 18, 6);
  ctx.fill();

  ctx.fillStyle = '#141417';
  ctx.font = '800 34px "Noto Sans Bengali", "Space Grotesk", "Poppins", sans-serif';
  ctx.fillText(displayName, infoX, nameY, 292);

  ctx.fillStyle = '#3F3F46';
  ctx.font = '600 22px "Poppins", "Noto Sans Bengali", sans-serif';
  ctx.fillText(profile.designation, infoX, nameY + 34, 292);

  ctx.fillStyle = '#52525B';
  ctx.font = '700 14px "Noto Sans Bengali", "JetBrains Mono", sans-serif';
  ctx.fillText(`${profile.copingStyle} · LV.${levelInfo.level}`, infoX, nameY + 58, 292);

  // 10. Bottom Barcode + Vertical Hairline + Motto
  const barX = cardX + 52;
  const barY = cardY + cardH - 88;
  const bars = getBarcodeBars(`${displayName}-${empCode}`);
  ctx.fillStyle = '#18181B';
  let cx = barX;
  for (let i = 0; i < bars.length; i++) {
    const bw = bars[i] * 2.2;
    if (i % 2 === 0) {
      ctx.fillRect(cx, barY, bw, 46);
    }
    cx += bw + 1.8;
    if (cx > barX + 196) break;
  }

  ctx.fillStyle = '#52525B';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.fillText(empCode, barX, barY + 62);

  // Divider beside barcode
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(barX + 218, barY + 2);
  ctx.lineTo(barX + 218, barY + 54);
  ctx.stroke();

  ctx.fillStyle = '#27272A';
  ctx.font = '600 16px "Space Grotesk", "Poppins", sans-serif';
  ctx.fillText('Talent installed.', barX + 236, barY + 16);
  ctx.fillText('Opportunity', barX + 236, barY + 36);
  ctx.fillText('pending.', barX + 236, barY + 56);

  // Small acid-lime starburst hugging bottom-right corner of card
  ctx.save();
  ctx.fillStyle = '#B8EA14';
  drawStarburst(ctx, cardX + cardW + 8, cardY + cardH - 86, 9, 58, 22, 0.35);
  ctx.fill();
  ctx.restore();

  // 11. Official Circular Agency Rubber Seal / Stamp!
  drawAgencySeal(ctx, cardX + cardW - 76, cardY + 558, 66);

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
  link.download = `vnc-agency-id-${slug || 'card'}.png`;
  link.click();
}

export async function shareIdCard(profile: PlayerProfile): Promise<string> {
  const displayName = profile.name.trim() || 'Designer';
  const shareText = `V&C.exe Official Agency ID Card — ${displayName} (${profile.designation})\nTalent installed. Opportunity pending.`;

  try {
    const blob = await renderIdCardBlob(profile);
    const file = new File([blob], 'vnc-agency-id.png', { type: 'image/png' });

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
      return 'ID Card shared!';
    }

    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.write === 'function' &&
      typeof ClipboardItem !== 'undefined'
    ) {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return 'ID Card PNG copied to clipboard!';
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return '';
    }
  }

  // Fallback: copy caption & download PNG cleanly
  try {
    await navigator.clipboard?.writeText(shareText);
  } catch {
    // ignore clipboard errors
  }
  await downloadIdCardPng(profile);
  return 'ID Card PNG saved & caption copied!';
}
