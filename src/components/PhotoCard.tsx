import React, { useState } from 'react';
import {
  Trash2,
  Star,
  Maximize2,
  FolderSync,
  Check,
  Tag,
  Clock,
  Sparkles,
  Eye,
} from 'lucide-react';
import { FolderConfig, FolderTarget, PhotoItem } from '../types';

interface PhotoCardProps {
  photo: PhotoItem;
  folderConfig: FolderConfig;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
  onSetFolder: (id: string, folder: FolderTarget) => void;
  onToggleFavorite: (id: string) => void;
  onTrashPhoto: (id: string) => void;
  onOpenLightbox: (photo: PhotoItem) => void;
  onOpenRedEye?: (photo: PhotoItem) => void;
  watermarkText?: string;
  onTagClick?: (tag: string) => void;
}

export const PhotoCard: React.FC<PhotoCardProps> = ({
  photo,
  folderConfig,
  isSelected,
  onToggleSelect,
  onSetFolder,
  onToggleFavorite,
  onTrashPhoto,
  onOpenLightbox,
  onOpenRedEye,
  watermarkText,
  onTagClick,
}) => {
  const [isHovered, setIsHovered] = useState(false);

  const getFolderBadge = () => {
    if (photo.folder === 'folderA') {
      return {
        label: folderConfig.folderAName || 'Folder A',
        short: 'A',
        bg: 'bg-blue-600/20 text-[#88A8FF] border-blue-500/40',
        activeBtn: 'bg-blue-600 text-white font-bold',
      };
    }
    if (photo.folder === 'folderB') {
      return {
        label: folderConfig.folderBName || 'Folder B',
        short: 'B',
        bg: 'bg-amber-600/20 text-amber-300 border-amber-500/40',
        activeBtn: 'bg-amber-600 text-white font-bold',
      };
    }
    return {
      label: 'Unassigned',
      short: '—',
      bg: 'bg-[#0E1D45]/90 text-blue-200/80 border-[#1E366E]',
      activeBtn: 'bg-[#172C63] text-white',
    };
  };

  const badge = getFolderBadge();
  const displayImageUrl = photo.hasRedEyeCorrection && photo.redEyeData?.correctedUrl
    ? photo.redEyeData.correctedUrl
    : photo.originalUrl;

  return (
    <div
      id={`photo-card-${photo.id}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`group relative flex flex-col overflow-hidden rounded-xl border transition-all duration-200 ${
        isSelected
          ? 'border-[#4D7CFF] bg-[#0B1736] ring-2 ring-[#4D7CFF]/40 shadow-lg shadow-[#4D7CFF]/10'
          : photo.folder === 'folderA'
          ? 'border-blue-500/40 bg-[#0B1736] hover:border-blue-400'
          : photo.folder === 'folderB'
          ? 'border-amber-500/40 bg-[#0B1736] hover:border-amber-400'
          : 'border-[#1E366E] bg-[#0B1736] hover:border-blue-400/50'
      }`}
    >
      {/* Thumbnail Container */}
      <div
        className="relative aspect-[3/2] w-full overflow-hidden bg-[#050B1A] cursor-pointer"
        onClick={() => onOpenLightbox(photo)}
      >
        <img
          src={displayImageUrl}
          alt={photo.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Selection Checkbox */}
        <button
          id={`check-photo-${photo.id}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelect(photo.id);
          }}
          className={`absolute top-2.5 left-2.5 z-10 flex h-6 w-6 items-center justify-center rounded-md border transition ${
            isSelected
              ? 'border-[#4D7CFF] bg-[#4D7CFF] text-white shadow'
              : 'border-white/40 bg-[#050B1A]/60 text-transparent hover:border-white hover:bg-[#050B1A]/80'
          }`}
          title="Select photo for batch processing"
        >
          <Check className="h-3.5 w-3.5 stroke-[3]" />
        </button>

        {/* Favorite Star */}
        <button
          id={`fav-photo-${photo.id}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(photo.id);
          }}
          className={`absolute top-2.5 right-2.5 z-10 flex h-6 w-6 items-center justify-center rounded-md backdrop-blur-md transition ${
            photo.isFavorite
              ? 'bg-amber-500 text-black'
              : 'bg-[#050B1A]/60 text-blue-100 hover:text-amber-400 hover:bg-[#050B1A]/80 opacity-0 group-hover:opacity-100'
          }`}
          title="Mark favorite"
        >
          <Star className={`h-3.5 w-3.5 ${photo.isFavorite ? 'fill-black' : ''}`} />
        </button>

        {/* Quick View Button overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-[#050B1A]/40 opacity-0 backdrop-blur-[2px] transition-opacity group-hover:opacity-100 gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpenLightbox(photo);
            }}
            className="flex items-center gap-1.5 rounded-lg bg-[#0B1736]/95 px-3 py-1.5 text-xs font-semibold text-white shadow-lg border border-[#1E366E] hover:border-white"
          >
            <Maximize2 className="h-3.5 w-3.5 text-[#4D7CFF]" />
            <span>Inspect</span>
          </button>

          {onOpenRedEye && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenRedEye(photo);
              }}
              className="flex items-center gap-1.5 rounded-lg bg-red-950/90 px-3 py-1.5 text-xs font-semibold text-red-300 shadow-lg border border-red-500/40 hover:bg-red-900"
              title="Open Red-Eye Detection Studio"
            >
              <Eye className="h-3.5 w-3.5 text-red-400" />
              <span>Red-Eye</span>
            </button>
          )}
        </div>

        {/* AI Scene Badge on top left */}
        {photo.scene && (
          <div className="absolute top-2.5 left-10 z-10">
            <span className="flex items-center gap-1 rounded bg-[#071026]/80 border border-[#1E366E] px-1.5 py-0.5 text-[9px] font-mono text-blue-100 backdrop-blur-md">
              <Sparkles className="h-2.5 w-2.5 text-[#4D7CFF]" />
              <span className="max-w-[100px] truncate">{photo.scene}</span>
            </span>
          </div>
        )}

        {/* Red Eye Fixed Badge */}
        {photo.hasRedEyeCorrection && (
          <div className="absolute top-8 left-2.5 z-10">
            <span className="flex items-center gap-1 rounded-full bg-red-950/90 border border-red-500/50 px-2 py-0.5 text-[9px] font-bold text-red-300 backdrop-blur-md shadow-md">
              <Eye className="h-2.5 w-2.5 text-red-400" />
              <span>
                Red-Eye Fixed ({photo.redEyeData?.spots?.filter((s) => s.enabled).length || 0})
              </span>
            </span>
          </div>
        )}

        {/* Folder Tag Overlay Badge */}
        <div className="absolute bottom-2 left-2 z-10">
          <span
            className={`flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-bold backdrop-blur-md shadow-sm ${badge.bg}`}
          >
            <FolderSync className="h-2.5 w-2.5" />
            <span className="max-w-[110px] truncate">{badge.label}</span>
          </span>
        </div>

        {/* Dimensions badge */}
        <div className="absolute bottom-2 right-2 z-10 rounded bg-[#071026]/80 backdrop-blur-md px-1.5 py-0.5 text-[9px] font-mono text-blue-200">
          {photo.width}×{photo.height}
        </div>
      </div>

      {/* Card Details & Quick Actions */}
      <div className="flex flex-1 flex-col justify-between p-3">
        {/* Name, Date/Time & Trash */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white" title={photo.name}>
              {photo.name}
            </p>
            <div className="flex items-center gap-2 text-[10px] text-blue-200/70 font-mono mt-0.5">
              {photo.captureDateFormatted ? (
                <span className="flex items-center gap-0.5">
                  <Clock className="h-2.5 w-2.5 text-blue-300/60" />
                  {photo.captureDateFormatted.split('•')[0]}
                </span>
              ) : (
                <span>{photo.sizeFormatted}</span>
              )}
              <span>• {photo.aspectRatio}</span>
            </div>
          </div>

          {/* Culling Trash Button */}
          <button
            id={`trash-btn-${photo.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onTrashPhoto(photo.id);
            }}
            className="flex h-6 w-6 items-center justify-center rounded text-blue-300/60 transition hover:bg-red-500/20 hover:text-red-400"
            title="Move to Trash Bin"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Event Tags List */}
        {photo.tags && photo.tags.length > 0 && (
          <div className="flex items-center gap-1 flex-wrap mt-2">
            {photo.tags.slice(0, 3).map((t) => (
              <span
                key={t}
                onClick={(e) => {
                  e.stopPropagation();
                  onTagClick?.(t);
                }}
                className="rounded bg-[#0E1D45] border border-[#1E366E] px-1.5 py-0.5 text-[9px] font-mono text-blue-200 hover:text-white cursor-pointer hover:border-[#4D7CFF]"
              >
                #{t}
              </span>
            ))}
            {photo.tags.length > 3 && (
              <span className="text-[9px] text-blue-300/60 font-mono">+{photo.tags.length - 3}</span>
            )}
          </div>
        )}

        {/* Quick Folder Assign Switcher Bar */}
        <div className="mt-2.5 flex items-center gap-1 rounded-md bg-[#071026] p-0.5 border border-[#1E366E]">
          <button
            id={`btn-assign-a-${photo.id}`}
            onClick={() => onSetFolder(photo.id, 'folderA')}
            className={`flex-1 rounded py-1 text-[10px] font-semibold transition ${
              photo.folder === 'folderA'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-blue-200/70 hover:text-[#88A8FF] hover:bg-[#0E1D45]'
            }`}
            title={`Assign to ${folderConfig.folderAName || 'Folder A'}`}
          >
            {folderConfig.folderAName ? folderConfig.folderAName.split(' ')[0] : 'Folder A'}
          </button>
          <button
            id={`btn-assign-b-${photo.id}`}
            onClick={() => onSetFolder(photo.id, 'folderB')}
            className={`flex-1 rounded py-1 text-[10px] font-semibold transition ${
              photo.folder === 'folderB'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-blue-200/70 hover:text-amber-400 hover:bg-[#0E1D45]'
            }`}
            title={`Assign to ${folderConfig.folderBName || 'Folder B'}`}
          >
            {folderConfig.folderBName ? folderConfig.folderBName.split(' ')[0] : 'Folder B'}
          </button>
          <button
            id={`btn-assign-un-${photo.id}`}
            onClick={() => onSetFolder(photo.id, 'unassigned')}
            className={`rounded px-2 py-1 text-[10px] font-medium transition ${
              photo.folder === 'unassigned'
                ? 'bg-[#172C63] text-white'
                : 'text-blue-300/60 hover:text-white'
            }`}
            title="Clear Assignment"
          >
            —
          </button>
        </div>
      </div>
    </div>
  );
};
