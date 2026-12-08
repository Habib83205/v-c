import type { AchievementResult, PlayerProfile } from '../../../shared/types';
import { resolvePlayerPortrait } from '../components/ProfileAvatar';
import { computeLevelInfo } from './progression';
import { toBanglaDigits, type NewspaperEdition, type NewspaperSideStory } from './newspaperGenerator';

interface RenderBundle {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  PAD: number;
  edition: NewspaperEdition;
  achievement: AchievementResult;
  playerProfile: PlayerProfile;
  displayName: string;
  portrait: ReturnType<typeof resolvePlayerPortrait>;
  level: number;
  sessionXpEarned: number;
  sessionPointsDelta: number;
  playerImg: HTMLImageElement | null;
  mascotImg: HTMLImageElement | null;
  promoImgs: Array<HTMLImageElement | null>;
  sideImgs: Array<HTMLImageElement | null>;
}

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let curr = '';

  for (let i = 0; i < words.length; i++) {
    const test = curr ? `${curr} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && curr) {
      lines.push(curr);
      curr = words[i];
      if (lines.length >= maxLines - 1) {
        const rest = words.slice(i).join(' ');
        let clipped = rest;
        while (clipped.length > 3 && ctx.measureText(`${clipped}…`).width > maxWidth) {
          clipped = clipped.slice(0, -1);
        }
        lines.push(clipped === rest ? rest : `${clipped}…`);
        return lines;
      }
    } else {
      curr = test;
    }
  }
  if (curr) lines.push(curr);
  return lines;
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
  align: CanvasTextAlign = 'left'
): number {
  const prevAlign = ctx.textAlign;
  ctx.textAlign = align;
  const lines = wrapTextLines(ctx, text, maxWidth, maxLines);
  let cy = y;
  for (const line of lines) {
    ctx.fillText(line, x, cy, maxWidth);
    cy += lineHeight;
  }
  ctx.textAlign = prevAlign;
  return cy;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}

function drawContainImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const scale = Math.min(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh), dw, dh);
}

function drawPaperSurface(b: RenderBundle, borderColor: string, borderWidth = 2) {
  const { ctx, W, H, edition } = b;
  ctx.fillStyle = edition.theme.paperBg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(24, 24, 27, 0.022)';
  for (let i = 0; i < 600; i++) {
    ctx.fillRect((i * 197) % W, (i * 313) % H, 2, 2);
  }
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = borderWidth;
  ctx.strokeRect(12, 12, W - 24, H - 24);
}

function drawPortraitBox(
  b: RenderBundle,
  x: number,
  y: number,
  w: number,
  h: number,
  gradStops: [string, string, string],
  captionBg: string,
  captionText: string
) {
  const { ctx, playerImg, portrait, displayName, edition } = b;
  const capH = 54;

  const bg = ctx.createLinearGradient(x, y, x + w, y + h);
  bg.addColorStop(0, gradStops[0]);
  bg.addColorStop(0.55, gradStops[1]);
  bg.addColorStop(1, gradStops[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  if (playerImg) {
    if (portrait.isCustomPhoto) {
      drawCoverImage(ctx, playerImg, x, y, w, h - capH);
    } else {
      drawContainImage(ctx, playerImg, x + 12, y + 14, w - 24, h - capH - 18);
    }
  } else {
    ctx.fillStyle = '#FFC93C';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + (h - capH) / 2, Math.min(w, h - capH) * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181B';
    ctx.font = '900 64px "Noto Sans Bengali", "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(displayName.slice(0, 2).toUpperCase(), x + w / 2, y + (h - capH) / 2 + 22);
  }

  ctx.fillStyle = captionBg;
  ctx.fillRect(x, y + h - capH, w, capH);
  ctx.fillStyle = captionText;
  ctx.font = '700 13px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.photoCaption, x + 12, y + h - 32, w - 24, 18, 2);
}

function drawScorecard(
  b: RenderBundle,
  x: number,
  y: number,
  w: number,
  h: number,
  headerBg: string,
  headerText = '#18181B',
  boxBg = '#18181B'
) {
  const { ctx, level, sessionXpEarned, sessionPointsDelta, playerProfile, edition } = b;
  ctx.fillStyle = boxBg;
  ctx.fillRect(x, y, w, h);

  ctx.fillStyle = headerBg;
  ctx.fillRect(x, y, w, 34);
  ctx.fillStyle = headerText;
  ctx.font = '800 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('OFFICIAL SCORECARD', x + w / 2, y + 22);

  const rows: Array<[string, string, string]> = [
    ['LEVEL', `LV.${level}`, '#FFC93C'],
    ['SESSION XP', `+${sessionXpEarned} XP`, '#2EC4B6'],
    [
      'SESSION PTS',
      sessionPointsDelta >= 0 ? `+${sessionPointsDelta} PTS` : `${sessionPointsDelta} PTS`,
      sessionPointsDelta >= 0 ? '#B8EA14' : '#FF5A36',
    ],
    ['TOTAL PTS', `${playerProfile.progress.points ?? 0} PTS`, '#FFFFFF'],
    ['EDITION', `#${toBanglaDigits(edition.editionNumber)}`, '#A1A1AA'],
  ];

  const step = Math.min(34, (h - 50) / rows.length);
  rows.forEach(([label, val, color], rIdx) => {
    const ry = y + 60 + rIdx * step;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(label, x + 12, ry);

    ctx.textAlign = 'right';
    ctx.fillStyle = color;
    ctx.font = '800 14px "JetBrains Mono", monospace';
    ctx.fillText(val, x + w - 12, ry);
  });
}

function drawFooter(b: RenderBundle, ruleColor: string) {
  const { ctx, W, H, PAD, edition } = b;
  ctx.strokeStyle = ruleColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, H - 54);
  ctx.lineTo(W - PAD, H - 54);
  ctx.stroke();

  ctx.fillStyle = '#52525B';
  ctx.font = '700 12.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    `${edition.mastheadName} · V&C.EXE AGENCY PRESS · ${edition.website.toUpperCase()}`,
    PAD,
    H - 28
  );

  ctx.textAlign = 'right';
  ctx.fillText(edition.dateLineBn, W - PAD, H - 28);
}

function drawVerticalSideStory(
  ctx: CanvasRenderingContext2D,
  story: NewspaperSideStory,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  accent: string,
  thumbH = 98
): number {
  ctx.textAlign = 'left';
  ctx.fillStyle = accent;
  ctx.font = '800 12.5px "Noto Sans Bengali", sans-serif';
  ctx.fillText(story.section, x, y + 12, w);

  ctx.fillStyle = '#18181B';
  ctx.font = '800 17px "Noto Sans Bengali", sans-serif';
  const afterHeadY = drawWrappedText(ctx, story.headline, x, y + 34, w, 22, 2);

  const thumbY = afterHeadY + 5;
  ctx.fillStyle = story.character.surfaceTint;
  ctx.fillRect(x, thumbY, w, thumbH);
  ctx.strokeStyle = '#D4D0C4';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, thumbY, w, thumbH);
  if (img) drawContainImage(ctx, img, x + 16, thumbY + 4, w - 32, thumbH - 4);

  ctx.fillStyle = '#3F3F46';
  ctx.font = '500 13px "Noto Sans Bengali", sans-serif';
  const afterExY = drawWrappedText(ctx, story.excerpt, x, thumbY + thumbH + 18, w, 18, 3);

  ctx.fillStyle = '#71717A';
  ctx.font = '700 11px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(story.page, x + w, afterExY + 5);
  return afterExY + 20;
}

/* ============================================================================
 * 1. বাংলাদেশ পেন্ডিং — Classic National Broadsheet (Right Sidebar)
 * ============================================================================ */
function renderBangladeshPending(b: RenderBundle) {
  const { ctx, W, PAD, edition, promoImgs, sideImgs, mascotImg } = b;
  drawPaperSurface(b, '#D4D0C4');

  // Centered Crimson & Ink Masthead
  ctx.textBaseline = 'alphabetic';
  ctx.font = '900 100px "Noto Sans Bengali", "Space Grotesk", sans-serif';
  const lw = ctx.measureText(edition.mastheadLeft).width;
  const rw = ctx.measureText(edition.mastheadRight).width;
  const gap = 24;
  const sx = (W - (lw + gap + rw)) / 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#C81E35';
  ctx.fillText(edition.mastheadLeft, sx, 114);
  ctx.fillStyle = '#18181B';
  ctx.fillText(edition.mastheadRight, sx + lw + gap, 114);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#52525B';
  ctx.font = '700 15px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.mastheadTagline, W / 2, 144);

  // Double metadata rules
  ctx.strokeStyle = '#3F3F46';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, 158);
  ctx.lineTo(W - PAD, 158);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PAD, 163);
  ctx.lineTo(W - PAD, 163);
  ctx.moveTo(PAD, 200);
  ctx.lineTo(W - PAD, 200);
  ctx.stroke();

  ctx.font = '700 15px "Noto Sans Bengali", sans-serif';
  ctx.fillStyle = '#18181B';
  ctx.textAlign = 'left';
  ctx.fillText(edition.dateLineBn, PAD, 187);
  ctx.fillStyle = '#52525B';
  ctx.fillText(edition.priceLine, PAD + 310, 187);
  ctx.font = '800 15px "JetBrains Mono", monospace';
  ctx.fillStyle = '#C81E35';
  ctx.textAlign = 'center';
  ctx.fillText(edition.website, W / 2 + 160, 187);
  ctx.font = '600 14px "Noto Sans Bengali", sans-serif';
  ctx.fillStyle = '#52525B';
  ctx.textAlign = 'right';
  ctx.fillText(edition.pagesLabel, W - PAD, 187);

  // Top 3 color-block promos
  const promoY = 216;
  const promoH = 144;
  const promoW = (W - PAD * 2 - 28) / 3;
  edition.topPromos.forEach((promo, idx) => {
    const px = PAD + idx * (promoW + 14);
    ctx.fillStyle = promo.bg;
    ctx.fillRect(px, promoY, promoW, promoH);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(px + promoW - 118, promoY, 118, promoH);
    if (promoImgs[idx]) drawContainImage(ctx, promoImgs[idx]!, px + promoW - 120, promoY + 8, 118, promoH - 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 19px "Noto Sans Bengali", sans-serif';
    drawWrappedText(ctx, promo.headline, px + 14, promoY + 34, promoW - 134, 25, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '700 12px "Noto Sans Bengali", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${promo.section} · ${promo.page}`, px + 14, promoY + promoH - 14);
  });

  // Full-width Giant Headline
  const mainY = 378;
  ctx.fillStyle = '#C81E35';
  ctx.fillRect(PAD, mainY, W - PAD * 2, 9);
  ctx.fillRect(PAD, mainY + 18, 146, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 15px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(edition.breakingTag, PAD + 12, mainY + 38);

  ctx.fillStyle = '#18181B';
  ctx.font = '900 52px "Noto Sans Bengali", "Space Grotesk", sans-serif';
  const afterH = drawWrappedText(ctx, edition.mainHeadline, PAD, mainY + 102, W - PAD * 2, 62, 2);
  ctx.fillStyle = '#3F3F46';
  ctx.font = '600 20px "Noto Sans Bengali", sans-serif';
  const afterSub = drawWrappedText(ctx, edition.mainSubhead, PAD, afterH + 8, W - PAD * 2, 28, 2);
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, afterSub + 8);
  ctx.lineTo(W - PAD, afterSub + 8);
  ctx.stroke();

  // Body: Left 9 cols (818px) | Right Sidebar (266px)
  const bodyTop = afterSub + 24;
  const mainW = 818;
  const sideX = PAD + mainW + 20;
  const sideW = W - PAD - sideX;
  const photoW = 352;
  const photoH = 415;
  const photoX = PAD + mainW - photoW;

  drawPortraitBox(b, photoX, bodyTop, photoW, photoH, ['#4C1D95', '#3F3F46', '#18181B'], 'rgba(24,24,27,0.94)', '#FFC93C');

  const textW = photoX - PAD - 22;
  const colW = (textW - 18) / 2;
  ctx.fillStyle = '#18181B';
  ctx.font = '700 15.5px "Noto Sans Bengali", sans-serif';
  let c1Y = drawWrappedText(ctx, edition.leadParagraph, PAD, bodyTop + 16, colW, 22, 8);
  c1Y += 8;
  ctx.fillStyle = '#C81E35';
  ctx.font = '800 12.5px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(edition.byline, PAD, c1Y, colW);
  c1Y += 24;
  ctx.font = '800 16px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.columnOneTitle, PAD, c1Y, colW);
  ctx.fillStyle = '#27272A';
  ctx.font = '500 14.5px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.columnOneBody, PAD, c1Y + 24, colW, 21, 13);

  const col2X = PAD + colW + 18;
  ctx.fillStyle = '#18181B';
  ctx.font = '800 16px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.columnTwoTitle, col2X, bodyTop + 16, colW);
  ctx.fillStyle = '#27272A';
  ctx.font = '500 14.5px "Noto Sans Bengali", sans-serif';
  let c2Y = drawWrappedText(ctx, edition.columnTwoBody, col2X, bodyTop + 40, colW, 21, 12);
  c2Y += 12;
  ctx.fillStyle = '#FFF3CC';
  ctx.fillRect(col2X, c2Y, colW, 102);
  ctx.fillStyle = '#C81E35';
  ctx.fillRect(col2X, c2Y, 5, 102);
  ctx.fillStyle = '#18181B';
  ctx.font = '700 14.5px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.columnThreeQuote, col2X + 14, c2Y + 26, colW - 20, 22, 4);

  ctx.fillStyle = '#27272A';
  ctx.font = '500 14.5px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.columnThreeBody, photoX, bodyTop + photoH + 22, photoW, 22, 8);

  // Right sidebar separator & 3 stories
  ctx.strokeStyle = '#D4D0C4';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(sideX - 10, bodyTop);
  ctx.lineTo(sideX - 10, 1620);
  ctx.stroke();

  let sy = bodyTop;
  edition.sideStories.forEach((story, idx) => {
    if (idx > 0) {
      ctx.fillStyle = idx === 2 ? '#EA9A3C' : '#268B9E';
      ctx.fillRect(sideX, sy, sideW, 5);
      sy += 16;
    }
    sy = drawVerticalSideStory(ctx, story, sideImgs[idx], sideX, sy, sideW, idx === 2 ? '#C26D18' : '#268B9E', 98);
  });

  // Bottom Scorecard + Mascot + Editorial
  const botY = 1378;
  ctx.fillStyle = '#5EB9C7';
  ctx.fillRect(PAD, botY, mainW, 7);
  drawScorecard(b, PAD, botY + 20, 248, 224, '#FFC93C');

  const midX = PAD + 268;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#268B9E';
  ctx.font = '800 13px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.bottomSection, midX, botY + 34);
  ctx.fillStyle = '#18181B';
  ctx.font = '800 22px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.bottomHeadline, midX, botY + 64, 184, 28, 4);
  if (mascotImg) drawContainImage(ctx, mascotImg, midX + 172, botY + 40, 125, 195);

  const edX = midX + 308;
  ctx.fillStyle = '#C81E35';
  ctx.font = '800 14px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.bottomEditorialTitle, edX, botY + 34);
  ctx.fillStyle = '#27272A';
  ctx.font = '500 14.5px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.bottomEditorialBody, edX, botY + 60, PAD + mainW - edX, 22, 8);

  drawFooter(b, '#18181B');
}

/* ============================================================================
 * 2. দৈনিক ফাঁক — Bold Red-Top Tabloid (Dark Splash + Left Photo + 3-Col Middle Strip)
 * ============================================================================ */
function renderDoinikFaak(b: RenderBundle) {
  const { ctx, W, PAD, edition, promoImgs, sideImgs, mascotImg } = b;
  drawPaperSurface(b, '#111827', 3);

  // Full-width Crimson Slab Masthead
  ctx.fillStyle = '#B91C1C';
  ctx.fillRect(PAD, 36, W - PAD * 2, 134);
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 4;
  ctx.strokeRect(PAD, 36, W - PAD * 2, 134);

  // Left & Right Ear Boxes inside Red Slab
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(PAD + 18, 58, 178, 86);
  ctx.fillRect(W - PAD - 196, 58, 178, 86);
  ctx.strokeStyle = '#FFC93C';
  ctx.lineWidth = 2;
  ctx.strokeRect(PAD + 18, 58, 178, 86);
  ctx.strokeRect(W - PAD - 196, 58, 178, 86);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFC93C';
  ctx.font = '800 13px "JetBrains Mono", monospace';
  ctx.fillText('TABLOID EDITION', PAD + 107, 92);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 16px "Noto Sans Bengali", sans-serif';
  ctx.fillText(`সংখ্যা #${toBanglaDigits(edition.editionNumber)}`, PAD + 107, 122);

  ctx.fillStyle = '#FFC93C';
  ctx.font = '800 16px "Noto Sans Bengali", sans-serif';
  ctx.fillText('৫:১৫ স্পেশাল', W - PAD - 107, 94);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.fillText(edition.website, W - PAD - 107, 122);

  // Centered White + Gold Tabloid Title
  ctx.font = '900 94px "Noto Sans Bengali", "Space Grotesk", sans-serif';
  const lw = ctx.measureText(edition.mastheadLeft).width;
  const rw = ctx.measureText(edition.mastheadRight).width;
  const sx = (W - (lw + 22 + rw)) / 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#111827';
  ctx.fillText(edition.mastheadLeft, sx + 4, 124);
  ctx.fillText(edition.mastheadRight, sx + lw + 26, 124);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(edition.mastheadLeft, sx, 120);
  ctx.fillStyle = '#FFC93C';
  ctx.fillText(edition.mastheadRight, sx + lw + 22, 120);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '700 14px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.mastheadTagline, W / 2, 155);

  // Dark Ticker Metadata Bar
  ctx.fillStyle = '#111827';
  ctx.fillRect(PAD, 180, W - PAD * 2, 34);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 14px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(edition.dateLineBn, PAD + 14, 202);
  ctx.fillStyle = '#FFC93C';
  ctx.textAlign = 'center';
  ctx.fillText(edition.priceLine, W / 2, 202);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'right';
  ctx.fillText(edition.pagesLabel, W - PAD - 14, 202);

  // DARK HEADLINE SPLASH BANNER
  const splashY = 228;
  const splashH = 240;
  ctx.fillStyle = '#111827';
  ctx.fillRect(PAD, splashY, W - PAD * 2, splashH);
  ctx.fillStyle = '#FFC93C';
  ctx.fillRect(PAD, splashY, 12, splashH);

  ctx.fillRect(PAD + 28, splashY + 20, 165, 28);
  ctx.fillStyle = '#111827';
  ctx.font = '900 14px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`★ ${edition.breakingTag}`, PAD + 40, splashY + 40);

  ctx.fillStyle = '#F87171';
  ctx.font = '700 14px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.byline, PAD + 210, splashY + 40);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 48px "Noto Sans Bengali", "Space Grotesk", sans-serif';
  const afterH = drawWrappedText(ctx, edition.mainHeadline, PAD + 28, splashY + 104, W - PAD * 2 - 52, 58, 2);
  ctx.fillStyle = '#FDE68A';
  ctx.font = '700 19px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.mainSubhead, PAD + 28, afterH + 8, W - PAD * 2 - 52, 26, 2);

  // HERO SPLIT: LEFT GIANT PHOTO (440px) | RIGHT STORY + SCORECARD (640px)
  const heroY = splashY + splashH + 22;
  const photoW = 440;
  const photoH = 520;
  drawPortraitBox(b, PAD, heroY, photoW, photoH, ['#7F1D1D', '#27272A', '#111827'], '#B91C1C', '#FFFFFF');

  const rightX = PAD + photoW + 24;
  const rightW = W - PAD - rightX;
  ctx.fillStyle = '#111827';
  ctx.font = '800 18px "Noto Sans Bengali", sans-serif';
  const afterLead = drawWrappedText(ctx, edition.leadParagraph, rightX, heroY + 20, rightW, 26, 4);
  ctx.fillStyle = '#B91C1C';
  ctx.fillRect(rightX, afterLead + 4, rightW, 3);

  const colW = (rightW - 22) / 2;
  const textTop = afterLead + 28;
  ctx.fillStyle = '#B91C1C';
  ctx.font = '900 16px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(edition.columnOneTitle, rightX, textTop, colW);
  ctx.fillStyle = '#27272A';
  ctx.font = '500 14.5px "Noto Sans Bengali", sans-serif';
  const qTop = drawWrappedText(ctx, edition.columnOneBody, rightX, textTop + 24, colW, 21, 7) + 10;
  ctx.fillStyle = '#FEE2E2';
  ctx.fillRect(rightX, qTop, colW, 88);
  ctx.strokeStyle = '#B91C1C';
  ctx.lineWidth = 2;
  ctx.strokeRect(rightX, qTop, colW, 88);
  ctx.fillStyle = '#7F1D1D';
  ctx.font = '800 14px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.columnThreeQuote, rightX + 10, qTop + 24, colW - 20, 21, 3);

  const c2X = rightX + colW + 22;
  ctx.fillStyle = '#111827';
  ctx.font = '900 16px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.columnTwoTitle, c2X, textTop, colW);
  ctx.fillStyle = '#27272A';
  ctx.font = '500 14.5px "Noto Sans Bengali", sans-serif';
  const c2Mid = drawWrappedText(ctx, edition.columnTwoBody, c2X, textTop + 24, colW, 21, 6);
  drawWrappedText(ctx, edition.columnThreeBody, c2X, c2Mid + 12, colW, 21, 5);

  // Inline Scorecard + Mascot Editorial inside Right Hero bottom
  const scY = heroY + 332;
  const scW = Math.floor(rightW * 0.48);
  drawScorecard(b, rightX, scY, scW, 188, '#B91C1C', '#FFFFFF', '#111827');

  const mBoxX = rightX + scW + 16;
  const mBoxW = rightW - scW - 16;
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(mBoxX, scY, mBoxW, 188);
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2;
  ctx.strokeRect(mBoxX, scY, mBoxW, 188);
  ctx.fillStyle = '#111827';
  ctx.fillRect(mBoxX + 12, scY + 12, 110, 22);
  ctx.fillStyle = '#FFC93C';
  ctx.font = '800 12px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.bottomSection, mBoxX + 20, scY + 28);
  ctx.fillStyle = '#111827';
  ctx.font = '800 16px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.bottomHeadline, mBoxX + 12, scY + 56, mBoxW - 115, 22, 4);
  if (mascotImg) drawContainImage(ctx, mascotImg, mBoxX + mBoxW - 108, scY + 42, 102, 142);

  // HORIZONTAL 3-COLUMN TABLOID STORY STRIP
  const stripY = heroY + photoH + 26;
  ctx.fillStyle = '#111827';
  ctx.fillRect(PAD, stripY, W - PAD * 2, 6);
  const cardW = (W - PAD * 2 - 32) / 3;
  const cardY = stripY + 18;
  const cardH = 384;
  edition.sideStories.forEach((story, idx) => {
    const cx = PAD + idx * (cardW + 16);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx, cardY, cardW, cardH);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, cardY, cardW, cardH);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#B91C1C';
    ctx.font = '800 13px "Noto Sans Bengali", sans-serif';
    ctx.fillText(story.section, cx + 14, cardY + 24);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#71717A';
    ctx.fillText(story.page, cx + cardW - 14, cardY + 24);

    ctx.fillStyle = '#111827';
    ctx.font = '900 20px "Noto Sans Bengali", sans-serif';
    const afterSH = drawWrappedText(ctx, story.headline, cx + 14, cardY + 54, cardW - 28, 26, 2);
    ctx.fillStyle = '#3F3F46';
    ctx.font = '500 14px "Noto Sans Bengali", sans-serif';
    drawWrappedText(ctx, story.excerpt, cx + 14, afterSH + 6, cardW - 28, 20, 4);

    const thY = cardY + cardH - 148;
    ctx.fillStyle = story.character.surfaceTint;
    ctx.fillRect(cx + 14, thY, cardW - 28, 134);
    if (sideImgs[idx]) drawContainImage(ctx, sideImgs[idx]!, cx + 28, thY + 6, cardW - 56, 126);
  });

  // Bottom 3-Column Tabloid Ticker
  const tickY = cardY + cardH + 18;
  const tickH = 128;
  edition.topPromos.forEach((promo, idx) => {
    const tx = PAD + idx * (cardW + 16);
    ctx.fillStyle = promo.bg;
    ctx.fillRect(tx, tickY, cardW, tickH);
    if (promoImgs[idx]) drawContainImage(ctx, promoImgs[idx]!, tx + 10, tickY + 12, 92, 108);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '700 12px "Noto Sans Bengali", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${promo.section} · ${promo.page}`, tx + 112, tickY + 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 17px "Noto Sans Bengali", sans-serif';
    drawWrappedText(ctx, promo.headline, tx + 112, tickY + 56, cardW - 124, 23, 3);
  });

  drawFooter(b, '#B91C1C');
}

/* ============================================================================
 * 3. কাজের কণ্ঠ — Heritage Royal Green Broadsheet (Twin Ears + LEFT Sidebar!)
 * ============================================================================ */
function renderKajerKontho(b: RenderBundle) {
  const { ctx, W, PAD, edition, promoImgs, sideImgs, mascotImg } = b;
  drawPaperSurface(b, '#0F5132', 3);

  // Twin Ear Promo Boxes + Center Royal Emerald & Gold Masthead
  const earW = 260;
  const earH = 112;
  ctx.fillStyle = '#ECFDF5';
  ctx.fillRect(PAD, 38, earW, earH);
  ctx.strokeStyle = '#0F5132';
  ctx.lineWidth = 2;
  ctx.strokeRect(PAD, 38, earW, earH);
  ctx.fillStyle = '#0F5132';
  ctx.font = '800 12px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(edition.topPromos[0].section, PAD + 10, 58);
  ctx.fillStyle = '#18181B';
  ctx.font = '700 13px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.topPromos[0].headline, PAD + 10, 78, earW - 88, 18, 3);
  if (promoImgs[0]) drawContainImage(ctx, promoImgs[0], PAD + earW - 76, 44, 70, 100);

  const rEarX = W - PAD - earW;
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(rEarX, 38, earW, earH);
  ctx.strokeStyle = '#B45309';
  ctx.strokeRect(rEarX, 38, earW, earH);
  ctx.fillStyle = '#B45309';
  ctx.font = '800 12px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.topPromos[1].section, rEarX + 10, 58);
  ctx.fillStyle = '#18181B';
  ctx.font = '700 13px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.topPromos[1].headline, rEarX + 10, 78, earW - 88, 18, 3);
  if (promoImgs[1]) drawContainImage(ctx, promoImgs[1], rEarX + earW - 76, 44, 70, 100);

  ctx.font = '900 84px "Noto Sans Bengali", "Space Grotesk", sans-serif';
  const lw = ctx.measureText(edition.mastheadLeft).width;
  const rw = ctx.measureText(edition.mastheadRight).width;
  const sx = (W - (lw + 18 + rw)) / 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0F5132';
  ctx.fillText(edition.mastheadLeft, sx, 110);
  ctx.fillStyle = '#B45309';
  ctx.fillText(edition.mastheadRight, sx + lw + 18, 110);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0F5132';
  ctx.font = '700 14px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.mastheadTagline, W / 2, 144);

  // Gold-ruled metadata bar
  ctx.fillStyle = '#0F5132';
  ctx.fillRect(PAD, 164, W - PAD * 2, 4);
  ctx.fillStyle = '#B45309';
  ctx.fillRect(PAD, 202, W - PAD * 2, 2);

  ctx.font = '700 14.5px "Noto Sans Bengali", sans-serif';
  ctx.fillStyle = '#0F5132';
  ctx.textAlign = 'left';
  ctx.fillText(edition.dateLineBn, PAD, 190);
  ctx.fillStyle = '#52525B';
  ctx.fillText(edition.priceLine, PAD + 315, 190);
  ctx.font = '800 14.5px "JetBrains Mono", monospace';
  ctx.fillStyle = '#B45309';
  ctx.textAlign = 'center';
  ctx.fillText(edition.website, W / 2 + 160, 190);
  ctx.font = '700 14px "Noto Sans Bengali", sans-serif';
  ctx.fillStyle = '#0F5132';
  ctx.textAlign = 'right';
  ctx.fillText(edition.pagesLabel, W - PAD, 190);

  // LEFT SIDEBAR (270px) | RIGHT GRAND SPREAD (812px)
  const bodyTop = 224;
  const leftW = 272;
  const rightX = PAD + leftW + 22;
  const rightW = W - PAD - rightX;

  ctx.fillStyle = '#0F5132';
  ctx.fillRect(PAD, bodyTop, leftW, 32);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 14px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('এজেন্সি সংবাদ সংক্ষেপ', PAD + leftW / 2, bodyTop + 21);

  let sy = bodyTop + 46;
  edition.sideStories.forEach((story, idx) => {
    if (idx > 0) {
      ctx.fillStyle = '#0F5132';
      ctx.fillRect(PAD, sy, leftW, 3);
      sy += 16;
    }
    sy = drawVerticalSideStory(ctx, story, sideImgs[idx], PAD, sy, leftW, '#B45309', 112);
  });

  // Vertical divider
  ctx.strokeStyle = '#CFC8B8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(rightX - 11, bodyTop);
  ctx.lineTo(rightX - 11, 1620);
  ctx.stroke();

  // RIGHT GRAND SPREAD: Headline Banner
  ctx.fillStyle = '#0F5132';
  ctx.fillRect(rightX, bodyTop, 140, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 14px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(edition.breakingTag, rightX + 12, bodyTop + 19);
  ctx.fillStyle = '#B45309';
  ctx.font = '700 14px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.byline, rightX + 156, bodyTop + 19);

  ctx.fillStyle = '#18181B';
  ctx.font = '900 48px "Noto Sans Bengali", "Space Grotesk", sans-serif';
  const afterH = drawWrappedText(ctx, edition.mainHeadline, rightX, bodyTop + 82, rightW, 58, 3);
  ctx.fillStyle = '#3F3F46';
  ctx.font = '600 19px "Noto Sans Bengali", sans-serif';
  const afterSub = drawWrappedText(ctx, edition.mainSubhead, rightX, afterH + 8, rightW, 27, 2);
  ctx.fillStyle = '#0F5132';
  ctx.fillRect(rightX, afterSub + 8, rightW, 3);

  // Photo on LEFT of right-spread | Lead, Quote & 2 cols on RIGHT
  const spreadY = afterSub + 28;
  const photoW = 350;
  const photoH = 440;
  drawPortraitBox(b, rightX, spreadY, photoW, photoH, ['#065F46', '#1E3A5F', '#18181B'], '#0F5132', '#FEF3C7');

  const textX = rightX + photoW + 22;
  const textW = W - PAD - textX;
  ctx.fillStyle = '#18181B';
  ctx.font = '700 17px "Noto Sans Bengali", sans-serif';
  const afterLead = drawWrappedText(ctx, edition.leadParagraph, textX, spreadY + 18, textW, 25, 6);

  const qY = afterLead + 14;
  ctx.fillStyle = '#ECFDF5';
  ctx.fillRect(textX, qY, textW, 92);
  ctx.fillStyle = '#0F5132';
  ctx.fillRect(textX, qY, 6, 92);
  ctx.fillStyle = '#064E3B';
  ctx.font = '800 16px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.columnThreeQuote, textX + 16, qY + 30, textW - 26, 24, 3);

  ctx.fillStyle = '#0F5132';
  ctx.font = '800 16px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.columnOneTitle, textX, qY + 120);
  ctx.fillStyle = '#27272A';
  ctx.font = '500 15px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.columnOneBody, textX, qY + 144, textW, 22, 8);

  // Two balanced lower text columns below photo & story
  const lowerY = spreadY + photoH + 26;
  const halfW = (rightW - 24) / 2;
  ctx.fillStyle = '#B45309';
  ctx.font = '800 17px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.columnTwoTitle, rightX, lowerY);
  ctx.fillStyle = '#27272A';
  ctx.font = '500 15px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.columnTwoBody, rightX, lowerY + 26, halfW, 23, 8);

  ctx.fillStyle = '#0F5132';
  ctx.font = '800 17px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.bottomEditorialTitle, rightX + halfW + 24, lowerY);
  ctx.fillStyle = '#27272A';
  ctx.font = '500 15px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.columnThreeBody, rightX + halfW + 24, lowerY + 26, halfW, 23, 8);

  // Bottom Gold-Ruled Trio: Scorecard | 3rd Promo Card | Mascot Box
  const botY = 1368;
  ctx.fillStyle = '#B45309';
  ctx.fillRect(rightX, botY, rightW, 6);
  const bW = (rightW - 28) / 3;
  drawScorecard(b, rightX, botY + 20, bW, 232, '#0F5132', '#FFFFFF', '#1C1917');

  const p3X = rightX + bW + 14;
  ctx.fillStyle = '#1E3A5F';
  ctx.fillRect(p3X, botY + 20, bW, 232);
  ctx.fillStyle = '#FDE68A';
  ctx.font = '800 12px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${edition.topPromos[2].section} · ${edition.topPromos[2].page}`, p3X + 12, botY + 44);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 17px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.topPromos[2].headline, p3X + 12, botY + 72, bW - 24, 24, 3);
  if (promoImgs[2]) drawContainImage(ctx, promoImgs[2], p3X + bW - 110, botY + 135, 100, 112);

  const mbX = p3X + bW + 14;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(mbX, botY + 20, bW, 232);
  ctx.strokeStyle = '#CFC8B8';
  ctx.strokeRect(mbX, botY + 20, bW, 232);
  ctx.fillStyle = '#0F5132';
  ctx.font = '800 12px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.bottomSection, mbX + 12, botY + 42);
  ctx.fillStyle = '#18181B';
  ctx.font = '800 16px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.bottomHeadline, mbX + 12, botY + 66, bW - 24, 22, 3);
  if (mascotImg) drawContainImage(ctx, mascotImg, mbX + bW - 96, botY + 138, 90, 110);
  ctx.fillStyle = '#3F3F46';
  ctx.font = '500 12.5px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.bottomEditorialBody, mbX + 12, botY + 146, bW - 108, 18, 5);

  drawFooter(b, '#0F5132');
}

/* ============================================================================
 * 4. ক্রিয়েটিভ সমাচার — Modern Editorial Magazine Grid (Indigo/Coral/Acid Lime)
 * ============================================================================ */
function renderCreativeSomachar(b: RenderBundle) {
  const { ctx, W, PAD, edition, sideImgs, mascotImg } = b;
  drawPaperSurface(b, '#E4E4E7', 2);

  // Asymmetric Left-Aligned Indigo & Coral Masthead
  ctx.fillStyle = '#B8EA14';
  ctx.fillRect(PAD, 36, 235, 24);
  ctx.fillStyle = '#18181B';
  ctx.font = '900 12px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`CREATIVE EDITION · #${toBanglaDigits(edition.editionNumber)}`, PAD + 10, 52);

  ctx.font = '900 84px "Noto Sans Bengali", "Space Grotesk", sans-serif';
  const lw = ctx.measureText(edition.mastheadLeft).width;
  ctx.fillStyle = '#312E81';
  ctx.fillText(edition.mastheadLeft, PAD, 134);
  ctx.fillStyle = '#E11D48';
  ctx.fillText(edition.mastheadRight, PAD + lw + 18, 134);

  // Right stacked metadata
  ctx.textAlign = 'right';
  ctx.fillStyle = '#312E81';
  ctx.font = '800 14px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.mastheadTagline, W - PAD, 76);
  ctx.fillStyle = '#52525B';
  ctx.font = '700 14px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.dateLineBn, W - PAD, 102);
  ctx.fillStyle = '#E11D48';
  ctx.font = '800 13px "JetBrains Mono", monospace';
  ctx.fillText(`${edition.website} · ${edition.pagesLabel}`, W - PAD, 128);

  ctx.fillStyle = '#312E81';
  ctx.fillRect(PAD, 152, W - PAD * 2, 6);

  // ASYMMETRIC MAGAZINE HERO: Left Headline & Lead (615px) | Right Tall Portrait (460px)
  const heroY = 180;
  const photoW = 445;
  const photoH = 490;
  const leftW = W - PAD * 2 - photoW - 28;

  ctx.fillStyle = '#E11D48';
  ctx.fillRect(PAD, heroY, 138, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 14px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(edition.breakingTag, PAD + 12, heroY + 19);
  ctx.fillStyle = '#312E81';
  ctx.font = '700 13.5px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.byline, PAD + 154, heroY + 19);

  ctx.fillStyle = '#18181B';
  ctx.font = '900 46px "Noto Sans Bengali", "Space Grotesk", sans-serif';
  const afterH = drawWrappedText(ctx, edition.mainHeadline, PAD, heroY + 84, leftW, 56, 3);
  ctx.fillStyle = '#4338CA';
  ctx.font = '700 19px "Noto Sans Bengali", sans-serif';
  const afterSub = drawWrappedText(ctx, edition.mainSubhead, PAD, afterH + 10, leftW, 27, 3);

  const leadBoxY = Math.max(afterSub + 16, heroY + 328);
  const leadBoxH = heroY + photoH - leadBoxY;
  ctx.fillStyle = '#EEF2FF';
  ctx.fillRect(PAD, leadBoxY, leftW, leadBoxH);
  ctx.fillStyle = '#312E81';
  ctx.fillRect(PAD, leadBoxY, 6, leadBoxH);
  ctx.fillStyle = '#18181B';
  ctx.font = '700 15.5px "Noto Sans Bengali", sans-serif';
  const afterL = drawWrappedText(ctx, edition.leadParagraph, PAD + 18, leadBoxY + 28, leftW - 30, 23, 4);
  ctx.fillStyle = '#E11D48';
  ctx.font = '800 15px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.columnThreeQuote, PAD + 18, afterL + 8, leftW - 30, 22, 2);

  drawPortraitBox(b, W - PAD - photoW, heroY, photoW, photoH, ['#312E81', '#4C1D95', '#1E1B4B'], '#312E81', '#D9F99D');

  // 3-COLUMN EQUAL EDITORIAL GRID
  const gridY = heroY + photoH + 28;
  ctx.fillStyle = '#E4E4E7';
  ctx.fillRect(PAD, gridY, W - PAD * 2, 2);
  const colW = (W - PAD * 2 - 48) / 3;
  const cols: Array<[string, string, string]> = [
    [edition.columnOneTitle, edition.columnOneBody, '#312E81'],
    [edition.columnTwoTitle, edition.columnTwoBody, '#E11D48'],
    [edition.bottomEditorialTitle, `${edition.columnThreeBody} ${edition.bottomEditorialBody}`, '#0D9488'],
  ];
  cols.forEach(([title, body, color], idx) => {
    const cx = PAD + idx * (colW + 24);
    if (idx > 0) {
      ctx.fillStyle = '#E4E4E7';
      ctx.fillRect(cx - 12, gridY + 14, 1, 275);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = color;
    ctx.font = '900 17px "Noto Sans Bengali", sans-serif';
    ctx.fillText(title, cx, gridY + 34, colW);
    ctx.fillStyle = '#27272A';
    ctx.font = '500 15px "Noto Sans Bengali", sans-serif';
    drawWrappedText(ctx, body, cx, gridY + 62, colW, 23, 10);
  });

  // BOTTOM SHOWCASE: Left 740px (3 Story Cards + 3 Promo Pills) | Right 340px (Indigo Scorecard + Mascot)
  const botY = gridY + 314;
  ctx.fillStyle = '#312E81';
  ctx.fillRect(PAD, botY, W - PAD * 2, 6);

  const leftAreaW = 736;
  const rightAreaX = PAD + leftAreaW + 24;
  const rightAreaW = W - PAD - rightAreaX;
  const sCardW = (leftAreaW - 24) / 3;
  const sCardY = botY + 22;
  const sCardH = 408;

  edition.sideStories.forEach((story, idx) => {
    const cx = PAD + idx * (sCardW + 12);
    ctx.fillStyle = '#FAFAFA';
    ctx.fillRect(cx, sCardY, sCardW, sCardH);
    ctx.strokeStyle = '#E4E4E7';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx, sCardY, sCardW, sCardH);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#E11D48';
    ctx.font = '800 12px "Noto Sans Bengali", sans-serif';
    ctx.fillText(story.section, cx + 12, sCardY + 24);
    ctx.fillStyle = '#18181B';
    ctx.font = '800 17px "Noto Sans Bengali", sans-serif';
    const ah = drawWrappedText(ctx, story.headline, cx + 12, sCardY + 48, sCardW - 24, 22, 3);
    ctx.fillStyle = '#52525B';
    ctx.font = '500 13.5px "Noto Sans Bengali", sans-serif';
    drawWrappedText(ctx, story.excerpt, cx + 12, ah + 8, sCardW - 24, 19, 5);

    if (sideImgs[idx]) drawContainImage(ctx, sideImgs[idx]!, cx + sCardW - 112, sCardY + sCardH - 122, 102, 114);
    ctx.fillStyle = '#71717A';
    ctx.font = '700 11.5px "Noto Sans Bengali", sans-serif';
    ctx.fillText(story.page, cx + 12, sCardY + sCardH - 14);
  });

  // 3 Sleek Promo Pills underneath cards
  const pillY = sCardY + sCardH + 14;
  const pillH = 140;
  edition.topPromos.forEach((promo, idx) => {
    const px = PAD + idx * (sCardW + 12);
    ctx.fillStyle = promo.bg;
    ctx.fillRect(px, pillY, sCardW, pillH);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '700 11.5px "Noto Sans Bengali", sans-serif';
    ctx.fillText(promo.section, px + 12, pillY + 24);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 15.5px "Noto Sans Bengali", sans-serif';
    drawWrappedText(ctx, promo.headline, px + 12, pillY + 48, sCardW - 24, 21, 4);
  });

  // Right: Indigo Scorecard + Coral Mascot Box
  drawScorecard(b, rightAreaX, sCardY, rightAreaW, 240, '#B8EA14', '#18181B', '#312E81');

  const mY = sCardY + 258;
  const mH = sCardH + 14 + pillH - 258;
  ctx.fillStyle = '#FFF1F2';
  ctx.fillRect(rightAreaX, mY, rightAreaW, mH);
  ctx.strokeStyle = '#E11D48';
  ctx.lineWidth = 3;
  ctx.strokeRect(rightAreaX, mY, rightAreaW, mH);
  ctx.fillStyle = '#E11D48';
  ctx.font = '800 13px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.bottomSection, rightAreaX + 14, mY + 28);
  ctx.fillStyle = '#18181B';
  ctx.font = '900 22px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.bottomHeadline, rightAreaX + 14, mY + 60, rightAreaW - 28, 28, 3);
  if (mascotImg) drawContainImage(ctx, mascotImg, rightAreaX + (rightAreaW - 150) / 2, mY + mH - 165, 150, 158);

  drawFooter(b, '#312E81');
}

/* ============================================================================
 * 5. বাংলার বকবক — Saffron Sunday Special (3-Zone Dual Sidebar + Center Spotlight!)
 * ============================================================================ */
function renderBanglarBokbok(b: RenderBundle) {
  const { ctx, W, PAD, edition, promoImgs, sideImgs, mascotImg } = b;
  drawPaperSurface(b, '#18181B', 4);

  // Double-framed Retro Sunday Masthead
  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(PAD, 34, W - PAD * 2, 146);
  ctx.strokeStyle = '#EA580C';
  ctx.lineWidth = 4;
  ctx.strokeRect(PAD, 34, W - PAD * 2, 146);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(PAD + 7, 41, W - PAD * 2 - 14, 132);

  // Top badge ribbon
  ctx.fillStyle = '#18181B';
  ctx.fillRect((W - 320) / 2, 48, 320, 24);
  ctx.fillStyle = '#FACC15';
  ctx.font = '800 12px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`★ সানডে রোস্ট স্পেশাল · সংখ্যা #${toBanglaDigits(edition.editionNumber)} ★`, W / 2, 64);

  ctx.font = '900 84px "Noto Sans Bengali", "Space Grotesk", sans-serif';
  const lw = ctx.measureText(edition.mastheadLeft).width;
  const rw = ctx.measureText(edition.mastheadRight).width;
  const sx = (W - (lw + 22 + rw)) / 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#18181B';
  ctx.fillText(edition.mastheadLeft, sx + 3, 144);
  ctx.fillStyle = '#EA580C';
  ctx.fillText(edition.mastheadLeft, sx, 141);
  ctx.fillStyle = '#18181B';
  ctx.fillText(edition.mastheadRight, sx + lw + 22, 141);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#9A3412';
  ctx.font = '800 14px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.mastheadTagline, W / 2, 168);

  // Saffron metadata ribbon
  ctx.fillStyle = '#FFEDD5';
  ctx.fillRect(PAD, 190, W - PAD * 2, 32);
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, 190);
  ctx.lineTo(W - PAD, 190);
  ctx.moveTo(PAD, 222);
  ctx.lineTo(W - PAD, 222);
  ctx.stroke();

  ctx.fillStyle = '#18181B';
  ctx.font = '700 14px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(edition.dateLineBn, PAD + 12, 211);
  ctx.fillStyle = '#EA580C';
  ctx.font = '800 14px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(edition.website, W / 2, 211);
  ctx.fillStyle = '#18181B';
  ctx.font = '700 14px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(edition.pagesLabel, W - PAD - 12, 211);

  // Comic-framed Centered Giant Headline Box
  const hlY = 238;
  const hlH = 212;
  ctx.fillStyle = '#EA580C';
  ctx.fillRect(PAD + 7, hlY + 7, W - PAD * 2, hlH);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(PAD, hlY, W - PAD * 2, hlH);
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 3;
  ctx.strokeRect(PAD, hlY, W - PAD * 2, hlH);

  ctx.fillStyle = '#FACC15';
  ctx.fillRect((W - 190) / 2, hlY + 14, 190, 26);
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 2;
  ctx.strokeRect((W - 190) / 2, hlY + 14, 190, 26);
  ctx.fillStyle = '#18181B';
  ctx.font = '900 13.5px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`⚡ ${edition.breakingTag} ⚡`, W / 2, hlY + 32);

  ctx.font = '900 44px "Noto Sans Bengali", "Space Grotesk", sans-serif';
  const afterH = drawWrappedText(ctx, edition.mainHeadline, W / 2, hlY + 90, W - PAD * 2 - 48, 54, 2, 'center');
  ctx.fillStyle = '#9A3412';
  ctx.font = '700 18px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.mainSubhead, W / 2, afterH + 8, W - PAD * 2 - 70, 25, 2, 'center');

  // 3-ZONE SPOTLIGHT: LEFT 275px | CENTER 514px | RIGHT 275px
  const zY = hlY + hlH + 28;
  const leftW = 275;
  const rightW = 275;
  const centerX = PAD + leftW + 20;
  const centerW = W - PAD * 2 - leftW - rightW - 40;
  const rightX = centerX + centerW + 20;

  // LEFT ZONE: 2 Stories + Scorecard
  let ly = zY;
  [0, 1].forEach((idx) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(PAD, ly, leftW, 380);
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 2;
    ctx.strokeRect(PAD, ly, leftW, 380);
    drawVerticalSideStory(ctx, edition.sideStories[idx], sideImgs[idx], PAD + 12, ly + 12, leftW - 24, '#EA580C', 110);
    ly += 396;
  });
  drawScorecard(b, PAD, ly + 8, leftW, 240, '#EA580C', '#FFFFFF', '#18181B');

  // CENTER ZONE: Giant Spotlight Portrait + 2 Story Columns
  const cPhotoH = 420;
  drawPortraitBox(b, centerX, zY, centerW, cPhotoH, ['#C2410C', '#451A03', '#18181B'], '#18181B', '#FACC15');

  const afterPhotoY = zY + cPhotoH + 24;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#EA580C';
  ctx.font = '800 13.5px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.byline, centerX, afterPhotoY);
  ctx.fillRect(centerX, afterPhotoY + 8, centerW, 3);

  ctx.fillStyle = '#18181B';
  ctx.font = '700 16px "Noto Sans Bengali", sans-serif';
  const afterLead = drawWrappedText(ctx, edition.leadParagraph, centerX, afterPhotoY + 34, centerW, 24, 5);

  const qY = afterLead + 14;
  ctx.fillStyle = '#FFEDD5';
  ctx.fillRect(centerX, qY, centerW, 74);
  ctx.strokeStyle = '#EA580C';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(centerX, qY, centerW, 74);
  ctx.fillStyle = '#9A3412';
  ctx.font = '900 16px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.columnThreeQuote, centerX + centerW / 2, qY + 32, centerW - 28, 24, 2, 'center');

  const cColsY = qY + 100;
  const cColW = (centerW - 20) / 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#EA580C';
  ctx.font = '900 16px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.columnOneTitle, centerX, cColsY, cColW);
  ctx.fillStyle = '#27272A';
  ctx.font = '500 14.5px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.columnOneBody, centerX, cColsY + 24, cColW, 22, 13);

  ctx.fillStyle = '#18181B';
  ctx.font = '900 16px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.columnTwoTitle, centerX + cColW + 20, cColsY, cColW);
  ctx.fillStyle = '#27272A';
  ctx.font = '500 14.5px "Noto Sans Bengali", sans-serif';
  const c2Mid = drawWrappedText(ctx, edition.columnTwoBody, centerX + cColW + 20, cColsY + 24, cColW, 22, 8);
  drawWrappedText(ctx, edition.columnThreeBody, centerX + cColW + 20, c2Mid + 10, cColW, 21, 5);

  // RIGHT ZONE: 3rd Story + 2 Promo Cards + Sunday Mascot Box
  let ry = zY;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(rightX, ry, rightW, 380);
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 2;
  ctx.strokeRect(rightX, ry, rightW, 380);
  drawVerticalSideStory(ctx, edition.sideStories[2], sideImgs[2], rightX + 12, ry + 12, rightW - 24, '#0284C7', 110);
  ry += 396;

  edition.topPromos.slice(0, 2).forEach((promo, idx) => {
    ctx.fillStyle = promo.bg;
    ctx.fillRect(rightX, ry, rightW, 134);
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 2;
    ctx.strokeRect(rightX, ry, rightW, 134);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '700 11.5px "Noto Sans Bengali", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(promo.section, rightX + 12, ry + 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 15px "Noto Sans Bengali", sans-serif';
    drawWrappedText(ctx, promo.headline, rightX + 12, ry + 44, rightW - 96, 21, 4);
    if (promoImgs[idx]) drawContainImage(ctx, promoImgs[idx]!, rightX + rightW - 84, ry + 20, 76, 108);
    ry += 148;
  });

  // Sunday Mascot Roast Card
  const mH = 1620 - ry;
  ctx.fillStyle = '#FEF9C3';
  ctx.fillRect(rightX, ry, rightW, mH);
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 2;
  ctx.strokeRect(rightX, ry, rightW, mH);
  ctx.fillStyle = '#EA580C';
  ctx.fillRect(rightX + (rightW - 110) / 2, ry + 12, 110, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 12px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(edition.bottomSection, rightX + rightW / 2, ry + 28);
  ctx.fillStyle = '#18181B';
  ctx.font = '900 17px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.bottomHeadline, rightX + rightW / 2, ry + 58, rightW - 22, 23, 3, 'center');
  if (mascotImg) drawContainImage(ctx, mascotImg, rightX + (rightW - 124) / 2, ry + 132, 124, 134);
  ctx.fillStyle = '#3F3F46';
  ctx.font = '600 12.5px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.bottomEditorialBody, rightX + rightW / 2, ry + 286, rightW - 24, 18, 4, 'center');

  drawFooter(b, '#EA580C');
}

/**
 * Renders a crisp 1200x1700 print-ready PNG matching the active newspaper's unique layout.
 */
export async function renderNewspaperCanvas(
  edition: NewspaperEdition,
  achievement: AchievementResult,
  playerProfile: PlayerProfile,
  sessionXpEarned: number,
  sessionPointsDelta: number
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const W = 1200;
  const H = 1700;
  const PAD = 48;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  const displayName = playerProfile.name.trim() || 'ডিজাইনার ভাই';
  const portrait = resolvePlayerPortrait(playerProfile);
  const level = computeLevelInfo(playerProfile.progress.totalXp).level;

  const [playerImg, mascotImg, promoImgs, sideImgs] = await Promise.all([
    loadImageSafe(portrait.src),
    loadImageSafe(edition.mascotCharacter.expressions[achievement.recommendedExpression]),
    Promise.all(edition.topPromos.map((p) => loadImageSafe(p.character.expressions[p.expression]))),
    Promise.all(edition.sideStories.map((s) => loadImageSafe(s.character.expressions[s.expression]))),
  ]);

  const bundle: RenderBundle = {
    ctx,
    W,
    H,
    PAD,
    edition,
    achievement,
    playerProfile,
    displayName,
    portrait,
    level,
    sessionXpEarned,
    sessionPointsDelta,
    playerImg,
    mascotImg,
    promoImgs,
    sideImgs,
  };

  switch (edition.layoutId) {
    case 'doinik_faak':
      renderDoinikFaak(bundle);
      break;
    case 'kajer_kontho':
      renderKajerKontho(bundle);
      break;
    case 'creative_somachar':
      renderCreativeSomachar(bundle);
      break;
    case 'banglar_bokbok':
      renderBanglarBokbok(bundle);
      break;
    case 'bangladesh_pending':
    default:
      renderBangladeshPending(bundle);
      break;
  }

  return canvas;
}

export async function downloadNewspaperPng(
  edition: NewspaperEdition,
  achievement: AchievementResult,
  playerProfile: PlayerProfile,
  sessionXpEarned: number,
  sessionPointsDelta: number
): Promise<void> {
  const canvas = await renderNewspaperCanvas(
    edition,
    achievement,
    playerProfile,
    sessionXpEarned,
    sessionPointsDelta
  );
  const slug = (playerProfile.name.trim() || 'designer')
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09ff]+/g, '-')
    .replace(/^-|-$/g, '');
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = `${edition.layoutId}-${slug || 'edition'}-${edition.editionNumber}.png`;
  link.click();
}

export async function shareNewspaper(
  edition: NewspaperEdition,
  achievement: AchievementResult,
  playerProfile: PlayerProfile,
  sessionXpEarned: number,
  sessionPointsDelta: number
): Promise<string> {
  const displayName = playerProfile.name.trim() || 'Designer';
  const shareText = `${edition.mastheadLeft} ${edition.mastheadRight} (সংখ্যা ${edition.editionNumber})\n📰 ${edition.mainHeadline}\n\n${displayName} · ${achievement.title}\nSession: ${sessionPointsDelta >= 0 ? `+${sessionPointsDelta}` : sessionPointsDelta} PTS | +${sessionXpEarned} XP\n\nV&C.exe — Talent installed. Opportunity pending.`;

  try {
    const canvas = await renderNewspaperCanvas(
      edition,
      achievement,
      playerProfile,
      sessionXpEarned,
      sessionPointsDelta
    );
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png');
    });
    const file = new File([blob], `${edition.layoutId}-${edition.editionNumber}.png`, {
      type: 'image/png',
    });

    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        title: `${edition.mastheadLeft} ${edition.mastheadRight} — ${edition.mainHeadline}`,
        text: shareText,
        files: [file],
      });
      return 'Newspaper shared!';
    }

    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.write === 'function' &&
      typeof ClipboardItem !== 'undefined'
    ) {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return 'Newspaper PNG copied to clipboard!';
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
  await downloadNewspaperPng(
    edition,
    achievement,
    playerProfile,
    sessionXpEarned,
    sessionPointsDelta
  );
  return 'Newspaper PNG saved & headline copied!';
}
