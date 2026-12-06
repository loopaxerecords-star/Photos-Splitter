import React, { useRef, useState } from 'react';
import { UploadCloud, Image as ImageIcon, Sparkles, FolderUp, Plus, HardDrive } from 'lucide-react';
import { PhotoItem } from '../types';

interface UploadZoneProps {
  onPhotosAdded: (newPhotos: PhotoItem[]) => void;
  onLoadSamples: () => void;
  onOpenGoogleDrive?: () => void;
  compact?: boolean;
}

export const UploadZone: React.FC<UploadZoneProps> = ({
  onPhotosAdded,
  onLoadSamples,
  onOpenGoogleDrive,
  compact = false,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const processFiles = async (fileList: FileList | File[]) => {
    setIsProcessing(true);
    const filesArray = Array.from(fileList).filter((file) =>
      file.type.startsWith('image/')
    );

    if (filesArray.length === 0) {
      setIsProcessing(false);
      return;
    }

    const processedPhotos: PhotoItem[] = [];

    for (const file of filesArray) {
      try {
        const objectUrl = URL.createObjectURL(file);
        const { width, height } = await new Promise<{ width: number; height: number }>(
          (resolve) => {
            const img = new Image();
            img.onload = () => {
              resolve({ width: img.naturalWidth || 1920, height: img.naturalHeight || 1080 });
            };
            img.onerror = () => {
              resolve({ width: 1920, height: 1080 });
            };
            img.src = objectUrl;
          }
        );

        const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
        const divisor = gcd(width, height);
        const simpleRatio = `${Math.round(width / divisor)}:${Math.round(height / divisor)}`;
        const standardRatio =
          simpleRatio.length > 5
            ? (width / height > 1.2 ? '3:2' : width / height < 0.8 ? '2:3' : '1:1')
            : simpleRatio;

        processedPhotos.push({
          id: `photo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name: file.name,
          originalUrl: objectUrl,
          file,
          width,
          height,
          sizeBytes: file.size,
          sizeFormatted: formatFileSize(file.size),
          aspectRatio: standardRatio,
          folder: 'unassigned',
          tags: [],
          isTrashed: false,
          dateAdded: Date.now(),
          captureTimestamp: Date.now(),
        });
      } catch (err) {
        console.error('Error processing image:', err);
      }
    }

    onPhotosAdded(processedPhotos);
    setIsProcessing(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
      e.target.value = '';
    }
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />
        <button
          id="btn-upload-more"
          onClick={() => fileInputRef.current?.click()}
          disabled={isProcessing}
          className="flex items-center gap-1.5 rounded-xl border border-[#233F82] bg-[#0F204B] px-3 py-1.5 text-xs font-semibold text-blue-100 transition hover:border-blue-400 hover:bg-[#172D66]"
        >
          <Plus className="h-4 w-4 text-amber-400" />
          <span>Add More Photos</span>
        </button>

        {onOpenGoogleDrive && (
          <button
            id="btn-upload-gdrive-compact"
            onClick={onOpenGoogleDrive}
            className="flex items-center gap-1.5 rounded-xl border border-[#233F82] bg-[#0F204B] px-3 py-1.5 text-xs font-semibold text-blue-100 transition hover:border-amber-500/60 hover:bg-[#172D66] hover:text-amber-300"
          >
            <HardDrive className="h-4 w-4 text-amber-400" />
            <span>Google Drive</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      id="upload-dropzone"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative overflow-hidden rounded-2xl border-2 border-dashed transition-all ${
        isDragging
          ? 'border-amber-500 bg-amber-500/10 scale-[1.005]'
          : 'border-[#1E366E] bg-[#0B1736]/80 hover:border-blue-400/50 hover:bg-[#0E1E46]'
      } p-8 text-center sm:p-12 shadow-xl`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="mx-auto flex max-w-lg flex-col items-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#132757] to-[#0B1736] border border-[#25448D] shadow-inner">
          <UploadCloud className="h-8 w-8 text-amber-400" />
        </div>

        <h3 className="text-lg font-bold text-white font-['Outfit'] sm:text-xl">
          Drag and Drop Photos Here
        </h3>
        <p className="mt-1 text-sm text-blue-200/80">
          Upload JPEG, PNG, or WebP captures. Supports batch selection of hundreds of photos at once.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            id="btn-choose-files"
            disabled={isProcessing}
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 active:scale-95"
          >
            <FolderUp className="h-4 w-4" />
            <span>{isProcessing ? 'Processing Photos...' : 'Select Photos from Computer'}</span>
          </button>

          {onOpenGoogleDrive && (
            <button
              id="btn-choose-gdrive"
              onClick={onOpenGoogleDrive}
              className="flex items-center gap-2 rounded-xl border border-[#25448D] bg-[#132757] px-6 py-3 text-sm font-semibold text-blue-50 shadow-md transition hover:border-amber-500/60 hover:bg-[#193370] hover:text-amber-300 active:scale-95"
            >
              <HardDrive className="h-4 w-4 text-amber-400" />
              <span>Import from Google Drive</span>
            </button>
          )}
        </div>

        <div className="mt-6 flex items-center justify-center gap-4 text-xs text-blue-300/70 flex-wrap">
          <span className="flex items-center gap-1">
            <ImageIcon className="h-3.5 w-3.5" /> High-Resolution Preserved
          </span>
          <span>•</span>
          <span>100% Client-Side Processing (Fast & Private)</span>
          <span>•</span>
          <span>Dual-Folder Batch Split</span>
        </div>
      </div>
    </div>
  );
};

