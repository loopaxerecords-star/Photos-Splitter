import { PhotoItem, RedEyeCorrectionData, RedEyeSpot } from '../types';

/**
 * Loads an image from a URL safely.
 */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

export const DEFAULT_RED_EYE_SETTINGS: Omit<RedEyeCorrectionData, 'spots'> = {
  applied: true,
  intensity: 0.92,
  darkening: 0.85,
  feather: 0.65,
  preserveGlint: true,
};

/**
 * High-performance computer vision algorithm to automatically detect red-eye pupils in an image.
 */
export async function detectRedEyes(
  imageSource: string | HTMLImageElement | HTMLCanvasElement
): Promise<RedEyeSpot[]> {
  let img: HTMLImageElement | HTMLCanvasElement;
  if (typeof imageSource === 'string') {
    img = await loadImage(imageSource);
  } else {
    img = imageSource;
  }

  const srcWidth = img instanceof HTMLImageElement ? img.naturalWidth || img.width : img.width;
  const srcHeight = img instanceof HTMLImageElement ? img.naturalHeight || img.height : img.height;

  if (!srcWidth || !srcHeight) return [];

  // Downscale to max 1000px dimension for fast responsive scanning
  const maxDim = 1000;
  const scale = Math.min(1, maxDim / Math.max(srcWidth, srcHeight));
  const workW = Math.max(100, Math.round(srcWidth * scale));
  const workH = Math.max(100, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = workW;
  canvas.height = workH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  ctx.drawImage(img, 0, 0, workW, workH);
  const imgData = ctx.getImageData(0, 0, workW, workH);
  const data = imgData.data;

  const minDimension = Math.min(workW, workH);
  const minPupilRadius = Math.max(2, Math.round(minDimension * 0.004));
  const maxPupilRadius = Math.max(10, Math.round(minDimension * 0.045));

  // Map of candidate red-eye pixels
  const candidateMap = new Uint8Array(workW * workH);

  for (let y = 0; y < workH; y++) {
    for (let x = 0; x < workW; x++) {
      const idx = (y * workW + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // Red-eye color criteria in flash photography
      const gbMax = Math.max(g, b);
      const gbAvg = (g + b) / 2;

      // 1. Red dominance check
      const isRedDominant = r > 65 && r > gbMax * 1.35 && r - gbAvg > 32;

      if (isRedDominant) {
        // 2. High saturation in red spectrum
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const sat = max === 0 ? 0 : (max - min) / max;

        if (sat > 0.32) {
          candidateMap[y * workW + x] = 1;
        }
      }
    }
  }

  // Connected Component / Density Clustering for circular pupil candidates
  const visited = new Uint8Array(workW * workH);
  const clusters: { cx: number; cy: number; count: number; minX: number; maxX: number; minY: number; maxY: number; avgRedRatio: number }[] = [];

  for (let y = 1; y < workH - 1; y++) {
    for (let x = 1; x < workW - 1; x++) {
      const pIdx = y * workW + x;
      if (candidateMap[pIdx] === 1 && visited[pIdx] === 0) {
        // BFS / Flood Fill
        const queue: number[] = [pIdx];
        visited[pIdx] = 1;

        let sumX = 0;
        let sumY = 0;
        let count = 0;
        let minX = x;
        let maxX = x;
        let minY = y;
        let maxY = y;
        let totalRedRatio = 0;

        while (queue.length > 0) {
          const curr = queue.pop()!;
          const cy = Math.floor(curr / workW);
          const cx = curr % workW;

          sumX += cx;
          sumY += cy;
          count++;

          minX = Math.min(minX, cx);
          maxX = Math.max(maxX, cx);
          minY = Math.min(minY, cy);
          maxY = Math.max(maxY, cy);

          const dIdx = (cy * workW + cx) * 4;
          const r = data[dIdx];
          const g = data[dIdx + 1];
          const b = data[dIdx + 2];
          totalRedRatio += r / (Math.max(1, (g + b) / 2));

          // Check 4-neighbors
          const neighbors = [
            cy > 0 ? curr - workW : -1,
            cy < workH - 1 ? curr + workW : -1,
            cx > 0 ? curr - 1 : -1,
            cx < workW - 1 ? curr + 1 : -1,
          ];

          for (const n of neighbors) {
            if (n >= 0 && candidateMap[n] === 1 && visited[n] === 0) {
              visited[n] = 1;
              queue.push(n);
            }
          }
        }

        const widthSpan = maxX - minX + 1;
        const heightSpan = maxY - minY + 1;
        const approxRadius = Math.max(widthSpan, heightSpan) / 2;

        // Pupil Geometry Filters: Must not be too tiny (noise) and not too huge (clothing, sunset)
        if (
          count >= 4 &&
          count <= 6000 &&
          approxRadius >= minPupilRadius &&
          approxRadius <= maxPupilRadius
        ) {
          const aspectRatio = Math.min(widthSpan, heightSpan) / Math.max(widthSpan, heightSpan);
          // Pupil should be reasonably round (aspect ratio >= 0.45)
          if (aspectRatio >= 0.45) {
            clusters.push({
              cx: sumX / count,
              cy: sumY / count,
              count,
              minX,
              maxX,
              minY,
              maxY,
              avgRedRatio: totalRedRatio / count,
            });
          }
        }
      }
    }
  }

  // Convert valid clusters to RedEyeSpot objects
  const spots: RedEyeSpot[] = [];

  for (let i = 0; i < clusters.length; i++) {
    const c = clusters[i];
    const widthSpan = c.maxX - c.minX + 1;
    const heightSpan = c.maxY - c.minY + 1;
    const radiusPx = Math.max(minPupilRadius, Math.max(widthSpan, heightSpan) / 2 + 1);

    // Calculate confidence based on red ratio and surrounding iris contrast
    let confidence = Math.min(1.0, 0.5 + (c.avgRedRatio - 1.4) * 0.25);

    // Pair boost: Check if there's another cluster at a horizontal eye-distance
    for (let j = 0; j < clusters.length; j++) {
      if (i !== j) {
        const other = clusters[j];
        const dx = Math.abs(c.cx - other.cx);
        const dy = Math.abs(c.cy - other.cy);
        const dist = Math.sqrt(dx * dx + dy * dy);

        // Typical human face eye pair: horizontal alignment (dy is small compared to dx)
        if (dist > radiusPx * 2 && dist < radiusPx * 20 && dy < dist * 0.35) {
          confidence = Math.min(0.98, confidence + 0.35);
          break;
        }
      }
    }

    // Relative coordinates (0.0 to 1.0)
    const relX = c.cx / workW;
    const relY = c.cy / workH;
    const relRadius = radiusPx / Math.min(workW, workH);

    spots.push({
      id: `spot_${Date.now()}_${i + 1}`,
      x: Number(relX.toFixed(4)),
      y: Number(relY.toFixed(4)),
      radius: Number(relRadius.toFixed(4)),
      confidence: Number(confidence.toFixed(2)),
      enabled: true,
    });
  }

  // Sort by confidence descending
  return spots.sort((a, b) => b.confidence - a.confidence);
}

/**
 * Applies natural red-eye reduction and glint preservation across all active spots.
 */
export async function applyRedEyeCorrection(
  imageSource: string | HTMLImageElement | HTMLCanvasElement,
  options: Partial<RedEyeCorrectionData> = {}
): Promise<HTMLCanvasElement> {
  let img: HTMLImageElement | HTMLCanvasElement;
  if (typeof imageSource === 'string') {
    img = await loadImage(imageSource);
  } else {
    img = imageSource;
  }

  const width = img instanceof HTMLImageElement ? img.naturalWidth || img.width : img.width;
  const height = img instanceof HTMLImageElement ? img.naturalHeight || img.height : img.height;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  // Draw original image
  ctx.drawImage(img, 0, 0, width, height);

  const spots = (options.spots || []).filter((s) => s.enabled);
  if (spots.length === 0 || options.applied === false) {
    return canvas;
  }

  const intensity = options.intensity !== undefined ? options.intensity : 0.92;
  const darkening = options.darkening !== undefined ? options.darkening : 0.85;
  const feather = options.feather !== undefined ? options.feather : 0.65;
  const preserveGlint = options.preserveGlint !== undefined ? options.preserveGlint : true;

  const minDim = Math.min(width, height);
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  // Process each spot region
  for (const spot of spots) {
    const cx = Math.round(spot.x * width);
    const cy = Math.round(spot.y * height);
    const r = Math.max(3, Math.round(spot.radius * minDim * 1.1)); // slight expansion for smooth edge blending

    const startX = Math.max(0, cx - r);
    const endX = Math.min(width - 1, cx + r);
    const startY = Math.max(0, cy - r);
    const endY = Math.min(height - 1, cy + r);

    for (let y = startY; y <= endY; y++) {
      for (let x = startX; x <= endX; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist <= r) {
          const idx = (y * width + x) * 4;
          const red = data[idx];
          const green = data[idx + 1];
          const blue = data[idx + 2];

          // Normalized distance 0..1
          const normDist = dist / r;
          // Smooth cosine falloff
          let edgeWeight = Math.cos((normDist * Math.PI) / 2);
          if (feather > 0.5) {
            edgeWeight = Math.pow(edgeWeight, (1 - feather) * 2);
          }

          // Check if pixel exhibits red-eye color
          const gbMax = Math.max(green, blue);
          const gbAvg = (green + blue) / 2;
          const isRed = red > gbAvg * 1.15 && red > 45;

          if (isRed) {
            // Perceived luminance
            const lum = 0.299 * red + 0.587 * green + 0.114 * blue;

            // Catchlight (specular reflection glint) protection
            if (preserveGlint && lum > 215 && red > 200 && green > 180 && blue > 180) {
              // Retain specular white highlight glint
              continue;
            }

            // Natural dark pupil target tone (deep charcoal/slate with iris tone blending)
            const basePupilTone = Math.min(green, blue) * 0.45 + lum * 0.15;
            const targetColor = Math.max(10, Math.round(basePupilTone * (1 - darkening * 0.4)));

            // Effective blend factor
            const blend = Math.min(1.0, intensity * edgeWeight);

            // Correct Red channel to match neutral pupil
            data[idx] = Math.round(red * (1 - blend) + targetColor * blend);

            // Slightly adjust green and blue for cohesive natural eye color
            data[idx + 1] = Math.round(green * (1 - blend * 0.2) + targetColor * (blend * 0.2));
            data[idx + 2] = Math.round(blue * (1 - blend * 0.2) + targetColor * (blend * 0.2));
          }
        }
      }
    }
  }

  // Put corrected pixel data back
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Automatically scans and fixes red-eye across a single photo, returning an updated PhotoItem.
 */
export async function autoDetectAndFixPhoto(photo: PhotoItem): Promise<PhotoItem> {
  try {
    const spots = await detectRedEyes(photo.originalUrl);
    if (spots.length === 0) {
      return {
        ...photo,
        redEyeData: {
          ...DEFAULT_RED_EYE_SETTINGS,
          applied: true,
          spots: [],
          autoDetectedCount: 0,
        },
        hasRedEyeCorrection: false,
      };
    }

    const correctionData: RedEyeCorrectionData = {
      ...DEFAULT_RED_EYE_SETTINGS,
      applied: true,
      spots,
      autoDetectedCount: spots.length,
    };

    const correctedCanvas = await applyRedEyeCorrection(photo.originalUrl, correctionData);
    const correctedUrl = correctedCanvas.toDataURL('image/jpeg', 0.95);

    return {
      ...photo,
      redEyeData: {
        ...correctionData,
        correctedUrl,
      },
      hasRedEyeCorrection: true,
    };
  } catch (err) {
    console.error(`Auto red-eye detection failed for photo ${photo.name}:`, err);
    return photo;
  }
}

/**
 * Batch processes multiple photos to auto-detect and reduce red-eye.
 */
export async function batchAutoFixRedEyes(
  photos: PhotoItem[],
  onProgress?: (current: number, total: number, photoName: string) => void
): Promise<PhotoItem[]> {
  const updatedPhotos: PhotoItem[] = [];
  const total = photos.length;

  for (let i = 0; i < total; i++) {
    const photo = photos[i];
    onProgress?.(i + 1, total, photo.name);
    const updated = await autoDetectAndFixPhoto(photo);
    updatedPhotos.push(updated);
  }

  return updatedPhotos;
}
