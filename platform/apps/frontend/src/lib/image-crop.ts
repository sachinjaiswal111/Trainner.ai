// Crops an image (object/data URL) to a square JPEG blob - UI-library agnostic, so the
// crop widget can change without touching this. `area` is in the image's natural pixels.
export interface PixelArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read that image"));
    img.src = src;
  });
}

export async function cropImageToBlob(src: string, area: PixelArea, outputPx: number, quality = 0.9): Promise<Blob> {
  const img = await loadImage(src);
  const canvas = document.createElement("canvas");
  canvas.width = outputPx;
  canvas.height = outputPx;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not supported");
  // JPEG has no transparency: PNG cut-outs get a white background, not black.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, outputPx, outputPx);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, outputPx, outputPx);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not crop the image"))), "image/jpeg", quality),
  );
}
