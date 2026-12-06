import React, { useState } from 'react';
import {
  FolderSync,
  Trash2,
  Star,
  CheckSquare,
  Square,
  SlidersHorizontal,
  Layers,
  Sparkles,
  Zap,
  Filter,
  Tag,
  Search,
  Check,
  Eye,
} from 'lucide-react';
import { FolderConfig, FolderTarget, PhotoItem, ViewFilter } from '../types';
import { PhotoCard } from './PhotoCard';

interface PhotoGridProps {
  photos: PhotoItem[];
  folderConfig: FolderConfig;
  filter: ViewFilter;
  setFilter: (f: ViewFilter) => void;
  selectedIds: string[];
  setSelectedIds: React.Dispatch<React.SetStateAction<string[]>>;
  onSetFolder: (id: string, folder: FolderTarget) => void;
  onBatchSetFolder: (ids: string[], folder: FolderTarget) => void;
  onToggleFavorite: (id: string) => void;
  onTrashPhoto: (id: string) => void;
  onBatchTrash: (ids: string[]) => void;
  onOpenLightbox: (photo: PhotoItem) => void;
  onOpenBatchProcessor: (selectedIds: string[]) => void;
  onOpenRedEye?: (photo: PhotoItem) => void;
  onBatchRedEyeFix?: (selectedIds: string[]) => void;
  watermarkText?: string;
}

export const PhotoGrid: React.FC<PhotoGridProps> = ({
  photos,
  folderConfig,
  filter,
  setFilter,
  selectedIds,
  setSelectedIds,
  onSetFolder,
  onBatchSetFolder,
  onToggleFavorite,
  onTrashPhoto,
  onBatchTrash,
  onOpenLightbox,
  onOpenBatchProcessor,
  onOpenRedEye,
  onBatchRedEyeFix,
  watermarkText,
}) => {
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [sceneFilter, setSceneFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const activePhotos = photos.filter((p) => !p.isTrashed);

  // Extract unique tags and scenes
  const allTags = Array.from(new Set(activePhotos.flatMap((p) => p.tags || []).filter(Boolean)));
  const allScenes = Array.from(new Set(activePhotos.map((p) => p.scene).filter(Boolean))) as string[];

  // Compute filtered list
  const filteredPhotos = activePhotos.filter((p) => {
    // Folder / view filter
    if (filter === 'folderA' && p.folder !== 'folderA') return false;
    if (filter === 'folderB' && p.folder !== 'folderB') return false;
    if (filter === 'unassigned' && p.folder !== 'unassigned') return false;
    if (filter === 'favorites' && !p.isFavorite) return false;
    if (filter === 'redeye' && !p.hasRedEyeCorrection) return false;

    // Tag filter
    if (tagFilter !== 'all' && (!p.tags || !p.tags.includes(tagFilter))) return false;

    // Scene filter
    if (sceneFilter !== 'all' && p.scene !== sceneFilter) return false;

    // Text search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchName = p.name.toLowerCase().includes(q);
      const matchTag = p.tags?.some((t) => t.toLowerCase().includes(q));
      const matchScene = p.scene?.toLowerCase().includes(q);
      if (!matchName && !matchTag && !matchScene) return false;
    }

    return true;
  });

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filteredPhotos.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredPhotos.map((p) => p.id));
    }
  };

  const folderACount = activePhotos.filter((p) => p.folder === 'folderA').length;
  const folderBCount = activePhotos.filter((p) => p.folder === 'folderB').length;
  const unassignedCount = activePhotos.filter((p) => p.folder === 'unassigned').length;
  const favCount = activePhotos.filter((p) => p.isFavorite).length;
  const redEyeFixedCount = activePhotos.filter((p) => p.hasRedEyeCorrection).length;

  return (
    <div className="space-y-4">
      {/* Filter and Batch Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E366E] bg-[#0B1736] p-3 shadow-xl">
        {/* Main Folder Filters */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
          <button
            onClick={() => setFilter('all')}
            className={`rounded-md px-3 py-1.5 transition ${
              filter === 'all'
                ? 'bg-[#172C63] text-white font-bold shadow-sm border border-blue-500/30'
                : 'text-blue-200/70 hover:text-white hover:bg-[#112250]'
            }`}
          >
            All Active ({activePhotos.length})
          </button>

          <button
            onClick={() => setFilter('folderA')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 transition ${
              filter === 'folderA'
                ? 'bg-blue-600/20 text-[#88A8FF] font-bold border border-blue-500/40'
                : 'text-blue-200/70 hover:text-[#88A8FF] hover:bg-[#112250]'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-blue-500" />
            <span>{folderConfig.folderAName || 'Folder A'}</span>
            <span className="font-mono">({folderACount})</span>
          </button>

          <button
            onClick={() => setFilter('folderB')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 transition ${
              filter === 'folderB'
                ? 'bg-amber-600/20 text-amber-300 font-bold border border-amber-500/40'
                : 'text-blue-200/70 hover:text-amber-300 hover:bg-[#112250]'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <span>{folderConfig.folderBName || 'Folder B'}</span>
            <span className="font-mono">({folderBCount})</span>
          </button>

          {unassignedCount > 0 && (
            <button
              onClick={() => setFilter('unassigned')}
              className={`rounded-md px-3 py-1.5 transition ${
                filter === 'unassigned'
                  ? 'bg-[#172C63] text-white font-bold border border-blue-500/30'
                  : 'text-blue-200/60 hover:text-white'
              }`}
            >
              Unassigned ({unassignedCount})
            </button>
          )}

          {favCount > 0 && (
            <button
              onClick={() => setFilter('favorites')}
              className={`flex items-center gap-1 rounded-md px-3 py-1.5 transition ${
                filter === 'favorites'
                  ? 'bg-amber-500/20 text-amber-300 font-bold'
                  : 'text-blue-200/70 hover:text-amber-300'
              }`}
            >
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              <span>Starred ({favCount})</span>
            </button>
          )}

          {redEyeFixedCount > 0 && (
            <button
              onClick={() => setFilter('redeye')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 transition ${
                filter === 'redeye'
                  ? 'bg-red-500/20 text-red-300 font-bold border border-red-500/40'
                  : 'text-blue-200/70 hover:text-red-300'
              }`}
            >
              <Eye className="h-3 w-3 text-red-400" />
              <span>Red-Eye Fixed ({redEyeFixedCount})</span>
            </button>
          )}
        </div>

        {/* Search & Secondary Filter Dropdowns */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Tag Filter */}
          {allTags.length > 0 && (
            <select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className="rounded-md border border-[#1E366E] bg-[#071026] px-2.5 py-1 text-xs text-white focus:border-[#4D7CFF] focus:outline-none"
            >
              <option value="all">All Tags ({allTags.length})</option>
              {allTags.map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>
          )}

          {/* Scene Filter */}
          {allScenes.length > 0 && (
            <select
              value={sceneFilter}
              onChange={(e) => setSceneFilter(e.target.value)}
              className="rounded-md border border-[#1E366E] bg-[#071026] px-2.5 py-1 text-xs text-white focus:border-[#4D7CFF] focus:outline-none"
            >
              <option value="all">All AI Scenes</option>
              {allScenes.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )}

          {/* Search Box */}
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-blue-300/60" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search filename / tag..."
              className="w-36 rounded-md border border-[#1E366E] bg-[#071026] pl-8 pr-2.5 py-1 text-xs text-white placeholder-blue-300/40 focus:w-48 focus:border-[#4D7CFF] transition-all focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Batch Actions Bar (Sticky/Prominent when selected) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#1E366E] bg-[#091430] p-2.5">
        <div className="flex items-center gap-2">
          {filteredPhotos.length > 0 && (
            <button
              onClick={handleSelectAll}
              className="flex items-center gap-1.5 rounded-md border border-[#1E366E] bg-[#0E1D45] px-3 py-1.5 text-xs font-semibold text-white transition hover:border-[#4D7CFF]"
            >
              {selectedIds.length === filteredPhotos.length && filteredPhotos.length > 0 ? (
                <CheckSquare className="h-3.5 w-3.5 text-[#4D7CFF]" />
              ) : (
                <Square className="h-3.5 w-3.5 text-blue-300/60" />
              )}
              <span>
                {selectedIds.length === filteredPhotos.length && filteredPhotos.length > 0
                  ? 'Deselect All'
                  : `Select All (${filteredPhotos.length})`}
              </span>
            </button>
          )}

          {selectedIds.length > 0 ? (
            <span className="text-xs font-bold text-[#88A8FF] font-mono px-1">
              {selectedIds.length} Selected
            </span>
          ) : (
            <span className="text-xs text-blue-200/60">
              Select photos to batch watermark, red-eye fix, or export
            </span>
          )}
        </div>

        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            {/* Primary Batch Watermark & Export Button */}
            <button
              onClick={() => onOpenBatchProcessor(selectedIds)}
              className="flex items-center gap-1.5 rounded-md bg-[#4D7CFF] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white shadow-md hover:bg-[#3B66E0] active:scale-95 transition"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Batch Watermark & Export ({selectedIds.length})</span>
            </button>

            {/* Batch Auto Red-Eye Fix */}
            {onBatchRedEyeFix && (
              <button
                onClick={() => onBatchRedEyeFix(selectedIds)}
                className="flex items-center gap-1.5 rounded-md bg-red-950/80 border border-red-500/50 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-900 transition active:scale-95"
                title="Automatically detect and reduce flash red-eye on selected photos"
              >
                <Eye className="h-3.5 w-3.5 text-red-400" />
                <span>Auto-Fix Red-Eye ({selectedIds.length})</span>
              </button>
            )}

            {/* Move to Folder A */}
            <button
              onClick={() => {
                onBatchSetFolder(selectedIds, 'folderA');
                setSelectedIds([]);
              }}
              className="rounded-md bg-blue-600/20 border border-blue-500/40 px-2.5 py-1 text-xs font-bold text-[#88A8FF] hover:bg-blue-600 hover:text-white"
            >
              → {folderConfig.folderAName ? folderConfig.folderAName.split(' ')[0] : 'Folder A'}
            </button>

            {/* Move to Folder B */}
            <button
              onClick={() => {
                onBatchSetFolder(selectedIds, 'folderB');
                setSelectedIds([]);
              }}
              className="rounded-md bg-amber-600/20 border border-amber-500/40 px-2.5 py-1 text-xs font-bold text-amber-300 hover:bg-amber-600 hover:text-white"
            >
              → {folderConfig.folderBName ? folderConfig.folderBName.split(' ')[0] : 'Folder B'}
            </button>

            {/* Batch Trash */}
            <button
              onClick={() => {
                onBatchTrash(selectedIds);
                setSelectedIds([]);
              }}
              className="rounded-md bg-red-500/20 px-2.5 py-1 text-xs font-bold text-red-300 hover:bg-red-500/30 border border-red-500/40"
            >
              Trash ({selectedIds.length})
            </button>
          </div>
        )}
      </div>

      {/* Photos Grid */}
      {filteredPhotos.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filteredPhotos.map((photo) => (
            <PhotoCard
              key={photo.id}
              photo={photo}
              folderConfig={folderConfig}
              isSelected={selectedIds.includes(photo.id)}
              onToggleSelect={toggleSelect}
              onSetFolder={onSetFolder}
              onToggleFavorite={onToggleFavorite}
              onTrashPhoto={onTrashPhoto}
              onOpenLightbox={onOpenLightbox}
              onOpenRedEye={onOpenRedEye}
              watermarkText={watermarkText}
              onTagClick={(tag) => setTagFilter(tag)}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-[#1E366E] bg-[#0B1736] p-12 text-center">
          <Layers className="mx-auto h-12 w-12 text-blue-300/40 mb-3" />
          <h3 className="text-base font-bold text-white font-['Outfit']">
            No photos found in this view
          </h3>
          <p className="mt-1 text-xs text-blue-200/70">
            {filter !== 'all' || tagFilter !== 'all' || sceneFilter !== 'all'
              ? 'Try clearing active filters to see all photos.'
              : 'Upload your photos to get started.'}
          </p>
        </div>
      )}
    </div>
  );
};
