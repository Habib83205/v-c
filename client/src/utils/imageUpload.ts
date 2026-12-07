/**
 * Reads any user-selected image file (PNG, JPG, JPEG, JFIF, WebP, GIF, BMP, AVIF),
 * center-crops it to a sharp 512x512 square, and compresses it to a universal JPEG
 * Data URL (~25-65KB) safe for localStorage, ID Card PNG, and Newspaper PNG exports.
 */
export async function processProfilePhotoUpload(file: File): Promise<string> {
  if (!file) {
    throw new Error('No image file selected.');
  }

  // Allow empty file.type on Windows (.jfif / certain camera files) and validate via Image decode
  const looksLikeImage =
    !file.type ||
    file.type.startsWith('image/') ||
    /\.(png|jpe?g|jfif|webp|gif|bmp|avif)$/i.test(file.name);

  if (!looksLikeImage) {
    throw new Error('Please upload a valid image file (PNG, JPG, JPEG, or WebP).');
  }

  if (file.size > 20 * 1024 * 1024) {
    throw new Error('Image is too large (max 20MB).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.length > 0) {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Unsupported or corrupted image format. Try JPG or PNG.'));
    image.src = rawDataUrl;
  });

  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  if (!naturalW || !naturalH) {
    throw new Error('Image dimensions could not be read.');
  }

  const targetSize = 512;
  const canvas = document.createElement('canvas');
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not process image.');
  }

  // Paint clean white studio backdrop behind transparent PNG uploads before JPEG export
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetSize, targetSize);

  // Center-crop square with slight upper bias for portraits so heads aren't clipped
  const side = Math.min(naturalW, naturalH);
  const sx = Math.floor((naturalW - side) / 2);
  const sy = Math.floor((naturalH - side) * 0.35);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

  // Universal high-quality JPEG works across every browser, Electron, and Canvas PNG export
  const jpeg = canvas.toDataURL('image/jpeg', 0.86);
  if (jpeg.startsWith('data:image/jpeg')) {
    return jpeg;
  }
  return canvas.toDataURL('image/png');
}
