import React from 'react';
import {
  Camera,
  FolderSync,
  Trash2,
  Download,
  Sliders,
  HardDrive,
  HelpCircle,
} from 'lucide-react';
import { FolderConfig, PhotoItem } from '../types';

interface HeaderProps {
  photos: PhotoItem[];
  folderConfig: FolderConfig;
  activeTab: 'gallery' | 'splitter' | 'watermark';
  setActiveTab: (tab: 'gallery' | 'splitter' | 'watermark') => void;
  onOpenTrash: () => void;
  onOpenExport: () => void;
  onOpenGoogleDrive?: () => void;
  onOpenTour?: () => void;
  onLoadSamples?: () => void;
  hasPhotos: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  photos,
  activeTab,
  setActiveTab,
  onOpenTrash,
  onOpenExport,
  onOpenGoogleDrive,
  onOpenTour,
}) => {
  const activePhotos = photos.filter((p) => !p.isTrashed);
  const trashedCount = photos.filter((p) => p.isTrashed).length;
  const folderACount = activePhotos.filter((p) => p.folder === 'folderA').length;
  const folderBCount = activePhotos.filter((p) => p.folder === 'folderB').length;

  return (
    <header className="sticky top-0 z-30 border-b border-[#1E366E] bg-[#071026]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand & Title */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 shadow-lg shadow-amber-500/20">
            <Camera className="h-5 w-5 text-slate-950" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white font-['Outfit'] sm:text-xl">
                Photos Splitter
              </h1>
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-400 border border-amber-500/30">
                STUDIO
              </span>
            </div>
            <p className="text-xs text-blue-200/70">
              Batch Watermark • Dual-Folder Splitter • High-Res Export
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center rounded-xl bg-[#0B1736]/90 p-1 border border-[#1E366E]">
          <button
            id="tab-gallery"
            onClick={() => setActiveTab('gallery')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              activeTab === 'gallery'
                ? 'bg-[#172C63] text-white shadow-sm border border-blue-500/30'
                : 'text-blue-200/75 hover:text-white'
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Gallery</span>
            {activePhotos.length > 0 && (
              <span className="ml-1 rounded-full bg-blue-900/80 px-1.5 py-0.2 text-[10px] text-blue-100">
                {activePhotos.length}
              </span>
            )}
          </button>

          <button
            id="tab-splitter"
            onClick={() => setActiveTab('splitter')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              activeTab === 'splitter'
                ? 'bg-[#172C63] text-white shadow-sm border border-blue-500/30'
                : 'text-blue-200/75 hover:text-white'
            }`}
          >
            <FolderSync className="h-3.5 w-3.5 text-amber-400" />
            <span>Album Splitter</span>
            {activePhotos.length > 0 && (
              <span className="ml-1 rounded-full bg-amber-500/20 px-1.5 py-0.2 text-[10px] font-semibold text-amber-300">
                {folderACount}:{folderBCount}
              </span>
            )}
          </button>

          <button
            id="tab-watermark"
            onClick={() => setActiveTab('watermark')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              activeTab === 'watermark'
                ? 'bg-[#172C63] text-white shadow-sm border border-blue-500/30'
                : 'text-blue-200/75 hover:text-white'
            }`}
          >
            <Sliders className="h-3.5 w-3.5 text-amber-400" />
            <span>Watermark Designer</span>
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {onOpenGoogleDrive && (
            <button
              id="btn-header-gdrive"
              onClick={onOpenGoogleDrive}
              className="flex items-center gap-1.5 rounded-xl border border-[#1E366E] bg-[#0E1D45] px-3 py-1.5 text-xs font-semibold text-blue-100 transition hover:border-amber-500/50 hover:bg-[#15295E] hover:text-amber-300"
              title="Import photos from Google Drive"
            >
              <HardDrive className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">Drive Import</span>
            </button>
          )}

          <button
            id="btn-open-trash"
            onClick={onOpenTrash}
            className="relative flex items-center gap-1.5 rounded-xl border border-[#1E366E] bg-[#0E1D45] px-3 py-1.5 text-xs font-medium text-blue-100 transition-colors hover:border-red-400/50 hover:bg-[#15295E] hover:text-red-300"
            title="Open Trash Bin for culled photos"
          >
            <Trash2 className="h-3.5 w-3.5 text-blue-300/80 group-hover:text-red-400" />
            <span className="hidden sm:inline">Trash Bin</span>
            {trashedCount > 0 && (
              <span className="rounded-full bg-red-500/20 px-1.5 py-0.2 text-[10px] font-bold text-red-400 border border-red-500/30">
                {trashedCount}
              </span>
            )}
          </button>

          {onOpenTour && (
            <button
              id="btn-open-tour"
              onClick={onOpenTour}
              className="flex items-center gap-1.5 rounded-xl border border-[#1E366E] bg-[#0E1D45] px-3 py-1.5 text-xs font-semibold text-blue-100 transition hover:border-blue-400/60 hover:bg-[#15295E] hover:text-white"
              title="Open Interactive Tour Guide & Contextual Help"
            >
              <HelpCircle className="h-3.5 w-3.5 text-sky-400" />
              <span className="hidden md:inline">Tour & Help</span>
            </button>
          )}

          <button
            id="btn-open-export"
            disabled={activePhotos.length === 0}
            onClick={onOpenExport}
            className={`flex items-center gap-2 rounded-xl px-4 py-1.5 text-xs font-bold transition-all shadow-md ${
              activePhotos.length > 0
                ? 'bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 text-slate-950 hover:shadow-amber-500/20 hover:brightness-110 active:scale-95'
                : 'cursor-not-allowed bg-[#112250] text-blue-300/40 border border-[#1E366E]'
            }`}
          >
            <Download className="h-4 w-4" />
            <span>Export High-Res ZIP</span>
          </button>
        </div>
      </div>
    </header>
  );
};

