import React, { useEffect, useState, useRef } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Star,
  Trash2,
  FolderSync,
  Layers,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Check,
  Eye,
  Sparkles,
} from 'lucide-react';
import { FolderConfig, FolderTarget, PhotoItem, WatermarkConfig } from '../types';
import { canvasToBlob, renderWatermarkedCanvas } from '../utils/watermarkEngine';

interface LightboxModalProps {
  photo: PhotoItem | null;
  allPhotos: PhotoItem[];
  folderConfig: FolderConfig;
  watermarkConfig: WatermarkConfig;
  onClose: () => void;
  onSelectPhoto: (photo: PhotoItem) => void;
  onSetFolder: (id: string, folder: FolderTarget) => void;
  onToggleFavorite: (id: string) => void;
  onTrashPhoto: (id: string) => void;
  onOpenRedEye?: (photo: PhotoItem) => void;
}

export const LightboxModal: React.FC<LightboxModalProps> = ({
  photo,
  allPhotos,
  folderConfig,
  watermarkConfig,
  onClose,
  onSelectPhoto,
  onSetFolder,
  onToggleFavorite,
  onTrashPhoto,
  onOpenRedEye,
}) => {
  const [showWatermark, setShowWatermark] = useState(true);
  const [watermarkedUrl, setWatermarkedUrl] = useState<string | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isExportingSingle, setIsExportingSingle] = useState(false);

  const activePhotos = allPhotos.filter((p) => !p.isTrashed);
  const currentIndex = photo ? activePhotos.findIndex((p) => p.id === photo.id) : -1;

  const basePhotoUrl = photo?.hasRedEyeCorrection && photo.redEyeData?.correctedUrl
    ? photo.redEyeData.correctedUrl
    : photo?.originalUrl || '';

  // Render watermarked preview whenever photo or watermark changes
  useEffect(() => {
    if (!photo || !basePhotoUrl) return;
    let isCurrent = true;

    renderWatermarkedCanvas(basePhotoUrl, watermarkConfig, Math.min(photo.width, 2400))
      .then((canvas) => {
        if (isCurrent) {
          setWatermarkedUrl(canvas.toDataURL('image/jpeg', 0.95));
        }
      })
      .catch((err) => console.error('Lightbox watermark error:', err));

    return () => {
      isCurrent = false;
    };
  }, [photo, basePhotoUrl, watermarkConfig]);

  // Keyboard navigation & quick shortcuts
  useEffect(() => {
    if (!photo) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && currentIndex < activePhotos.length - 1) {
        onSelectPhoto(activePhotos[currentIndex + 1]);
      }
      if (e.key === 'ArrowLeft' && currentIndex > 0) {
        onSelectPhoto(activePhotos[currentIndex - 1]);
      }
      if (e.key === '1') onSetFolder(photo.id, 'folderA');
      if (e.key === '2') onSetFolder(photo.id, 'folderB');
      if (e.key === '3' || e.key === '0') onSetFolder(photo.id, 'unassigned');
      if (e.key === 'f' || e.key === 'F') onToggleFavorite(photo.id);
      if (e.key === 'r' || e.key === 'R') {
        if (onOpenRedEye) onOpenRedEye(photo);
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        onTrashPhoto(photo.id);
        if (activePhotos.length > 1) {
          const nextIndex = Math.min(currentIndex, activePhotos.length - 2);
          onSelectPhoto(activePhotos[nextIndex >= 0 ? nextIndex : 0]);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [photo, currentIndex, activePhotos, onClose, onSelectPhoto, onSetFolder, onToggleFavorite, onTrashPhoto, onOpenRedEye]);

  if (!photo) return null;

  const handleDownloadSingle = async () => {
    setIsExportingSingle(true);
    try {
      const canvas = await renderWatermarkedCanvas(
        basePhotoUrl,
        showWatermark ? watermarkConfig : { ...watermarkConfig, opacity: 0 }
      );
      const blob = await canvasToBlob(canvas, 'image/jpeg', 0.96);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${photo.name.replace(/\.[^/.]+$/, '')}_${showWatermark ? 'watermarked' : 'original'}_master.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (err) {
      console.error('Download single error:', err);
    } finally {
      setIsExportingSingle(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/95 backdrop-blur-md animate-in fade-in duration-200">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-neutral-800/80 bg-neutral-950/80 px-6 py-3 text-white">
        <div className="flex items-center gap-3">
          <span className="font-bold text-sm text-neutral-200">{photo.name}</span>
          <span className="text-xs text-neutral-500 font-mono">
            {photo.width} × {photo.height}px • {photo.sizeFormatted}
          </span>
          <span className="rounded bg-neutral-800 px-2 py-0.5 text-xs text-neutral-400">
            {currentIndex + 1} of {activePhotos.length}
          </span>
          {photo.hasRedEyeCorrection && (
            <span className="flex items-center gap-1 rounded-full bg-red-950/80 border border-red-500/40 px-2 py-0.5 text-[10px] font-bold text-red-300">
              <Eye className="h-3 w-3 text-red-400" />
              <span>Red-Eye Fix Applied</span>
            </span>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Red-Eye Studio button */}
          {onOpenRedEye && (
            <button
              onClick={() => onOpenRedEye(photo)}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                photo.hasRedEyeCorrection
                  ? 'border-red-500/50 bg-red-500/20 text-red-300'
                  : 'border-neutral-700 bg-neutral-900 text-neutral-300 hover:border-red-500 hover:text-red-300'
              }`}
              title="Detect and reduce flash red-eye (Hotkey: R)"
            >
              <Eye className="h-3.5 w-3.5 text-red-400" />
              <span>Red-Eye Studio</span>
            </button>
          )}

          {/* Watermark Toggle */}
          <button
            onClick={() => setShowWatermark(!showWatermark)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              showWatermark
                ? 'border-amber-500/50 bg-amber-500/20 text-amber-300'
                : 'border-neutral-700 bg-neutral-900 text-neutral-400 hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Watermark {showWatermark ? 'ON' : 'OFF'}</span>
          </button>

          {/* Zoom controls */}
          <div className="hidden sm:flex items-center rounded-xl bg-neutral-900 border border-neutral-800 p-0.5">
            <button
              onClick={() => setZoomLevel((z) => Math.max(0.7, z - 0.25))}
              className="p-1.5 text-neutral-400 hover:text-white"
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="px-2 text-[11px] font-mono text-neutral-300">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              onClick={() => setZoomLevel((z) => Math.min(2.5, z + 0.25))}
              className="p-1.5 text-neutral-400 hover:text-white"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Download Single High-Res */}
          <button
            onClick={handleDownloadSingle}
            disabled={isExportingSingle}
            className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-neutral-950 hover:bg-amber-400 transition"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isExportingSingle ? 'Rendering...' : 'Save High-Res'}</span>
          </button>

          {/* Close */}
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-neutral-400 hover:bg-neutral-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Preview Area */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4">
        {/* Prev Button */}
        {currentIndex > 0 && (
          <button
            onClick={() => onSelectPhoto(activePhotos[currentIndex - 1])}
            className="absolute left-4 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-neutral-900/80 text-white backdrop-blur-md border border-neutral-700 shadow-xl transition hover:bg-neutral-800 hover:scale-105"
            title="Previous (Left Arrow)"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        {/* Photo Canvas / Image */}
        <div
          className="relative max-h-full max-w-full overflow-auto transition-transform duration-200"
          style={{ transform: `scale(${zoomLevel})` }}
        >
          <img
            src={showWatermark && watermarkedUrl ? watermarkedUrl : basePhotoUrl}
            alt={photo.name}
            className="max-h-[75vh] w-auto max-w-full rounded-lg object-contain shadow-2xl"
          />
        </div>

        {/* Next Button */}
        {currentIndex < activePhotos.length - 1 && (
          <button
            onClick={() => onSelectPhoto(activePhotos[currentIndex + 1])}
            className="absolute right-4 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-neutral-900/80 text-white backdrop-blur-md border border-neutral-700 shadow-xl transition hover:bg-neutral-800 hover:scale-105"
            title="Next (Right Arrow)"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>

      {/* Bottom Photographer Quick-Cull Bar */}
      <div className="flex flex-wrap items-center justify-between border-t border-neutral-800 bg-neutral-950/90 px-6 py-3">
        {/* Shortcut Legend */}
        <div className="hidden md:flex items-center gap-3 text-[11px] text-neutral-500 font-mono">
          <span>[1] Party A</span>
          <span>[2] Party B</span>
          <span>[F] Favorite</span>
          <span>[Del] Trash</span>
          <span>[←/→] Navigate</span>
        </div>

        {/* Curation Controls */}
        <div className="flex items-center gap-3 mx-auto md:mx-0">
          {/* Party A Assign */}
          <button
            onClick={() => onSetFolder(photo.id, 'folderA')}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold transition ${
              photo.folder === 'folderA'
                ? 'bg-amber-500 text-neutral-950 ring-2 ring-amber-400/50'
                : 'bg-neutral-900 border border-neutral-700 text-neutral-300 hover:border-amber-500 hover:text-amber-400'
            }`}
          >
            <FolderSync className="h-3.5 w-3.5" />
            <span>{folderConfig.folderAName || 'Party A'}</span>
            {photo.folder === 'folderA' && <Check className="h-3.5 w-3.5" />}
          </button>

          {/* Party B Assign */}
          <button
            onClick={() => onSetFolder(photo.id, 'folderB')}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold transition ${
              photo.folder === 'folderB'
                ? 'bg-blue-500 text-neutral-950 ring-2 ring-blue-400/50'
                : 'bg-neutral-900 border border-neutral-700 text-neutral-300 hover:border-blue-500 hover:text-blue-400'
            }`}
          >
            <FolderSync className="h-3.5 w-3.5" />
            <span>{folderConfig.folderBName || 'Party B'}</span>
            {photo.folder === 'folderB' && <Check className="h-3.5 w-3.5" />}
          </button>

          {/* Favorite */}
          <button
            onClick={() => onToggleFavorite(photo.id)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              photo.isFavorite
                ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                : 'border-neutral-700 bg-neutral-900 text-neutral-400 hover:text-white'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${photo.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
            <span>{photo.isFavorite ? 'Starred' : 'Star'}</span>
          </button>

          {/* Trash */}
          <button
            onClick={() => {
              onTrashPhoto(photo.id);
              if (activePhotos.length > 1) {
                const nextIndex = Math.min(currentIndex, activePhotos.length - 2);
                onSelectPhoto(activePhotos[nextIndex >= 0 ? nextIndex : 0]);
              } else {
                onClose();
              }
            }}
            className="flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/20 transition"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Trash Bad Photo</span>
          </button>
        </div>
      </div>
    </div>
  );
};
