import type { AchievementResult, PlayerProfile } from '../../../shared/types';
import { resolvePlayerPortrait } from '../components/ProfileAvatar';
import { computeLevelInfo } from './progression';
import { toBanglaDigits, type NewspaperEdition } from './newspaperGenerator';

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
  maxLines: number
): number {
  const lines = wrapTextLines(ctx, text, maxWidth, maxLines);
  let cy = y;
  for (const line of lines) {
    ctx.fillText(line, x, cy, maxWidth);
    cy += lineHeight;
  }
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

/**
 * Renders a crisp 1200x1700 print-ready Bangladeshi Newspaper Front Page PNG.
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
  const levelInfo = computeLevelInfo(playerProfile.progress.totalXp);

  // Preload all images in parallel (either uploaded photo OR random chibi designer avatar)
  const [playerImg, mascotImg, promoImgs, sideImgs] = await Promise.all([
    loadImageSafe(portrait.src),
    loadImageSafe(edition.mascotCharacter.expressions[achievement.recommendedExpression]),
    Promise.all(
      edition.topPromos.map((p) => loadImageSafe(p.character.expressions[p.expression]))
    ),
    Promise.all(
      edition.sideStories.map((s) => loadImageSafe(s.character.expressions[s.expression]))
    ),
  ]);

  // 1. Authentic Crisp Newsprint Paper Surface
  ctx.fillStyle = '#FCFAF4';
  ctx.fillRect(0, 0, W, H);

  // Subtle paper border & newsprint texture speckles
  ctx.fillStyle = 'rgba(24, 24, 27, 0.025)';
  for (let i = 0; i < 600; i++) {
    const gx = (i * 197) % W;
    const gy = (i * 313) % H;
    ctx.fillRect(gx, gy, 2, 2);
  }
  ctx.strokeStyle = '#D4D0C4';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  // 2. GIANT MASTHEAD (Bold Left + Crimson Emblem + Sleek Right — exact reference vibe!)
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#2B2B2E';
  ctx.font = '900 108px "Noto Sans Bengali", "Space Grotesk", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(edition.mastheadLeft, W / 2 - 58, 134);

  // Crimson center press emblem
  ctx.save();
  ctx.translate(W / 2, 92);
  ctx.rotate(-0.08);
  ctx.fillStyle = '#E02E4C';
  ctx.fillRect(-44, -44, 88, 72);
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 3;
  ctx.strokeRect(-44, -44, 88, 72);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 32px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(edition.mastheadAccent, 0, 3);
  ctx.restore();

  ctx.fillStyle = '#2B2B2E';
  ctx.font = '400 104px "Noto Sans Bengali", "Space Grotesk", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(edition.mastheadRight, W / 2 + 58, 134);

  // 3. METADATA STRIP (Double hairline rules)
  ctx.strokeStyle = '#3F3F46';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, 162);
  ctx.lineTo(W - PAD, 162);
  ctx.stroke();

  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PAD, 167);
  ctx.lineTo(W - PAD, 167);
  ctx.moveTo(PAD, 204);
  ctx.lineTo(W - PAD, 204);
  ctx.stroke();

  ctx.font = '700 16px "Noto Sans Bengali", sans-serif';
  ctx.fillStyle = '#18181B';
  ctx.textAlign = 'left';
  ctx.fillText(edition.dateLineBn, PAD, 191);

  ctx.font = '500 15px "Noto Sans Bengali", sans-serif';
  ctx.fillStyle = '#52525B';
  ctx.fillText(edition.priceLine, PAD + 315, 191);

  ctx.font = '800 16px "JetBrains Mono", monospace';
  ctx.fillStyle = '#E02E4C';
  ctx.textAlign = 'center';
  ctx.fillText(edition.website, W / 2 + 165, 191);

  ctx.font = '600 15px "Noto Sans Bengali", sans-serif';
  ctx.fillStyle = '#52525B';
  ctx.textAlign = 'right';
  ctx.fillText(edition.pagesLabel, W - PAD, 191);

  // 4. TOP 3 COLOR-BLOCK PROMO STRIPS (Olive Green, Coral Red, Teal)
  const promoY = 220;
  const promoH = 148;
  const promoGap = 14;
  const promoW = (W - PAD * 2 - promoGap * 2) / 3;

  edition.topPromos.forEach((promo, idx) => {
    const px = PAD + idx * (promoW + promoGap);
    ctx.fillStyle = promo.bg;
    ctx.fillRect(px, promoY, promoW, promoH);

    // Subtle right light panel behind character thumbnail
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(px + promoW - 122, promoY, 122, promoH);

    const pImg = promoImgs[idx];
    if (pImg) {
      drawContainImage(ctx, pImg, px + promoW - 124, promoY + 8, 122, promoH - 8);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 20px "Noto Sans Bengali", sans-serif';
    drawWrappedText(ctx, promo.headline, px + 14, promoY + 34, promoW - 140, 26, 3);

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '700 12px "Noto Sans Bengali", sans-serif';
    ctx.fillText(`${promo.section} · ${promo.page}`, px + 14, promoY + promoH - 14);
  });

  // 5. MAIN GRID: LEFT HERO + 3-COLUMN ARTICLE (818px) | RIGHT SIDEBAR (266px)
  const mainY = 388;
  const mainW = 818;
  const sideX = PAD + mainW + 20;
  const sideW = W - PAD - sideX;

  // Crimson red accent bar above Hero
  ctx.fillStyle = '#E02E4C';
  ctx.fillRect(PAD, mainY, mainW, 12);

  // Teal accent bar above Right Sidebar
  ctx.fillStyle = '#268B9E';
  ctx.fillRect(sideX, mainY, sideW, 12);

  // Dark Charcoal Headline Box (Left half of hero) + User Feature Portrait (Right half)
  const heroTop = mainY + 22;
  const headlineBoxW = 468;
  const headlineBoxH = 342;

  ctx.fillStyle = '#2B2B2E';
  ctx.fillRect(PAD, heroTop, headlineBoxW, headlineBoxH);

  // Breaking red tag inside headline box
  ctx.fillStyle = '#E02E4C';
  ctx.fillRect(PAD + 20, heroTop + 20, 124, 26);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 14px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(edition.breakingTag, PAD + 30, heroTop + 38);

  // Giant bold white Bangla breaking headline!
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 40px "Noto Sans Bengali", "Space Grotesk", sans-serif';
  const afterMainHlY = drawWrappedText(
    ctx,
    edition.mainHeadline,
    PAD + 20,
    heroTop + 90,
    headlineBoxW - 36,
    50,
    3
  );

  // Subhead text inside dark headline box
  ctx.fillStyle = '#E4E4E7';
  ctx.font = '500 17px "Noto Sans Bengali", sans-serif';
  drawWrappedText(
    ctx,
    edition.mainSubhead,
    PAD + 20,
    Math.max(afterMainHlY + 12, heroTop + 242),
    headlineBoxW - 36,
    24,
    4
  );

  // Large Feature User Portrait on the Right of Hero (extending down like the reference!)
  const photoX = PAD + headlineBoxW;
  const photoY = heroTop;
  const photoW = mainW - headlineBoxW;
  const photoH = 480;

  // Studio news-photo backdrop
  const photoBg = ctx.createLinearGradient(photoX, photoY, photoX + photoW, photoY + photoH);
  photoBg.addColorStop(0, '#4C1D95');
  photoBg.addColorStop(0.55, '#3F3F46');
  photoBg.addColorStop(1, '#18181B');
  ctx.fillStyle = photoBg;
  ctx.fillRect(photoX, photoY, photoW, photoH);

  if (playerImg) {
    if (portrait.isCustomPhoto) {
      drawCoverImage(ctx, playerImg, photoX, photoY, photoW, photoH - 54);
    } else {
      drawContainImage(ctx, playerImg, photoX + 12, photoY + 18, photoW - 24, photoH - 72);
    }
  } else {
    ctx.fillStyle = '#FFC93C';
    ctx.beginPath();
    ctx.arc(photoX + photoW / 2, photoY + 188, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181B';
    ctx.font = '900 72px "Noto Sans Bengali", "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(displayName.slice(0, 2).toUpperCase(), photoX + photoW / 2, photoY + 214);
  }

  // Dark editorial photo caption strip
  ctx.fillStyle = 'rgba(24, 24, 27, 0.94)';
  ctx.fillRect(photoX, photoY + photoH - 54, photoW, 54);
  ctx.fillStyle = '#FFC93C';
  ctx.font = '700 13px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'left';
  drawWrappedText(ctx, edition.photoCaption, photoX + 12, photoY + photoH - 32, photoW - 24, 18, 2);

  // 6. MULTI-COLUMN NEWSPAPER ARTICLE BELOW HEADLINE BOX (3 Crisp Columns!)
  const artY = heroTop + headlineBoxH + 22;
  const colGap = 18;
  const colW = (mainW - colGap * 2) / 3;

  // Column 1: Bold Lead + Reporter Byline + Reaction
  ctx.textAlign = 'left';
  ctx.fillStyle = '#18181B';
  ctx.font = '700 16px "Noto Sans Bengali", sans-serif';
  let c1Y = drawWrappedText(ctx, edition.leadParagraph, PAD, artY + 14, colW, 23, 7);

  // Byline rule
  c1Y += 6;
  ctx.fillStyle = '#E02E4C';
  ctx.font = '800 13px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.byline, PAD, c1Y, colW);
  c1Y += 8;
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(PAD, c1Y);
  ctx.lineTo(PAD + colW, c1Y);
  ctx.stroke();

  c1Y += 22;
  ctx.fillStyle = '#E02E4C';
  ctx.font = '800 16px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.columnOneTitle, PAD, c1Y, colW);

  ctx.fillStyle = '#27272A';
  ctx.font = '500 15px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.columnOneBody, PAD, c1Y + 24, colW, 22, 10);

  // Column 2: Points & Level Analysis
  const col2X = PAD + colW + colGap;
  ctx.fillStyle = '#18181B';
  ctx.font = '800 17px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.columnTwoTitle, col2X, artY + 14, colW);

  ctx.fillStyle = '#27272A';
  ctx.font = '500 15px "Noto Sans Bengali", sans-serif';
  let c2Y = drawWrappedText(ctx, edition.columnTwoBody, col2X, artY + 40, colW, 22, 11);

  // Pull-quote box inside column 2
  c2Y += 12;
  ctx.fillStyle = '#FFF3CC';
  ctx.fillRect(col2X, c2Y, colW, 88);
  ctx.fillStyle = '#E02E4C';
  ctx.fillRect(col2X, c2Y, 5, 88);
  ctx.fillStyle = '#18181B';
  ctx.font = '700 15px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.columnThreeQuote, col2X + 14, c2Y + 26, colW - 24, 22, 3);

  // Column 3 (starts cleanly below the extended feature photo!)
  const col3X = PAD + (colW + colGap) * 2;
  const col3StartY = photoY + photoH + 24;
  ctx.fillStyle = '#27272A';
  ctx.font = '500 15px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.columnThreeBody, col3X, col3StartY, colW, 22, 9);

  // Page footer tag inside main story
  ctx.fillStyle = '#71717A';
  ctx.font = '700 12px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('বাকি অংশ পাতা ০২', PAD + mainW, 1348);

  // Vertical hairline separating Main Story and Right Sidebar
  ctx.strokeStyle = '#D4D0C4';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(sideX - 10, mainY);
  ctx.lineTo(sideX - 10, 1620);
  ctx.stroke();

  // 7. RIGHT SIDEBAR: 3 STORIES WITH CHARACTER THUMBNAILS (exact reference!)
  let sy = mainY + 28;
  edition.sideStories.forEach((story, idx) => {
    if (idx > 0) {
      ctx.fillStyle = idx === 2 ? '#EA9A3C' : '#268B9E';
      ctx.fillRect(sideX, sy, sideW, 6);
      sy += 20;
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = idx === 2 ? '#C26D18' : '#268B9E';
    ctx.font = '800 13px "Noto Sans Bengali", sans-serif';
    ctx.fillText(story.section, sideX, sy + 12);

    ctx.fillStyle = '#18181B';
    ctx.font = '800 19px "Noto Sans Bengali", sans-serif';
    const afterHeadY = drawWrappedText(ctx, story.headline, sideX, sy + 38, sideW, 24, 2);

    // Story thumbnail box
    const thumbY = afterHeadY + 6;
    const thumbH = 114;
    ctx.fillStyle = story.character.surfaceTint;
    ctx.fillRect(sideX, thumbY, sideW, thumbH);
    ctx.strokeStyle = '#D4D0C4';
    ctx.lineWidth = 1;
    ctx.strokeRect(sideX, thumbY, sideW, thumbH);

    const sImg = sideImgs[idx];
    if (sImg) {
      drawContainImage(ctx, sImg, sideX + 20, thumbY + 4, sideW - 40, thumbH - 4);
    }

    ctx.fillStyle = '#3F3F46';
    ctx.font = '500 14px "Noto Sans Bengali", sans-serif';
    const afterExY = drawWrappedText(ctx, story.excerpt, sideX, thumbY + thumbH + 22, sideW, 20, 4);

    ctx.fillStyle = '#71717A';
    ctx.font = '700 12px "Noto Sans Bengali", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(story.page, sideX + sideW, afterExY + 8);

    sy = afterExY + 26;
  });

  // 8. BOTTOM STRIP (Scorecard Box + Bold Bottom Headline + Popping Mascot + Editorial!)
  const botY = 1372;
  ctx.fillStyle = '#5EB9C7';
  ctx.fillRect(PAD, botY, mainW, 8);

  const botContentY = botY + 22;

  // Left: Newspaper Scorecard Graphic Box
  const scW = 248;
  const scH = 228;
  ctx.fillStyle = '#18181B';
  ctx.fillRect(PAD, botContentY, scW, scH);

  ctx.fillStyle = '#FFC93C';
  ctx.fillRect(PAD, botContentY, scW, 34);
  ctx.fillStyle = '#18181B';
  ctx.font = '800 14px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('OFFICIAL SCORECARD', PAD + scW / 2, botContentY + 22);

  const rows: Array<[string, string, string]> = [
    ['LEVEL', `LV.${levelInfo.level}`, '#FFC93C'],
    ['SESSION XP', `+${sessionXpEarned} XP`, '#2EC4B6'],
    [
      'SESSION PTS',
      sessionPointsDelta >= 0 ? `+${sessionPointsDelta} PTS` : `${sessionPointsDelta} PTS`,
      sessionPointsDelta >= 0 ? '#B8EA14' : '#FF5A36',
    ],
    ['TOTAL PTS', `${playerProfile.progress.points ?? 0} PTS`, '#FFFFFF'],
    ['EDITION', `#${toBanglaDigits(edition.editionNumber)}`, '#A1A1AA'],
  ];

  rows.forEach(([label, val, color], rIdx) => {
    const ry = botContentY + 64 + rIdx * 32;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText(label, PAD + 14, ry);

    ctx.textAlign = 'right';
    ctx.fillStyle = color;
    ctx.font = '800 15px "JetBrains Mono", monospace';
    ctx.fillText(val, PAD + scW - 14, ry);
  });

  // Center: Bottom Breaking Headline + Popping Cartoon Character Cutout!
  const midX = PAD + scW + 20;
  const midW = 280;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#268B9E';
  ctx.font = '800 13px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.bottomSection, midX, botContentY + 14);

  ctx.fillStyle = '#18181B';
  ctx.font = '800 24px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.bottomHeadline, midX, botContentY + 46, midW - 88, 30, 4);

  if (mascotImg) {
    drawContainImage(ctx, mascotImg, midX + midW - 115, botContentY + 26, 132, 198);
  }

  // Right of bottom strip: Editorial Column
  const edX = midX + midW + 24;
  const edW = PAD + mainW - edX;
  ctx.strokeStyle = '#D4D0C4';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(edX - 12, botContentY);
  ctx.lineTo(edX - 12, botContentY + scH);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#E02E4C';
  ctx.font = '800 14px "Noto Sans Bengali", sans-serif';
  ctx.fillText(edition.bottomEditorialTitle, edX, botContentY + 14);

  ctx.fillStyle = '#27272A';
  ctx.font = '500 15px "Noto Sans Bengali", sans-serif';
  drawWrappedText(ctx, edition.bottomEditorialBody, edX, botContentY + 42, edW, 22, 8);

  // Newspaper Footer Bar
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, H - 56);
  ctx.lineTo(W - PAD, H - 56);
  ctx.stroke();

  ctx.fillStyle = '#52525B';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('V&C.EXE DAILY AGENCY PRESS · TALENT INSTALLED. OPPORTUNITY PENDING.', PAD, H - 30);

  ctx.textAlign = 'right';
  ctx.fillText(edition.dateLineBn, W - PAD, H - 30);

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
  link.download = `vnc-daily-news-${slug || 'edition'}-${edition.editionNumber}.png`;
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
    const file = new File([blob], `vnc-newspaper-${edition.editionNumber}.png`, {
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

  // Fallback: copy headline text & download PNG cleanly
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
