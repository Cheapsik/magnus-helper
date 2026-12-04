/** Loads an uploaded image and draws it no larger than `maxSide` on either side. */
export function shrinkImage(file: Blob, maxSide: number): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Nie udało się wczytać obrazu"));
    };
    image.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas);
    };
    image.src = url;
  });
}

export function canvasToJpeg(canvas: HTMLCanvasElement, quality = 0.85): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Nie udało się zapisać obrazu"))), "image/jpeg", quality),
  );
}

/** A crop in percent of the image, as the crop dialog gives it. */
export type PercentRect = { x: number; y: number; width: number; height: number };

/**
 * Where a percent crop falls in an image of `width` × `height` pixels, and the size to draw it at,
 * no larger than `maxSide` on either side. Stays inside the image whatever the rounding.
 */
export function cropRect(crop: PercentRect, width: number, height: number, maxSide: number) {
  const sx = Math.min(width - 1, Math.max(0, Math.round((crop.x / 100) * width)));
  const sy = Math.min(height - 1, Math.max(0, Math.round((crop.y / 100) * height)));
  const sw = Math.max(1, Math.min(width - sx, Math.round((crop.width / 100) * width)));
  const sh = Math.max(1, Math.min(height - sy, Math.round((crop.height / 100) * height)));
  const scale = Math.min(1, maxSide / Math.max(sw, sh));
  return { sx, sy, sw, sh, width: Math.max(1, Math.round(sw * scale)), height: Math.max(1, Math.round(sh * scale)) };
}

/** Draws the cropped part of a loaded image onto a new canvas. */
export function cropToCanvas(image: HTMLImageElement, crop: PercentRect, maxSide: number): HTMLCanvasElement {
  const r = cropRect(crop, image.naturalWidth, image.naturalHeight, maxSide);
  const canvas = document.createElement("canvas");
  canvas.width = r.width;
  canvas.height = r.height;
  canvas.getContext("2d")?.drawImage(image, r.sx, r.sy, r.sw, r.sh, 0, 0, r.width, r.height);
  return canvas;
}
