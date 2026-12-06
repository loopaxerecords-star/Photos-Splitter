import { WatermarkConfig, WatermarkPosition, WatermarkStyle } from '../types';

export const FONT_OPTIONS = [
  { label: 'Plus Jakarta Sans (Modern Clean Sans)', value: 'Plus Jakarta Sans, sans-serif' },
  { label: 'Great Vibes (Flowing Signature Script)', value: '"Great Vibes", cursive' },
  { label: 'Playfair Display (Luxury Editorial Serif)', value: '"Playfair Display", serif' },
  { label: 'Cinzel (Classical Film & Cinema Serif)', value: '"Cinzel", serif' },
  { label: 'Montserrat (Bold Studio Geometric)', value: '"Montserrat", sans-serif' },
  { label: 'Space Mono (Technical / Editorial Mono)', value: '"Space Mono", monospace' },
  { label: 'Cormorant Garamond (Fine Art Book Serif)', value: '"Cormorant Garamond", Georgia, serif' },
];

export const WATERMARK_PRESETS: {
  id: string;
  name: string;
  desc: string;
  config: Partial<WatermarkConfig>;
}[] = [
  {
    id: 'signature',
    name: '🖋️ Signature Script',
    desc: 'Artisan handwriting script with soft protective shadow',
    config: {
      style: 'signature',
      fontFamily: '"Great Vibes", cursive',
      fontSizePercent: 5.5,
      opacity: 0.92,
      position: 'bottom-right',
      shadow: true,
      shadowBlur: 20,
      shadowColor: 'rgba(0, 0, 0, 0.85)',
      stroke: false,
      bgBadge: false,
      rotationAngle: 0,
      marginPercent: 3.5,
    },
  },
  {
    id: 'modern',
    name: '✨ Clean Modern',
    desc: 'Sharp geometric typography with balanced tracking',
    config: {
      style: 'modern',
      fontFamily: 'Plus Jakarta Sans, sans-serif',
      fontSizePercent: 3.2,
      opacity: 0.88,
      position: 'bottom-right',
      shadow: true,
      shadowBlur: 14,
      shadowColor: 'rgba(0, 0, 0, 0.8)',
      stroke: false,
      bgBadge: false,
      rotationAngle: 0,
      marginPercent: 3.5,
    },
  },
  {
    id: 'frosted-pill',
    name: '🧊 Frosted Glass Pill',
    desc: 'Subtle translucent badge protecting text against any background',
    config: {
      style: 'frosted-pill',
      fontFamily: 'Plus Jakarta Sans, sans-serif',
      fontSizePercent: 2.8,
      opacity: 0.95,
      position: 'bottom-right',
      shadow: false,
      stroke: false,
      bgBadge: true,
      bgBadgeColor: '#000000',
      bgBadgeOpacity: 0.65,
      rotationAngle: 0,
      marginPercent: 3.5,
    },
  },
  {
    id: 'badge',
    name: '🏷️ Film Studio Badge',
    desc: 'Cinematic framed serif seal in bottom center',
    config: {
      style: 'badge',
      fontFamily: '"Cinzel", serif',
      fontSizePercent: 3.0,
      opacity: 0.92,
      position: 'bottom-center',
      shadow: true,
      stroke: false,
      bgBadge: true,
      bgBadgeColor: '#111111',
      bgBadgeOpacity: 0.75,
      rotationAngle: 0,
      marginPercent: 3.5,
    },
  },
  {
    id: 'bordered',
    name: '🔲 Boxed Studio',
    desc: 'Minimalist outline frame around studio name',
    config: {
      style: 'bordered',
      fontFamily: '"Montserrat", sans-serif',
      fontSizePercent: 2.6,
      opacity: 0.9,
      position: 'bottom-left',
      shadow: true,
      stroke: false,
      bgBadge: false,
      rotationAngle: 0,
      marginPercent: 4.0,
    },
  },
  {
    id: 'gold-foil',
    name: '👑 Champagne Gold',
    desc: 'Luxe gold gradient tone with elegant serif typography',
    config: {
      style: 'gold-foil',
      fontFamily: '"Playfair Display", serif',
      fontSizePercent: 3.4,
      color: '#F3E5AB',
      opacity: 0.94,
      position: 'bottom-right',
      shadow: true,
      shadowBlur: 22,
      shadowColor: 'rgba(0, 0, 0, 0.9)',
      stroke: false,
      bgBadge: false,
      rotationAngle: 0,
      marginPercent: 3.5,
    },
  },
  {
    id: 'minimal',
    name: '📟 Editorial Mono',
    desc: 'Technical timestamp style in monospace font',
    config: {
      style: 'minimal',
      fontFamily: '"Space Mono", monospace',
      fontSizePercent: 2.2,
      opacity: 0.78,
      position: 'bottom-right',
      shadow: false,
      stroke: false,
      bgBadge: false,
      rotationAngle: 0,
      marginPercent: 3.0,
    },
  },
  {
    id: 'diagonal-proof',
    name: '🔒 Anti-Theft Diagonal Tile',
    desc: 'Full-frame repeating diagonal security watermark for proof galleries',
    config: {
      style: 'modern',
      fontFamily: 'Plus Jakarta Sans, sans-serif',
      fontSizePercent: 3.0,
      opacity: 0.35,
      position: 'tiled',
      shadow: false,
      stroke: false,
      bgBadge: false,
      rotationAngle: -30,
      marginPercent: 0,
    },
  },
];

export const BLEND_MODES: { label: string; value: GlobalCompositeOperation }[] = [
  { label: 'Normal (Source Over)', value: 'source-over' },
  { label: 'Screen (Lighten & Glow)', value: 'screen' },
  { label: 'Overlay (High Contrast Blend)', value: 'overlay' },
  { label: 'Soft Light (Subtle Integration)', value: 'soft-light' },
  { label: 'Multiply (Dark Stamp Effect)', value: 'multiply' },
  { label: 'Difference (Adaptive Inversion)', value: 'difference' },
];

/**
 * Loads an image safely from URL or Data URI
 */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(new Error(`Failed to load image: ${err}`));
    img.src = src;
  });
}

/**
 * Replace dynamic macro templates in watermark text
 */
function resolveWatermarkTemplate(text: string, photoName?: string): string {
  const now = new Date();
  const yearStr = now.getFullYear().toString();
  const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const rawName = (photoName || 'photo').replace(/\.[^/.]+$/, '');

  return text
    .replace(/\{YEAR\}/g, yearStr)
    .replace(/\{DATE\}/g, dateStr)
    .replace(/\{TIME\}/g, timeStr)
    .replace(/\{FILENAME\}/g, rawName);
}

/**
 * Creates an elegant neutral photographic preview canvas when no user photos are loaded yet.
 */
export function createNeutralPlaceholderCanvas(width = 1200, height = 800): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Dark studio backdrop gradient
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#1c1f26');
  gradient.addColorStop(0.5, '#12141a');
  gradient.addColorStop(1, '#090a0d');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // Subtle composition grid (rule of thirds)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(width / 3, 0);
  ctx.lineTo(width / 3, height);
  ctx.moveTo((width * 2) / 3, 0);
  ctx.lineTo((width * 2) / 3, height);
  ctx.moveTo(0, height / 3);
  ctx.lineTo(width, height / 3);
  ctx.moveTo(0, (height * 2) / 3);
  ctx.lineTo(width, (height * 2) / 3);
  ctx.stroke();

  // Subtle center focal mark
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1.5;
  const mark = 20;
  ctx.beginPath();
  ctx.moveTo(width / 2 - mark, height / 2);
  ctx.lineTo(width / 2 + mark, height / 2);
  ctx.moveTo(width / 2, height / 2 - mark);
  ctx.lineTo(width / 2, height / 2 + mark);
  ctx.stroke();

  // Studio canvas guide text
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LIVE WATERMARK PREVIEW CANVAS', width / 2, height / 2 + 45);

  return canvas;
}

/**
 * Renders the photo onto a canvas with the customized watermark applied.
 */
export async function renderWatermarkedCanvas(
  imageSource: string | HTMLImageElement | HTMLCanvasElement,
  config: WatermarkConfig,
  targetWidth?: number,
  targetHeight?: number,
  photoName?: string
): Promise<HTMLCanvasElement> {
  let img: HTMLImageElement | HTMLCanvasElement;
  if (typeof imageSource === 'string') {
    img = await loadImage(imageSource);
  } else {
    img = imageSource;
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not obtain canvas 2D rendering context');

  // Compute final render dimensions
  let renderWidth = (img instanceof HTMLImageElement ? img.naturalWidth : img.width) || img.width;
  let renderHeight = (img instanceof HTMLImageElement ? img.naturalHeight : img.height) || img.height;

  if (targetWidth && targetHeight) {
    renderWidth = targetWidth;
    renderHeight = targetHeight;
  } else if (targetWidth && !targetHeight) {
    const ratio = renderHeight / renderWidth;
    renderWidth = targetWidth;
    renderHeight = Math.round(targetWidth * ratio);
  } else if (!targetWidth && targetHeight) {
    const ratio = renderWidth / renderHeight;
    renderHeight = targetHeight;
    renderWidth = Math.round(targetHeight * ratio);
  }

  canvas.width = renderWidth;
  canvas.height = renderHeight;

  // Draw base photo with highest quality interpolation
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, renderWidth, renderHeight);

  // If watermark is completely invisible, return cleanly
  if (config.opacity <= 0.005) {
    return canvas;
  }

  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0.01, config.opacity));
  ctx.globalCompositeOperation = config.blendMode || 'source-over';

  const shortestDim = Math.min(renderWidth, renderHeight);
  const baseMargin = (config.marginPercent / 100) * shortestDim;
  const offsetX = ((config.offsetXPercent || 0) / 100) * renderWidth;
  const offsetY = ((config.offsetYPercent || 0) / 100) * renderHeight;

  if (config.type === 'logo' && config.logoDataUrl) {
    try {
      const logoImg = await loadImage(config.logoDataUrl);
      const scalePct = config.logoScalePercent || 18;
      const logoTargetW = (scalePct / 100) * shortestDim * 2.0;
      const logoAspect = (logoImg.naturalHeight || logoImg.height) / (logoImg.naturalWidth || logoImg.width);
      const logoTargetH = logoTargetW * logoAspect;

      const pos = calculatePosition(
        config.position,
        renderWidth,
        renderHeight,
        logoTargetW,
        logoTargetH,
        baseMargin,
        offsetX,
        offsetY
      );

      ctx.save();
      const centerX = pos.x + logoTargetW / 2;
      const centerY = pos.y + logoTargetH / 2;
      ctx.translate(centerX, centerY);

      if (config.rotationAngle && config.rotationAngle !== 0) {
        ctx.rotate((config.rotationAngle * Math.PI) / 180);
      }

      if (config.shadow) {
        ctx.shadowColor = config.shadowColor || 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = ((config.shadowBlur || 18) / 100) * shortestDim * 0.4;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
      }

      ctx.drawImage(
        logoImg,
        -logoTargetW / 2,
        -logoTargetH / 2,
        logoTargetW,
        logoTargetH
      );
      ctx.restore();
    } catch (e) {
      console.warn('Logo render failed:', e);
    }
  } else {
    // Text-based watermark
    let rawText = config.text.trim();
    if (config.includeCopyrightSymbol && !rawText.startsWith('©') && !rawText.toLowerCase().includes('copyright')) {
      rawText = `© ${rawText}`;
    }
    const mainText = resolveWatermarkTemplate(rawText, photoName);
    const subText = config.subtext.trim() ? resolveWatermarkTemplate(config.subtext.trim(), photoName) : '';

    const fontSizePx = Math.max(12, Math.round(((config.fontSizePercent || 4) / 100) * shortestDim));
    const subFontSizePx = Math.max(9, Math.round(fontSizePx * 0.46));

    // Setup text font metrics
    ctx.font = `${fontSizePx}px ${config.fontFamily}`;
    ctx.textBaseline = 'middle';

    const textMetrics = ctx.measureText(mainText);
    const mainTextWidth = textMetrics.width;

    let subTextWidth = 0;
    if (subText) {
      ctx.font = `600 ${subFontSizePx}px ${config.fontFamily}`;
      subTextWidth = ctx.measureText(subText).width;
    }

    const hasSubtext = Boolean(subText);
    const blockWidth = Math.max(mainTextWidth, subTextWidth);
    const blockHeight = hasSubtext ? fontSizePx * 1.45 + subFontSizePx : fontSizePx * 1.15;

    if (config.position === 'tiled') {
      renderTiledWatermark(ctx, mainText, renderWidth, renderHeight, fontSizePx, config);
    } else {
      const pos = calculatePosition(
        config.position,
        renderWidth,
        renderHeight,
        blockWidth,
        blockHeight,
        baseMargin,
        offsetX,
        offsetY
      );

      ctx.save();
      const centerX = pos.x + blockWidth / 2;
      const centerY = pos.y + blockHeight / 2;
      ctx.translate(centerX, centerY);

      if (config.rotationAngle && config.rotationAngle !== 0) {
        ctx.rotate((config.rotationAngle * Math.PI) / 180);
      }

      const drawX = -blockWidth / 2;
      const drawY = -blockHeight / 2;

      // Background Pill / Badge Box
      if (config.bgBadge || config.style === 'frosted-pill' || config.style === 'badge') {
        const padX = fontSizePx * 0.7;
        const padY = fontSizePx * 0.38;
        const badgeX = drawX - padX / 2;
        const badgeY = drawY - padY / 2;
        const badgeW = blockWidth + padX;
        const badgeH = blockHeight + padY;
        const radius = config.style === 'badge' ? 6 : Math.min(badgeH / 2, 14);

        ctx.save();
        ctx.fillStyle = config.bgBadgeColor || 'rgba(0, 0, 0, 0.7)';
        ctx.globalAlpha = config.opacity * (config.bgBadgeOpacity ?? 0.7);
        ctx.beginPath();
        ctx.roundRect(badgeX, badgeY, badgeW, badgeH, radius);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = Math.max(1, fontSizePx * 0.035);
        ctx.stroke();
        ctx.restore();
      } else if (config.style === 'bordered') {
        const padX = fontSizePx * 0.6;
        const padY = fontSizePx * 0.35;
        const boxX = drawX - padX / 2;
        const boxY = drawY - padY / 2;
        const boxW = blockWidth + padX;
        const boxH = blockHeight + padY;

        ctx.save();
        ctx.strokeStyle = config.color;
        ctx.lineWidth = Math.max(1.5, fontSizePx * 0.05);
        ctx.strokeRect(boxX, boxY, boxW, boxH);
        ctx.restore();
      }

      // Protective Drop Shadow
      if (config.shadow && !config.bgBadge) {
        ctx.shadowColor = config.shadowColor || 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = Math.max(3, ((config.shadowBlur || 18) / 100) * shortestDim * 0.4);
        ctx.shadowOffsetX = 1.5;
        ctx.shadowOffsetY = 2;
      }

      // Stroke Outline (Anti-Clutter / High Contrast)
      if (config.stroke) {
        ctx.strokeStyle = config.strokeColor || '#000000';
        ctx.lineWidth = Math.max(2, (config.strokeWidth || 3) * (fontSizePx / 40));
        ctx.lineJoin = 'round';
        ctx.font = `${fontSizePx}px ${config.fontFamily}`;
        ctx.textAlign = 'left';
        ctx.strokeText(mainText, drawX, drawY + fontSizePx * 0.5);

        if (hasSubtext) {
          ctx.font = `600 ${subFontSizePx}px ${config.fontFamily}`;
          ctx.strokeText(subText.toUpperCase(), drawX, drawY + fontSizePx * 1.1 + subFontSizePx * 0.5);
        }
      }

      // Fill Main Text
      ctx.fillStyle = config.color;
      ctx.font = `${fontSizePx}px ${config.fontFamily}`;
      ctx.textAlign = 'left';
      ctx.fillText(mainText, drawX, drawY + fontSizePx * 0.5);

      // Fill Subtext
      if (hasSubtext) {
        ctx.font = `600 ${subFontSizePx}px ${config.fontFamily}`;
        ctx.fillStyle = config.color;
        ctx.globalAlpha = config.opacity * 0.9;
        ctx.fillText(
          subText.toUpperCase(),
          drawX,
          drawY + fontSizePx * 1.1 + subFontSizePx * 0.5
        );
      }

      ctx.restore();
    }
  }

  ctx.restore();
  return canvas;
}

/**
 * Computes exact watermark X/Y anchor based on 9-point grid + margin + user offsets
 */
export function calculatePosition(
  pos: WatermarkPosition,
  w: number,
  h: number,
  elemW: number,
  elemH: number,
  margin: number,
  offsetX: number = 0,
  offsetY: number = 0
): { x: number; y: number } {
  let baseX = 0;
  let baseY = 0;

  switch (pos) {
    case 'top-left':
      baseX = margin;
      baseY = margin;
      break;
    case 'top-center':
      baseX = (w - elemW) / 2;
      baseY = margin;
      break;
    case 'top-right':
      baseX = w - elemW - margin;
      baseY = margin;
      break;
    case 'middle-left':
      baseX = margin;
      baseY = (h - elemH) / 2;
      break;
    case 'center':
      baseX = (w - elemW) / 2;
      baseY = (h - elemH) / 2;
      break;
    case 'middle-right':
      baseX = w - elemW - margin;
      baseY = (h - elemH) / 2;
      break;
    case 'bottom-left':
      baseX = margin;
      baseY = h - elemH - margin;
      break;
    case 'bottom-center':
      baseX = (w - elemW) / 2;
      baseY = h - elemH - margin;
      break;
    case 'bottom-right':
    default:
      baseX = w - elemW - margin;
      baseY = h - elemH - margin;
      break;
  }

  return {
    x: baseX + offsetX,
    y: baseY + offsetY,
  };
}

/**
 * Renders anti-theft diagonal tiled security watermark
 */
function renderTiledWatermark(
  ctx: CanvasRenderingContext2D,
  text: string,
  w: number,
  h: number,
  fontSize: number,
  config: WatermarkConfig
) {
  ctx.save();
  ctx.fillStyle = config.color;
  ctx.font = `${fontSize * 0.8}px ${config.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const stepX = fontSize * 9;
  const stepY = fontSize * 5.5;
  const angle = (config.rotationAngle || -30) * (Math.PI / 180);

  for (let x = -w; x < w * 2; x += stepX) {
    for (let y = -h; y < h * 2; y += stepY) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillText(text, 0, 0);
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * Converts canvas to Blob with desired format and quality
 */
export function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/jpeg',
  quality: number = 0.94
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas to Blob conversion failed'));
      },
      format,
      quality
    );
  });
}
