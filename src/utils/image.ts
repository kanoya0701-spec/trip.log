/**
 * Compresses and resizes an uploaded image file in the browser so it fits comfortably
 * inside Firestore documents (< 250KB data URL) for instant cross-device cloud sync
 * without needing external object storage buckets.
 */
export function compressImageToDataUrl(file: File, maxDim = 820, quality = 0.76): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('画像形式をサポートしていません'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvasの初期化に失敗しました'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let dataUrl = canvas.toDataURL('image/webp', quality);
        if (!dataUrl.startsWith('data:image/webp') || dataUrl.length > 340000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.7);
        }
        if (dataUrl.length > 380000) {
          // One more shrink pass if image is unusually dense
          const canvas2 = document.createElement('canvas');
          canvas2.width = Math.round(width * 0.7);
          canvas2.height = Math.round(height * 0.7);
          const ctx2 = canvas2.getContext('2d');
          ctx2?.drawImage(canvas, 0, 0, canvas2.width, canvas2.height);
          dataUrl = canvas2.toDataURL('image/jpeg', 0.65);
        }
        resolve(dataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
