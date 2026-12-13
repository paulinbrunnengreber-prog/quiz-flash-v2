const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_RAW_FILE_BYTES = 8 * 1024 * 1024; // 8 MB max raw upload

export function isSafeImageDataUrl(url?: string): boolean {
  if (!url) return false;
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(url);
}

async function verifyImageMagicBytes(file: File): Promise<boolean> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return false;
  }
  const headerBuf = await file.slice(0, 16).arrayBuffer();
  const bytes = new Uint8Array(headerBuf);
  if (bytes.length < 12) return false;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return true;
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return true;
  }
  // WEBP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return true;
  }
  return false;
}

export async function loadSecureImageFromFile(
  file: File
): Promise<{ dataUrl: string; width: number; height: number }> {
  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('L’image dépasse la limite de 8 Mo.');
  }

  const validSignature = await verifyImageMagicBytes(file);
  if (!validSignature) {
    throw new Error(
      'Format non autorisé. Utilise uniquement une vraie image JPG, PNG ou WebP.'
    );
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image illisible ou corrompue.'));
      el.src = objectUrl;
    });

    // Normalize on canvas right away to strip EXIF metadata & cap max working size (1200px)
    const maxDim = 1200;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
    const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Traitement d’image indisponible.');
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const sanitizedUrl = canvas.toDataURL('image/jpeg', 0.9);
    if (!isSafeImageDataUrl(sanitizedUrl)) {
      throw new Error('Impossible de sécuriser cette image.');
    }
    return { dataUrl: sanitizedUrl, width: targetW, height: targetH };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Renders cropped & repositioned image onto a compact canvas (strips EXIF and bounds byte size)
 * offsetX / offsetY range: -100 to +100 (%)
 * zoom range: 1 to 2.5
 */
export async function renderCroppedImage(params: {
  sourceDataUrl: string;
  outWidth: number;
  outHeight: number;
  zoom: number;
  offsetX: number;
  offsetY: number;
  maxChars?: number;
}): Promise<string> {
  if (!isSafeImageDataUrl(params.sourceDataUrl)) {
    throw new Error('Source d’image invalide.');
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Impossible de recadrer cette image.'));
    el.src = params.sourceDataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = params.outWidth;
  canvas.height = params.outHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponible.');

  // Cover-fit base scale + user zoom
  const baseScale = Math.max(
    params.outWidth / img.naturalWidth,
    params.outHeight / img.naturalHeight
  );
  const drawW = img.naturalWidth * baseScale * params.zoom;
  const drawH = img.naturalHeight * baseScale * params.zoom;

  const maxShiftX = Math.max(0, (drawW - params.outWidth) / 2);
  const maxShiftY = Math.max(0, (drawH - params.outHeight) / 2);

  const shiftX = (params.offsetX / 100) * maxShiftX;
  const shiftY = (params.offsetY / 100) * maxShiftY;

  const dx = (params.outWidth - drawW) / 2 + shiftX;
  const dy = (params.outHeight - drawH) / 2 + shiftY;

  ctx.fillStyle = '#13153A';
  ctx.fillRect(0, 0, params.outWidth, params.outHeight);
  ctx.drawImage(img, dx, dy, drawW, drawH);

  let quality = 0.82;
  let result = canvas.toDataURL('image/jpeg', quality);
  const maxChars = params.maxChars ?? 36000;
  while (result.length > maxChars && quality > 0.35) {
    quality -= 0.1;
    result = canvas.toDataURL('image/jpeg', quality);
  }
  return result;
}
