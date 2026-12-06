import React from 'react';
import {
  Trash2,
  RotateCcw,
  AlertTriangle,
  X,
  CheckCircle2,
  Image as ImageIcon,
} from 'lucide-react';
import { PhotoItem } from '../types';

interface TrashBinModalProps {
  isOpen: boolean;
  onClose: () => void;
  trashedPhotos: PhotoItem[];
  onRestorePhoto: (id: string) => void;
  onRestoreAll: () => void;
  onDeletePermanently: (id: string) => void;
  onEmptyTrash: () => void;
}

export const TrashBinModal: React.FC<TrashBinModalProps> = ({
  isOpen,
  onClose,
  trashedPhotos,
  onRestorePhoto,
  onRestoreAll,
  onDeletePermanently,
  onEmptyTrash,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040917]/85 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#1E366E] bg-[#0B1736] shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#1E366E] bg-[#071026] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/20 text-red-400 border border-red-500/30">
              <Trash2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-['Outfit'] sm:text-lg">
                Culling Trash Bin
              </h2>
              <p className="text-xs text-neutral-400">
                {trashedPhotos.length} rejected / blurry photos culled from exports
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {trashedPhotos.length > 0 && (
              <>
                <button
                  id="btn-restore-all"
                  onClick={onRestoreAll}
                  className="flex items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-xs font-semibold text-neutral-200 hover:bg-neutral-700 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-amber-400" />
                  <span>Restore All</span>
                </button>

                <button
                  id="btn-empty-trash"
                  onClick={() => {
                    if (confirm('Permanently delete all culled photos from this session?')) {
                      onEmptyTrash();
                    }
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-red-500/20 border border-red-500/30 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Empty Bin</span>
                </button>
              </>
            )}

            <button
              id="btn-close-trash-modal"
              onClick={onClose}
              className="rounded-xl p-2 text-neutral-400 hover:bg-neutral-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Modal Body - Photos List */}
        <div className="flex-1 overflow-y-auto p-6">
          {trashedPhotos.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
              {trashedPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="group relative flex flex-col overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950 p-2.5 transition hover:border-neutral-700"
                >
                  <div className="relative aspect-[3/2] w-full overflow-hidden rounded-lg bg-neutral-900">
                    <img
                      src={photo.originalUrl}
                      alt={photo.name}
                      className="h-full w-full object-cover grayscale opacity-70 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-200"
                    />
                    <div className="absolute top-2 left-2 rounded bg-red-950/80 px-1.5 py-0.5 text-[10px] font-bold text-red-400 border border-red-500/40">
                      CULLED
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-neutral-200">
                        {photo.name}
                      </p>
                      <p className="text-[11px] text-neutral-500 font-mono">
                        {photo.sizeFormatted} • {photo.width}×{photo.height}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-3 flex items-center gap-2 border-t border-neutral-850 pt-2">
                    <button
                      id={`btn-restore-${photo.id}`}
                      onClick={() => onRestorePhoto(photo.id)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-neutral-800 py-1.5 text-xs font-semibold text-neutral-200 hover:bg-amber-500 hover:text-neutral-950 transition"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Restore</span>
                    </button>

                    <button
                      id={`btn-del-perm-${photo.id}`}
                      onClick={() => onDeletePermanently(photo.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-red-500/20 hover:text-red-400 transition"
                      title="Permanently remove"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-neutral-800 text-neutral-500">
                <Trash2 className="h-7 w-7" />
              </div>
              <h3 className="text-base font-bold text-neutral-300 font-['Outfit']">
                Trash Bin is Empty
              </h3>
              <p className="mt-1 text-xs text-neutral-500 max-w-sm">
                No bad or culled photos in the bin. As you review your gallery, click the trash icon on blurry or test shots to exclude them from the split export.
              </p>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-neutral-800 bg-neutral-950/60 px-6 py-3 text-xs text-neutral-400">
          <span>Photos in trash bin are excluded from all exports and dual-party splits.</span>
          <button
            onClick={onClose}
            className="rounded-lg bg-neutral-800 px-4 py-1.5 font-semibold text-white hover:bg-neutral-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
