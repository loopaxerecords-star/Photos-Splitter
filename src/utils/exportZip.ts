import JSZip from 'jszip';
import { ExportPreset, FolderConfig, PhotoItem, WatermarkConfig } from '../types';
import { canvasToBlob, renderWatermarkedCanvas } from './watermarkEngine';

export type ExportScope =
  | 'both-split'
  | 'folderA-only'
  | 'folderB-only'
  | 'by-tags'
  | 'by-scenes'
  | 'selected-only'
  | 'all-flat';

export interface ExportProgress {
  current: number;
  total: number;
  currentName: string;
  percentage: number;
  stage: 'rendering' | 'zipping' | 'done' | 'error';
  speedPhotosPerSec?: number;
  errorMessage?: string;
}

export async function exportPhotosToZip(
  photos: PhotoItem[],
  watermarkConfig: WatermarkConfig,
  preset: ExportPreset,
  folderConfig: FolderConfig,
  scope: ExportScope,
  selectedIds?: string[],
  onProgress?: (progress: ExportProgress) => void,
  applyWatermark: boolean = true
): Promise<void> {
  const activePhotos = photos.filter((p) => !p.isTrashed);

  // Filter based on scope
  let photosToExport: PhotoItem[] = [];
  if (scope === 'selected-only' && selectedIds && selectedIds.length > 0) {
    photosToExport = activePhotos.filter((p) => selectedIds.includes(p.id));
  } else if (scope === 'folderA-only') {
    photosToExport = activePhotos.filter((p) => p.folder === 'folderA');
  } else if (scope === 'folderB-only') {
    photosToExport = activePhotos.filter((p) => p.folder === 'folderB');
  } else {
    photosToExport = activePhotos;
  }

  if (photosToExport.length === 0) {
    throw new Error('No photos to export in the selected scope.');
  }

  const zip = new JSZip();
  const total = photosToExport.length;
  const startTime = Date.now();

  const sanitize = (name: string) =>
    name.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_').trim() || 'Folder';

  const folderANameClean = sanitize(folderConfig.folderAName || 'Folder_A');
  const folderBNameClean = sanitize(folderConfig.folderBName || 'Folder_B');

  // Subfolders
  const folderAFolder = scope === 'both-split' ? zip.folder(folderANameClean) : null;
  const folderBFolder = scope === 'both-split' ? zip.folder(folderBNameClean) : null;
  const unassignedFolder = scope === 'both-split' ? zip.folder('Unassigned_Photos') : null;

  for (let i = 0; i < photosToExport.length; i++) {
    const photo = photosToExport[i];
    const elapsedSec = (Date.now() - startTime) / 1000;
    const speed = i > 0 && elapsedSec > 0 ? Number((i / elapsedSec).toFixed(1)) : undefined;

    onProgress?.({
      current: i + 1,
      total,
      currentName: photo.name,
      percentage: Math.round((i / total) * 82),
      stage: 'rendering',
      speedPhotosPerSec: speed,
    });

    try {
      let targetW: number | undefined;
      let targetH: number | undefined;

      if (preset.maxDimension) {
        if (photo.width >= photo.height) {
          targetW = Math.min(photo.width, preset.maxDimension);
        } else {
          targetH = Math.min(photo.height, preset.maxDimension);
        }
      }

      // Render canvas (with or without watermark, using red-eye corrected version if available)
      const effectiveWatermarkConfig: WatermarkConfig = applyWatermark
        ? watermarkConfig
        : { ...watermarkConfig, opacity: 0 };

      const baseImageSource =
        photo.hasRedEyeCorrection && photo.redEyeData?.correctedUrl
          ? photo.redEyeData.correctedUrl
          : photo.originalUrl;

      const canvas = await renderWatermarkedCanvas(
        baseImageSource,
        effectiveWatermarkConfig,
        targetW,
        targetH,
        photo.name
      );

      const blob = await canvasToBlob(canvas, preset.format, preset.quality);

      const ext = preset.format === 'image/webp' ? '.webp' : preset.format === 'image/png' ? '.png' : '.jpg';
      const baseName = photo.name.replace(/\.[^/.]+$/, '');
      const outFilename = `${baseName}_wm${ext}`;

      if (scope === 'both-split') {
        if (photo.folder === 'folderA' && folderAFolder) {
          folderAFolder.file(outFilename, blob);
        } else if (photo.folder === 'folderB' && folderBFolder) {
          folderBFolder.file(outFilename, blob);
        } else if (unassignedFolder) {
          unassignedFolder.file(outFilename, blob);
        } else {
          zip.file(outFilename, blob);
        }
      } else if (scope === 'by-tags') {
        const primaryTag = sanitize(photo.tags[0] || 'Uncategorized');
        const tagFolder = zip.folder(primaryTag) || zip;
        tagFolder.file(outFilename, blob);
      } else if (scope === 'by-scenes') {
        const sceneName = sanitize(photo.scene || 'General_Scenes');
        const sceneFolder = zip.folder(sceneName) || zip;
        sceneFolder.file(outFilename, blob);
      } else {
        zip.file(outFilename, blob);
      }
    } catch (err) {
      console.error(`Failed rendering photo ${photo.name}:`, err);
    }
  }

  onProgress?.({
    current: total,
    total,
    currentName: 'Compressing high-resolution archive...',
    percentage: 86,
    stage: 'zipping',
  });

  const zipBlob = await zip.generateAsync(
    {
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 5 },
    },
    (metadata) => {
      onProgress?.({
        current: total,
        total,
        currentName: `Packaging ZIP archive (${Math.round(metadata.percent)}%)...`,
        percentage: 86 + Math.round(metadata.percent * 0.14),
        stage: 'zipping',
      });
    }
  );

  // Trigger browser download
  const dateStr = new Date().toISOString().slice(0, 10);
  let downloadFilename = `Photos_Export_${dateStr}.zip`;
  if (scope === 'both-split') {
    downloadFilename = `Split_Albums_${folderANameClean}_and_${folderBNameClean}_${dateStr}.zip`;
  } else if (scope === 'folderA-only') {
    downloadFilename = `${folderANameClean}_Watermarked_${dateStr}.zip`;
  } else if (scope === 'folderB-only') {
    downloadFilename = `${folderBNameClean}_Watermarked_${dateStr}.zip`;
  } else if (scope === 'by-tags') {
    downloadFilename = `Event_Tagged_Albums_${dateStr}.zip`;
  } else if (scope === 'by-scenes') {
    downloadFilename = `AI_Scene_Albums_${dateStr}.zip`;
  } else if (scope === 'selected-only') {
    downloadFilename = `Selected_${total}_Photos_Export_${dateStr}.zip`;
  }

  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = downloadFilename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);

  onProgress?.({
    current: total,
    total,
    currentName: 'Export Complete!',
    percentage: 100,
    stage: 'done',
  });
}
