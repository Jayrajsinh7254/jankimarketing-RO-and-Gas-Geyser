/**
 * Client-side original product photo optimizer.
 * Resizes large phone/camera images cleanly to max 1280px and encodes as JPEG/WebP
 * so original product photos persist reliably in PostgreSQL across deploys
 * while keeping storefront page loads fast.
 */

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
    return `${file.name}: Unsupported image format. Please use JPG, PNG, or WebP.`;
  }
  if (file.size > 15 * 1024 * 1024) {
    return `${file.name}: File exceeds 15 MB limit.`;
  }
  return null;
}

export async function compressProductPhoto(
  file: File,
  maxDimension = 1280,
  quality = 0.84
): Promise<string> {
  const err = validateImageFile(file);
  if (err) {
    throw new Error(err);
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Unable to read ${file.name}.`));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error(`Invalid image file: ${file.name}.`));
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width >= height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(dataUrl);
            return;
          }

          // White background for transparent PNGs converted to JPEG
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          // Prefer WebP if supported, fallback to JPEG
          let output = canvas.toDataURL('image/webp', quality);
          if (!output.startsWith('data:image/webp')) {
            output = canvas.toDataURL('image/jpeg', quality);
          }
          resolve(output);
        } catch {
          resolve(dataUrl);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
