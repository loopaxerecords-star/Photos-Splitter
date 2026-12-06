import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Layers,
  Sparkles,
  Download,
  CheckCircle2,
  X,
  Eye,
  Sliders,
  Tag,
  FolderSync,
  FolderArchive,
  RefreshCw,
  Zap,
  Check,
  Smartphone,
  Globe,
  Share2,
} from 'lucide-react';
import { EXPORT_PRESETS, POPULAR_TAGS } from '../data/samplePhotos';
import { ExportPreset, FolderConfig, FolderTarget, PhotoItem, WatermarkConfig } from '../types';
import { ExportProgress, exportPhotosToZip } from '../utils/exportZip';
import { renderWatermarkedCanvas } from '../utils/watermarkEngine';

interface BatchProcessingModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedPhotos: PhotoItem[];
  allPhotos: PhotoItem[];
  watermarkConfig: WatermarkConfig;
  folderConfig: FolderConfig;
  onBatchUpdateTags: (ids: string[], tagsToAdd: string[], tagsToRemove?: string[]) => void;
  onBatchSetFolder: (ids: string[], folder: FolderTarget) => void;
  onBatchToggleFavorite: (ids: string[], state: boolean) => void;
}

export const BatchProcessingModal: React.FC<BatchProcessingModalProps> = ({
  isOpen,
  onClose,
  selectedPhotos,
  allPhotos,
  watermarkConfig,
  folderConfig,
  onBatchUpdateTags,
  onBatchSetFolder,
  onBatchToggleFavorite,
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('original-full');
  const [applyWatermark, setApplyWatermark] = useState(true);
  const [targetFolder, setTargetFolder] = useState<string>('keep');
  const [newTagInput, setNewTagInput] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);

  // Live preview for selected items
  const [previewThumbs, setPreviewThumbs] = useState<{ [id: string]: string }>({});
  const [previewingId, setPreviewingId] = useState<string>(selectedPhotos[0]?.id || '');
  const [isRenderingPreviews, setIsRenderingPreviews] = useState(false);

  const selectedPreset =
    EXPORT_PRESETS.find((p) => p.id === selectedPresetId) || EXPORT_PRESETS[0];

  // Generate real-time watermarked thumbnails for the selected photos
  useEffect(() => {
    if (!isOpen || selectedPhotos.length === 0) return;

    let isMounted = true;
    setIsRenderingPreviews(true);

    const generateBatchThumbs = async () => {
      const thumbsMap: { [id: string]: string } = {};
      // Render max 8 previews for speed
      const batchToPreview = selectedPhotos.slice(0, 8);

      for (const p of batchToPreview) {
        try {
          const baseSrc = p.hasRedEyeCorrection && p.redEyeData?.correctedUrl
            ? p.redEyeData.correctedUrl
            : p.originalUrl;

          const canvas = await renderWatermarkedCanvas(
            baseSrc,
            applyWatermark ? watermarkConfig : { ...watermarkConfig, opacity: 0 },
            480,
            320,
            p.name
          );
          if (isMounted) {
            thumbsMap[p.id] = canvas.toDataURL('image/jpeg', 0.85);
          }
        } catch (e) {
          console.warn('Batch thumb preview failed:', e);
        }
      }

      if (isMounted) {
        setPreviewThumbs(thumbsMap);
        setIsRenderingPreviews(false);
      }
    };

    generateBatchThumbs();

    return () => {
      isMounted = false;
    };
  }, [isOpen, selectedPhotos, watermarkConfig, applyWatermark]);

  if (!isOpen) return null;

  const handleApplyBatchFolder = (f: FolderTarget | 'keep') => {
    if (f !== 'keep') {
      const ids = selectedPhotos.map((p) => p.id);
      onBatchSetFolder(ids, f);
      setTargetFolder(f);
    }
  };

  const handleAddTagToBatch = (tagToAdd: string) => {
    if (!tagToAdd.trim()) return;
    const clean = tagToAdd.trim().replace(/^#/, '');
    const ids = selectedPhotos.map((p) => p.id);
    onBatchUpdateTags(ids, [clean]);
    setNewTagInput('');
  };

  const handleStartBatchExport = async () => {
    if (selectedPhotos.length === 0) return;
    setIsExporting(true);
    try {
      const ids = selectedPhotos.map((p) => p.id);
      await exportPhotosToZip(
        allPhotos,
        watermarkConfig,
        selectedPreset as ExportPreset,
        folderConfig,
        'selected-only',
        ids,
        (prog) => {
          setProgress(prog);
          if (prog.stage === 'done') {
            try {
              confetti({
                particleCount: 80,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#4D7CFF', '#F59E0B', '#10B981', '#FFFFFF'],
              });
            } catch {
              // ignore
            }
          }
        },
        applyWatermark
      );
    } catch (err: any) {
      console.error('Batch export failed:', err);
      alert(`Batch Export failed: ${err.message || 'Unknown error'}`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040917]/85 p-4 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#1E366E] bg-[#071026] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1E366E] px-6 py-4 bg-[#0B1736]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#4D7CFF]/15 text-[#4D7CFF] border border-[#4D7CFF]/30">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white font-['Outfit'] sm:text-lg">
                  Simultaneous Batch Watermarking & High-Res Processor
                </h2>
                <span className="rounded bg-[#4D7CFF]/20 border border-[#4D7CFF]/40 px-2 py-0.5 text-[10px] font-mono font-bold text-[#88A8FF]">
                  {selectedPhotos.length} Photos Selected
                </span>
              </div>
              <p className="text-xs text-[#888888]">
                Apply customized watermark brandings, bulk tags, and export high-res masters simultaneously.
              </p>
            </div>
          </div>

          {!isExporting && (
            <button
              onClick={onClose}
              className="rounded-md border border-[#333333] p-1.5 text-[#888888] hover:bg-[#1A1A1A] hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Selected Photos Preview Reel */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-[#555555]">
                Selected Photos ({selectedPhotos.length}) • Watermarked Live Previews
              </label>
              {isRenderingPreviews && (
                <span className="text-[11px] text-[#4D7CFF] animate-pulse">Rendering batch previews...</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-4 max-h-48 overflow-y-auto p-1">
              {selectedPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="group relative flex flex-col overflow-hidden rounded-lg border border-[#222222] bg-[#151515] transition hover:border-[#4D7CFF]"
                >
                  <div className="relative aspect-[3/2] w-full overflow-hidden bg-black">
                    <img
                      src={previewThumbs[photo.id] || photo.originalUrl}
                      alt={photo.name}
                      className="h-full w-full object-cover"
                    />
                    {applyWatermark && (
                      <div className="absolute bottom-1.5 right-1.5 text-[8px] font-light text-white/50 bg-black/40 px-1 rounded pointer-events-none">
                        © {watermarkConfig.text.replace(/^©\s*/, '') || 'Watermarked'}
                      </div>
                    )}
                  </div>
                  <div className="p-1.5 bg-[#111111] border-t border-[#222222] text-[10px] truncate text-[#AAAAAA]">
                    {photo.name}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Dual Column: Left Watermark Settings, Right Batch Metadata & Output */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Left Box: Active Watermark Configuration */}
            <div className="rounded-lg border border-[#222222] bg-[#111111] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[#222222] pb-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#4D7CFF]" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">
                    Watermark Branding
                  </span>
                </div>
                <label className="flex items-center gap-2 text-xs text-[#E0E0E0] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applyWatermark}
                    onChange={(e) => setApplyWatermark(e.target.checked)}
                    className="h-4 w-4 rounded border-[#333333] bg-[#0A0A0A] text-[#4D7CFF] focus:ring-[#4D7CFF]"
                  />
                  <span>Apply Watermark</span>
                </label>
              </div>

              {applyWatermark ? (
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-[#888888]">
                    <span>Text Stamp:</span>
                    <strong className="text-white">{watermarkConfig.text || 'Custom Signature'}</strong>
                  </div>
                  <div className="flex justify-between text-[#888888]">
                    <span>Position:</span>
                    <strong className="text-white capitalize">{watermarkConfig.position}</strong>
                  </div>
                  <div className="flex justify-between text-[#888888]">
                    <span>Font & Style:</span>
                    <strong className="text-white capitalize">{watermarkConfig.style}</strong>
                  </div>
                  <div className="flex justify-between text-[#888888]">
                    <span>Opacity:</span>
                    <strong className="text-[#4D7CFF] font-mono">{Math.round(watermarkConfig.opacity * 100)}%</strong>
                  </div>
                  <div className="flex justify-between text-[#888888]">
                    <span>Scale:</span>
                    <strong className="text-[#4D7CFF] font-mono">{watermarkConfig.fontSizePercent}% edge</strong>
                  </div>
                  <p className="text-[11px] text-[#666666] pt-1">
                    To modify font, colors, or logo uploads, switch to the "Watermark" tab anytime.
                  </p>
                </div>
              ) : (
                <p className="text-xs text-[#666666] italic py-2">
                  Watermark is currently bypassed. Photos will be exported in original clean quality.
                </p>
              )}
            </div>

            {/* Right Box: Batch Folder & Tag Assignment */}
            <div className="rounded-lg border border-[#222222] bg-[#111111] p-4 space-y-3">
              <div className="flex items-center gap-2 border-b border-[#222222] pb-2.5">
                <Tag className="h-4 w-4 text-[#4D7CFF]" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Bulk Folder & Tag Assignment
                </span>
              </div>

              {/* Folder Selector */}
              <div>
                <label className="block text-[10px] uppercase font-bold text-[#555555] mb-1">
                  Assign All Selected to Folder:
                </label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleApplyBatchFolder('folderA')}
                    className="flex-1 rounded bg-blue-600/20 border border-blue-500/40 py-1 text-xs font-bold text-[#88A8FF] hover:bg-blue-600 hover:text-white"
                  >
                    {folderConfig.folderAName || 'Folder A'}
                  </button>
                  <button
                    onClick={() => handleApplyBatchFolder('folderB')}
                    className="flex-1 rounded bg-amber-600/20 border border-amber-500/40 py-1 text-xs font-bold text-amber-300 hover:bg-amber-600 hover:text-white"
                  >
                    {folderConfig.folderBName || 'Folder B'}
                  </button>
                  <button
                    onClick={() => handleApplyBatchFolder('unassigned')}
                    className="rounded bg-[#1A1A1A] border border-[#333333] px-2 py-1 text-xs text-[#888888] hover:text-white"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {/* Tag Adder */}
              <div>
                <label className="block text-[10px] uppercase font-bold text-[#555555] mb-1">
                  Add Tag to All Selected:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddTagToBatch(newTagInput)}
                    placeholder="e.g. Highlights, Ceremony..."
                    className="flex-1 rounded border border-[#333333] bg-[#0A0A0A] px-2.5 py-1 text-xs text-white placeholder-[#555555] focus:border-[#4D7CFF] focus:outline-none"
                  />
                  <button
                    onClick={() => handleAddTagToBatch(newTagInput)}
                    className="rounded bg-[#1A1A1A] border border-[#333333] px-3 py-1 text-xs font-bold text-white hover:border-[#4D7CFF]"
                  >
                    Add
                  </button>
                </div>
                {/* Popular tag chips */}
                <div className="flex flex-wrap gap-1 mt-2">
                  {POPULAR_TAGS.slice(0, 6).map((t) => (
                    <button
                      key={t}
                      onClick={() => handleAddTagToBatch(t)}
                      className="rounded bg-[#151515] px-1.5 py-0.5 text-[9px] font-mono text-[#888888] hover:text-white hover:bg-[#222222]"
                    >
                      +{t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Export Preset Selection */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-[#555555] mb-2">
              High-Resolution Export Format Preset
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
              {EXPORT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedPresetId(p.id)}
                  className={`flex flex-col rounded-lg border p-2.5 text-left transition ${
                    selectedPresetId === p.id
                      ? 'border-[#4D7CFF] bg-[#4D7CFF]/15'
                      : 'border-[#222222] bg-[#111111] hover:border-[#333333]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white">{p.name}</span>
                    {selectedPresetId === p.id && <Check className="h-3.5 w-3.5 text-[#4D7CFF]" />}
                  </div>
                  <p className="text-[10px] text-[#888888] line-clamp-2">{p.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Progress Indicator */}
          {isExporting && (
            <div className="rounded-lg border border-[#4D7CFF]/30 bg-[#111111] p-4 space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-white">{progress?.currentName || 'Processing Batch...'}</span>
                <span className="font-mono text-[#4D7CFF]">{progress?.percentage || 0}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1A1A1A]">
                <div
                  style={{ width: `${progress?.percentage || 0}%` }}
                  className="h-full bg-gradient-to-r from-[#4D7CFF] to-[#88A8FF] transition-all duration-200"
                />
              </div>
              {progress?.speedPhotosPerSec && (
                <p className="text-[10px] font-mono text-[#888888] text-right">
                  Speed: {progress.speedPhotosPerSec} photos/sec
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-[#222222] bg-[#0D0D0D] px-6 py-4">
          <div className="text-xs text-[#888888]">
            Selected: <strong className="text-white font-mono">{selectedPhotos.length}</strong> photos
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              disabled={isExporting}
              className="rounded-md border border-[#333333] px-4 py-2 text-xs font-semibold text-[#888888] hover:text-white"
            >
              Cancel
            </button>

            <button
              disabled={isExporting || selectedPhotos.length === 0}
              onClick={handleStartBatchExport}
              className={`flex items-center gap-2 rounded-md px-6 py-2 text-xs font-bold uppercase tracking-wider transition ${
                isExporting || selectedPhotos.length === 0
                  ? 'cursor-not-allowed bg-[#1A1A1A] text-[#555555] border border-[#222222]'
                  : 'bg-white text-black hover:bg-[#E0E0E0] active:scale-95 shadow-md shadow-white/10'
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isExporting ? 'Packaging ZIP...' : 'Export Selected Batch ZIP'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
