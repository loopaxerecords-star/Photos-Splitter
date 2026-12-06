import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Download,
  FolderSync,
  Sparkles,
  CheckCircle2,
  X,
  Layers,
  Smartphone,
  Globe,
  Share2,
  Sliders,
  AlertCircle,
  FileArchive,
} from 'lucide-react';
import { EXPORT_PRESETS } from '../data/samplePhotos';
import { ExportPreset, FolderConfig, PhotoItem, WatermarkConfig } from '../types';
import { ExportProgress, ExportScope, exportPhotosToZip } from '../utils/exportZip';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  photos: PhotoItem[];
  watermarkConfig: WatermarkConfig;
  folderConfig: FolderConfig;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  photos,
  watermarkConfig,
  folderConfig,
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('original-full');
  const [scope, setScope] = useState<ExportScope>('both-split');
  const [includeWatermark, setIncludeWatermark] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);

  if (!isOpen) return null;

  const activePhotos = photos.filter((p) => !p.isTrashed);
  const folderACount = activePhotos.filter((p) => p.folder === 'folderA').length;
  const folderBCount = activePhotos.filter((p) => p.folder === 'folderB').length;

  const selectedPreset =
    EXPORT_PRESETS.find((p) => p.id === selectedPresetId) || EXPORT_PRESETS[0];

  const getTargetCount = () => {
    if (scope === 'folderA-only') return folderACount;
    if (scope === 'folderB-only') return folderBCount;
    return activePhotos.length;
  };

  const handleStartExport = async () => {
    setIsExporting(true);
    try {
      await exportPhotosToZip(
        photos,
        watermarkConfig,
        selectedPreset as ExportPreset,
        folderConfig,
        scope,
        undefined, // selectedIds
        (prog) => {
          setProgress(prog);
          if (prog.stage === 'done') {
            try {
              confetti({
                particleCount: 80,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#F59E0B', '#3B82F6', '#10B981', '#FFFFFF'],
              });
            } catch {
              // ignore
            }
          }
        },
        includeWatermark
      );
    } catch (err: any) {
      console.error('Export error:', err);
      alert(`Export failed: ${err.message || 'Unknown error'}`);
    } finally {
      setIsExporting(false);
    }
  };

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Sparkles':
        return <Sparkles className="h-4 w-4 text-amber-400" />;
      case 'Smartphone':
        return <Smartphone className="h-4 w-4 text-pink-400" />;
      case 'Globe':
        return <Globe className="h-4 w-4 text-emerald-400" />;
      case 'Share2':
        return <Share2 className="h-4 w-4 text-blue-400" />;
      default:
        return <Layers className="h-4 w-4 text-amber-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040917]/85 p-4 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#1E366E] bg-[#0B1736] shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#1E366E] bg-[#071026] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-neutral-950 shadow-md">
              <Download className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-['Outfit'] sm:text-lg">
                Export High-Resolution ZIP Archive
              </h2>
              <p className="text-xs text-neutral-400">
                Watermarked • Split into Folders • Ready for Client Delivery
              </p>
            </div>
          </div>

          {!isExporting && (
            <button
              onClick={onClose}
              className="rounded-xl p-2 text-neutral-400 hover:bg-neutral-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Export Scope Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-2.5">
              1. Choose Folder Packaging Structure
            </label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {/* Dual Split */}
              <button
                id="scope-both-split"
                disabled={isExporting}
                onClick={() => setScope('both-split')}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                  scope === 'both-split'
                    ? 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/50'
                    : 'border-neutral-800 bg-neutral-950 text-neutral-400 hover:border-neutral-700'
                }`}
              >
                <FolderSync className="h-5 w-5 text-amber-400 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-white">
                    Dual Split Subdirectories (Recommended)
                  </p>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Creates organized subfolders <code className="text-amber-300">/{folderConfig.folderAName || 'Party_A'}</code> and <code className="text-blue-300">/{folderConfig.folderBName || 'Party_B'}</code> inside one clean ZIP.
                  </p>
                </div>
              </button>

              {/* Folder A Only */}
              <button
                id="scope-folderA-only"
                disabled={isExporting}
                onClick={() => setScope('folderA-only')}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                  scope === 'folderA-only'
                    ? 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/50'
                    : 'border-neutral-800 bg-neutral-950 text-neutral-400 hover:border-neutral-700'
                }`}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold mt-0.5">
                  A
                </span>
                <div>
                  <p className="text-xs font-bold text-white">
                    {folderConfig.folderAName || 'Party A'} Only ({folderACount} photos)
                  </p>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Export standalone archive strictly for Party A's private gallery.
                  </p>
                </div>
              </button>

              {/* Folder B Only */}
              <button
                id="scope-folderB-only"
                disabled={isExporting}
                onClick={() => setScope('folderB-only')}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                  scope === 'folderB-only'
                    ? 'border-blue-500 bg-blue-500/10 ring-1 ring-blue-500/50'
                    : 'border-neutral-800 bg-neutral-950 text-neutral-400 hover:border-neutral-700'
                }`}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold mt-0.5">
                  B
                </span>
                <div>
                  <p className="text-xs font-bold text-white">
                    {folderConfig.folderBName || 'Party B'} Only ({folderBCount} photos)
                  </p>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Export standalone archive strictly for Party B's private gallery.
                  </p>
                </div>
              </button>

              {/* Flat All */}
              <button
                id="scope-all-flat"
                disabled={isExporting}
                onClick={() => setScope('all-flat')}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                  scope === 'all-flat'
                    ? 'border-neutral-400 bg-neutral-800 ring-1 ring-neutral-400'
                    : 'border-neutral-800 bg-neutral-950 text-neutral-400 hover:border-neutral-700'
                }`}
              >
                <FileArchive className="h-5 w-5 text-neutral-400 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-white">
                    All Photos Single Flat Folder ({activePhotos.length} photos)
                  </p>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    All watermarked photos exported directly into root of ZIP.
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Preset Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-2.5">
              2. Select Resolution & Platform Preset
            </label>
            <div className="space-y-2">
              {EXPORT_PRESETS.map((preset) => (
                <div
                  key={preset.id}
                  onClick={() => !isExporting && setSelectedPresetId(preset.id)}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition ${
                    selectedPresetId === preset.id
                      ? 'border-amber-500 bg-amber-500/10'
                      : 'border-neutral-800 bg-neutral-950 hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 border border-neutral-800">
                      {getIcon(preset.iconName)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-bold text-white">{preset.name}</p>
                        <span className="rounded bg-neutral-800 px-1.5 py-0.2 text-[10px] font-mono text-neutral-300">
                          {preset.format.replace('image/', '').toUpperCase()}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400">{preset.description}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[11px] font-bold text-amber-400">
                      {preset.aspectLabel || '100% Native Camera Res'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Watermark Confirmation Badge & Toggle */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className={`h-2.5 w-2.5 rounded-full ${includeWatermark ? 'bg-emerald-400 animate-pulse' : 'bg-neutral-600'}`} />
              <div>
                <p className="text-xs font-semibold text-neutral-200">
                  {includeWatermark ? `Watermark Active: "${watermarkConfig.text || 'Custom Logo'}"` : 'Clean Export (No Watermark)'}
                </p>
                <p className="text-[11px] text-neutral-500">
                  {includeWatermark ? `Applied at ${Math.round(watermarkConfig.opacity * 100)}% opacity • ${watermarkConfig.position}` : 'Exporting pristine unwatermarked master files'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 text-xs text-neutral-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeWatermark}
                  onChange={(e) => setIncludeWatermark(e.target.checked)}
                  className="rounded border-neutral-700 bg-neutral-900 text-amber-500"
                />
                <span>Include Watermark</span>
              </label>
              <span className="text-xs font-mono text-neutral-400 border-l border-neutral-800 pl-3">
                {getTargetCount()} photos
              </span>
            </div>
          </div>

          {/* Realtime Progress Bar when Exporting */}
          {isExporting && progress && (
            <div className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-950/20 p-4 animate-in fade-in">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 animate-spin" />
                  {progress.currentName}
                </span>
                <span className="font-mono text-amber-400">{progress.percentage}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-800">
                <div
                  style={{ width: `${progress.percentage}%` }}
                  className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-200"
                />
              </div>
              <p className="text-[11px] text-neutral-400">
                Rendering full-resolution canvases and encoding files. Your download will trigger automatically once finished.
              </p>
            </div>
          )}

          {progress?.stage === 'done' && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Archive downloaded successfully! Ready to share with clients.</span>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-neutral-800 bg-neutral-950/80 px-6 py-4">
          <button
            onClick={onClose}
            disabled={isExporting}
            className="rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-2 text-xs font-semibold text-neutral-300 hover:bg-neutral-800 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            id="btn-confirm-export"
            disabled={isExporting || getTargetCount() === 0}
            onClick={handleStartExport}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 px-6 py-2 text-xs font-bold text-neutral-950 shadow-lg shadow-amber-500/20 hover:brightness-110 active:scale-95 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>
              {isExporting
                ? 'Processing & Zipping...'
                : `Export ${getTargetCount()} Photos (.ZIP)`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
