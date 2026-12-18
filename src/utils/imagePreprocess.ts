export interface ProcessedImageResult {
  dataUrl: string;
  base64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  width: number;
  height: number;
}

const MAX_DIMENSION = 1024;

export async function preprocessImageFile(
  file: File,
  onProgress?: (percent: number, label: string) => void,
): Promise<ProcessedImageResult> {
  onProgress?.(25, 'Reading leaf image...');

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });

  return resizeDataUrl(dataUrl, file.type as 'image/jpeg' | 'image/png' | 'image/webp', onProgress);
}

export async function preprocessImageUrl(
  url: string,
  onProgress?: (percent: number, label: string) => void,
): Promise<ProcessedImageResult> {
  onProgress?.(30, 'Loading specimen image...');
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Failed to load specimen image for analysis.');
  }
  const blob = await response.blob();
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read specimen image.'));
    reader.readAsDataURL(blob);
  });

  const detectedMime =
    blob.type === 'image/png' || blob.type === 'image/webp' ? blob.type : 'image/jpeg';
  return resizeDataUrl(dataUrl, detectedMime, onProgress);
}

function resizeDataUrl(
  sourceDataUrl: string,
  preferredMime: 'image/jpeg' | 'image/png' | 'image/webp',
  onProgress?: (percent: number, label: string) => void,
): Promise<ProcessedImageResult> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      onProgress?.(65, 'Resizing to 1024px...');
      const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
      const targetWidth = Math.max(1, Math.round(img.width * scale));
      const targetHeight = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Browser canvas unavailable for image preprocessing.'));
        return;
      }

      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      let outputMime: 'image/jpeg' | 'image/png' | 'image/webp' =
        preferredMime === 'image/png' || preferredMime === 'image/webp' ? preferredMime : 'image/jpeg';
      let resizedDataUrl = canvas.toDataURL(outputMime, 0.88);
      // Keep payload well under Vercel's 4.5 MB serverless request body limit
      if (resizedDataUrl.length > 2.5 * 1024 * 1024 && outputMime !== 'image/jpeg') {
        outputMime = 'image/jpeg';
        resizedDataUrl = canvas.toDataURL('image/jpeg', 0.88);
      }
      const base64 = resizedDataUrl.split(',')[1] ?? '';

      const maxSide = Math.max(targetWidth, targetHeight);
      onProgress?.(100, `Preprocessed & ready (${maxSide}px)`);
      resolve({
        dataUrl: resizedDataUrl,
        base64,
        mimeType: outputMime,
        width: targetWidth,
        height: targetHeight,
      });
    };
    img.onerror = () => reject(new Error('Image appears corrupted or unreadable.'));
    img.src = sourceDataUrl;
  });
}
