import type {
  AchievementResult,
  CharacterDefinition,
  PlayerProfile,
} from '../../../shared/types';

export function buildShareText(
  result: AchievementResult,
  playerProfile?: PlayerProfile
): string {
  const playerLine =
    playerProfile?.name?.trim()
      ? `Designer: ${playerProfile.name.trim()} (${playerProfile.designation})`
      : '';

  return [
    `V&C.exe — Talent installed. Opportunity pending.`,
    playerLine,
    ``,
    `My Agency Achievement: ${result.title}`,
    `${result.rankTag}`,
    `Agency Approved: ${result.approvedCount}/${result.totalQuestions}`,
    ``,
    `"${result.description}"`,
    ``,
    `Status: ${result.statusLine}`,
  ]
    .filter((line, idx) => idx !== 1 || Boolean(line))
    .join('\n');
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4
): number {
  const words = text.split(' ');
  let line = '';
  let currY = y;
  let linesDrawn = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
      linesDrawn++;
      if (linesDrawn >= maxLines - 1) {
        const rest = words.slice(i).join(' ');
        ctx.fillText(rest, x, currY, maxWidth);
        return currY + lineHeight;
      }
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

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

/**
 * Generates and downloads a crisp 1200x630 shareable PNG achievement card.
 */
export async function downloadShareCardPng(
  result: AchievementResult,
  character: CharacterDefinition,
  playerProfile?: PlayerProfile
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  const width = 1200;
  const height = 630;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#FFFBF2';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = 'rgba(24, 24, 27, 0.08)';
  for (let x = 24; x < width; x += 28) {
    for (let y = 24; y < height; y += 28) {
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Card shadow + surface
  ctx.fillStyle = '#18181B';
  drawRoundedRect(ctx, 56, 56, width - 104, height - 104, 28);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, 46, 46, width - 104, height - 104, 28);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#18181B';
  ctx.stroke();

  // Left character panel
  ctx.fillStyle = character.surfaceTint;
  drawRoundedRect(ctx, 84, 96, 330, 390, 24);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#18181B';
  ctx.stroke();

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = character.expressions[result.recommendedExpression];
    });
    ctx.drawImage(img, 96, 118, 306, 306);
  } catch {
    // Continue even if sprite draw fails
  }

  // Satire character nameplate below sprite
  ctx.fillStyle = '#FFC93C';
  drawRoundedRect(ctx, 110, 434, 278, 38, 19);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#18181B';
  ctx.stroke();
  ctx.fillStyle = '#18181B';
  ctx.font = '700 16px "Poppins", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(character.satireName.toUpperCase(), 249, 459, 256);

  // Right column
  ctx.textAlign = 'left';
  const rx = 458;
  const maxW = 640;

  ctx.fillStyle = '#FF5A36';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('V&C.exe', rx, 118);
  ctx.fillStyle = '#71717A';
  ctx.font = '600 17px "Poppins", sans-serif';
  ctx.fillText('Talent installed. Opportunity pending.', rx + 112, 118);

  if (playerProfile?.name?.trim()) {
    ctx.fillStyle = '#18181B';
    ctx.font = '700 17px "Hind Siliguri", "Poppins", sans-serif';
    ctx.fillText(
      `Awarded to: ${playerProfile.name.trim()} · ${playerProfile.designation}`,
      rx,
      152,
      maxW
    );
  }

  // Rank pill
  ctx.fillStyle = '#D6F7F3';
  drawRoundedRect(ctx, rx, 168, 340, 34, 10);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#18181B';
  ctx.stroke();
  ctx.fillStyle = '#18181B';
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.fillText(result.rankTag, rx + 16, 190, 310);

  // Achievement Title
  ctx.fillStyle = '#18181B';
  ctx.font = '800 38px "Space Grotesk", "Poppins", sans-serif';
  const afterTitleY = wrapCanvasText(ctx, result.title, rx, 248, maxW, 46, 2);

  // Description
  ctx.fillStyle = '#27272A';
  ctx.font = '500 23px "Hind Siliguri", sans-serif';
  wrapCanvasText(ctx, result.description, rx, afterTitleY + 14, maxW, 34, 4);

  // Bottom status bar
  ctx.fillStyle = '#18181B';
  drawRoundedRect(ctx, rx, 452, maxW, 56, 14);
  ctx.fill();
  ctx.fillStyle = '#FFC93C';
  ctx.font = '600 17px "JetBrains Mono", monospace';
  ctx.fillText(
    `AGENCY APPROVED: ${result.approvedCount}/${result.totalQuestions}  •  ${result.statusLine}`,
    rx + 20,
    486,
    maxW - 40
  );

  ctx.fillStyle = '#71717A';
  ctx.font = '500 14px "Poppins", sans-serif';
  ctx.fillText('V&C.exe · Terms and conditions apply.', 84, 546);

  const url = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = url;
  link.download = `vnc-exe-${result.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  link.click();
}
