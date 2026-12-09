/**
 * Client-side image compression for player photos and team logos.
 * Resizes and converts uploads to compact WebP/JPEG (~25-45 KB)
 * so Supabase Free Storage (1 GB) and egress stay tiny without requiring paid Pro Image Transformations.
 */
export async function compressImageFile(
  file: File,
  options: { maxSize?: number; quality?: number } = {}
): Promise<{ blob: Blob; ext: string; contentType: string }> {
  const maxSize = options.maxSize ?? 400;
  const quality = options.quality ?? 0.82;

  const img = await loadImageFromFile(file);
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }
  ctx.drawImage(img, 0, 0, width, height);

  const webpBlob = await canvasToBlob(canvas, 'image/webp', quality);
  if (webpBlob && webpBlob.type === 'image/webp') {
    return { blob: webpBlob, ext: 'webp', contentType: 'image/webp' };
  }

  const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', quality);
  if (jpegBlob) {
    return { blob: jpegBlob, ext: 'jpg', contentType: 'image/jpeg' };
  }

  return { blob: file, ext: 'jpg', contentType: file.type || 'image/jpeg' };
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load selected image'));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}
