/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { SAMPLE_PHOTOS } from './data/samplePhotos';
import {
  FolderConfig,
  FolderTarget,
  PhotoItem,
  SplitAlgorithm,
  ViewFilter,
  WatermarkConfig,
} from './types';
import { Header } from './components/Header';
import { UploadZone } from './components/UploadZone';
import { SplitterControls } from './components/SplitterControls';
import { WatermarkCustomizer } from './components/WatermarkCustomizer';
import { PhotoGrid } from './components/PhotoGrid';
import { TrashBinModal } from './components/TrashBinModal';
import { LightboxModal } from './components/LightboxModal';
import { ExportModal } from './components/ExportModal';
import { BatchProcessingModal } from './components/BatchProcessingModal';
import { RedEyeModal } from './components/RedEyeModal';
import { GoogleDriveImportModal } from './components/GoogleDriveImportModal';
import { TourGuide } from './components/TourGuide';
import { openGooglePicker } from './utils/googlePicker';
import { batchDetectScenes } from './utils/aiSceneDetector';
import { autoDetectAndFixPhoto } from './utils/redEyeEngine';

const DEFAULT_WATERMARK: WatermarkConfig = {
  type: 'text',
  text: 'WATERMARK',
  subtext: '',
  fontFamily: 'Plus Jakarta Sans, sans-serif',
  style: 'modern',
  fontSizePercent: 4.0,
  color: '#FFFFFF',
  opacity: 0.85,
  position: 'bottom-right',
  marginPercent: 3.5,
  offsetXPercent: 0,
  offsetYPercent: 0,
  rotationAngle: 0,
  shadow: true,
  shadowBlur: 14,
  shadowColor: 'rgba(0, 0, 0, 0.85)',
  stroke: false,
  strokeColor: '#000000',
  strokeWidth: 3,
  bgBadge: false,
  bgBadgeColor: '#000000',
  bgBadgeOpacity: 0.65,
  logoScalePercent: 18,
  includeCopyrightSymbol: false,
  blendMode: 'source-over',
};

const DEFAULT_FOLDER_CONFIG: FolderConfig = {
  folderAName: 'Folder A',
  folderBName: 'Folder B',
  folderAColor: '#3B82F6',
  folderBColor: '#F59E0B',
};

export default function App() {
  // Start with clean empty array for user's own project
  const [photos, setPhotos] = useState<PhotoItem[]>([]);

  const [watermarkConfig, setWatermarkConfig] = useState<WatermarkConfig>(() => {
    const saved = localStorage.getItem('ps_watermark_config');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // If it contains previous demo strings, reset to clean defaults
        if (
          parsed.text === 'Alex Carter Photography' ||
          parsed.subtext === 'FINE ART STUDIO • 2026' ||
          !parsed.text
        ) {
          return DEFAULT_WATERMARK;
        }
        return { ...DEFAULT_WATERMARK, ...parsed };
      } catch {
        // fallback
      }
    }
    return DEFAULT_WATERMARK;
  });

  const [folderConfig, setFolderConfig] = useState<FolderConfig>(() => {
    const saved = localStorage.getItem('ps_folder_config');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // If it contains previous demo wedding folder titles, reset to generic Folder A / B
        if (
          parsed.folderAName?.includes("Bride") ||
          parsed.folderBName?.includes("Groom") ||
          parsed.folderAName?.includes("Party A")
        ) {
          return DEFAULT_FOLDER_CONFIG;
        }
        return { ...DEFAULT_FOLDER_CONFIG, ...parsed };
      } catch {
        // fallback
      }
    }
    return DEFAULT_FOLDER_CONFIG;
  });

  const [activeTab, setActiveTab] = useState<'gallery' | 'splitter' | 'watermark'>('gallery');
  const [viewFilter, setViewFilter] = useState<ViewFilter>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDetectingAi, setIsDetectingAi] = useState(false);

  // Modals
  const [isTrashOpen, setIsTrashOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isBatchProcessorOpen, setIsBatchProcessorOpen] = useState(false);
  const [isGoogleDriveOpen, setIsGoogleDriveOpen] = useState(false);
  const [isTourHelpOpen, setIsTourHelpOpen] = useState(false);
  const [isPickerImporting, setIsPickerImporting] = useState(false);
  const [pickerProgress, setPickerProgress] = useState<{
    current: number;
    total: number;
    filename: string;
  } | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<PhotoItem | null>(null);
  const [redEyePhoto, setRedEyePhoto] = useState<PhotoItem | null>(null);
  const [isFixingRedEyeBatch, setIsFixingRedEyeBatch] = useState(false);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('ps_watermark_config', JSON.stringify(watermarkConfig));
  }, [watermarkConfig]);

  useEffect(() => {
    localStorage.setItem('ps_folder_config', JSON.stringify(folderConfig));
  }, [folderConfig]);

  // Photo handlers
  const handlePhotosAdded = async (newPhotos: PhotoItem[]) => {
    // Run instant scene analysis on newly added photos
    const withAiData = await batchDetectScenes(newPhotos);
    setPhotos((prev) => [...prev, ...withAiData]);
    setActiveTab('gallery');
  };

  const handleGoogleDriveImport = async (newPhotos: PhotoItem[]) => {
    const withAiData = await batchDetectScenes(newPhotos);
    setPhotos((prev) => [...prev, ...withAiData]);
    setActiveTab('gallery');
  };

  const handleOpenGooglePicker = async (targetFolder: FolderTarget = 'unassigned') => {
    setIsPickerImporting(true);
    try {
      await openGooglePicker({
        targetFolder,
        onProgress: (prog) => {
          setPickerProgress(prog);
        },
        onPhotosImported: async (imported) => {
          const withAi = await batchDetectScenes(imported);
          setPhotos((prev) => [...prev, ...withAi]);
          setActiveTab('gallery');
          setIsPickerImporting(false);
          setPickerProgress(null);
        },
        onError: (err) => {
          console.error('Google Picker error:', err);
          alert(`Google Picker error: ${err.message || 'Failed to open picker'}`);
          setIsPickerImporting(false);
          setPickerProgress(null);
        },
        onCancel: () => {
          setIsPickerImporting(false);
          setPickerProgress(null);
        },
      });
    } catch (err: any) {
      console.error('Failed to start Google Picker:', err);
      setIsPickerImporting(false);
      setPickerProgress(null);
    }
  };

  const handleSaveRedEyeCorrection = (updatedPhoto: PhotoItem) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === updatedPhoto.id ? updatedPhoto : p))
    );
    if (lightboxPhoto?.id === updatedPhoto.id) {
      setLightboxPhoto(updatedPhoto);
    }
  };

  const handleBatchRedEyeFix = async (selectedPhotoIds: string[]) => {
    if (selectedPhotoIds.length === 0) return;
    setIsFixingRedEyeBatch(true);
    try {
      const targets = photos.filter((p) => selectedPhotoIds.includes(p.id));
      const updatedPhotosMap = new Map<string, PhotoItem>();

      for (const p of targets) {
        const fixed = await autoDetectAndFixPhoto(p);
        updatedPhotosMap.set(fixed.id, fixed);
      }

      setPhotos((prev) =>
        prev.map((p) => (updatedPhotosMap.has(p.id) ? updatedPhotosMap.get(p.id)! : p))
      );
    } catch (e) {
      console.error('Batch red-eye reduction error:', e);
    } finally {
      setIsFixingRedEyeBatch(false);
    }
  };

  const handleLoadSamples = () => {
    const freshSamples: PhotoItem[] = SAMPLE_PHOTOS.map((p, idx) => ({
      ...p,
      id: `sample_${Date.now()}_${idx + 1}`,
      dateAdded: Date.now() - (SAMPLE_PHOTOS.length - idx) * 60000,
    }));
    setPhotos(freshSamples);
  };

  const handleSetFolder = (id: string, folder: FolderTarget) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, folder } : p))
    );
  };

  const handleBatchSetFolder = (ids: string[], folder: FolderTarget) => {
    setPhotos((prev) =>
      prev.map((p) => (ids.includes(p.id) ? { ...p, folder } : p))
    );
  };

  const handleBatchUpdateTags = (ids: string[], tagsToAdd: string[], tagsToRemove?: string[]) => {
    setPhotos((prev) =>
      prev.map((p) => {
        if (!ids.includes(p.id)) return p;
        let nextTags = [...(p.tags || [])];
        for (const t of tagsToAdd) {
          if (!nextTags.includes(t)) nextTags.push(t);
        }
        if (tagsToRemove && tagsToRemove.length > 0) {
          nextTags = nextTags.filter((t) => !tagsToRemove.includes(t));
        }
        return { ...p, tags: nextTags };
      })
    );
  };

  const handleToggleFavorite = (id: string) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, isFavorite: !p.isFavorite } : p))
    );
  };

  const handleTrashPhoto = (id: string) => {
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, isTrashed: true, trashedAt: Date.now() }
          : p
      )
    );
    setSelectedIds((prev) => prev.filter((i) => i !== id));
  };

  const handleBatchTrash = (ids: string[]) => {
    setPhotos((prev) =>
      prev.map((p) =>
        ids.includes(p.id)
          ? { ...p, isTrashed: true, trashedAt: Date.now() }
          : p
      )
    );
    setSelectedIds([]);
  };

  const handleRestorePhoto = (id: string) => {
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, isTrashed: false, trashedAt: undefined } : p
      )
    );
  };

  const handleRestoreAll = () => {
    setPhotos((prev) =>
      prev.map((p) => ({ ...p, isTrashed: false, trashedAt: undefined }))
    );
  };

  const handleDeletePermanently = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  const handleEmptyTrash = () => {
    setPhotos((prev) => prev.filter((p) => !p.isTrashed));
  };

  // Run AI scene detection on active photos
  const handleRunAiSceneDetection = async () => {
    setIsDetectingAi(true);
    try {
      const updated = await batchDetectScenes(photos);
      setPhotos(updated);
    } catch (e) {
      console.error('AI scene detection failed:', e);
    } finally {
      setIsDetectingAi(false);
    }
  };

  // Advanced Splitting Algorithms
  const handleApplySplit = (algorithm: SplitAlgorithm, customParams?: any) => {
    setPhotos((prev) => {
      const active = prev.filter((p) => !p.isTrashed);
      const trashed = prev.filter((p) => p.isTrashed);

      let updatedActive: PhotoItem[] = [];

      if (algorithm === 'alternating') {
        updatedActive = active.map((photo, index) => ({
          ...photo,
          folder: index % 2 === 0 ? 'folderA' : 'folderB',
        }));
      } else if (algorithm === 'random') {
        const shuffled = [...active].sort(() => Math.random() - 0.5);
        const mid = Math.ceil(shuffled.length / 2);
        const setA = new Set(shuffled.slice(0, mid).map((p) => p.id));
        updatedActive = active.map((photo) => ({
          ...photo,
          folder: setA.has(photo.id) ? 'folderA' : 'folderB',
        }));
      } else if (algorithm === 'halves') {
        const mid = Math.ceil(active.length / 2);
        updatedActive = active.map((photo, index) => ({
          ...photo,
          folder: index < mid ? 'folderA' : 'folderB',
        }));
      } else if (algorithm === 'smart-burst') {
        updatedActive = active.map((photo, index) => {
          const isFirstInPair = index % 2 === 0;
          return {
            ...photo,
            folder: isFirstInPair ? 'folderA' : 'folderB',
          };
        });
      } else if (algorithm === 'date-chronological') {
        // Sort by captured timestamp / date added
        const sortedByTime = [...active].sort(
          (a, b) => (a.captureTimestamp || a.dateAdded) - (b.captureTimestamp || b.dateAdded)
        );
        const mid = Math.ceil(sortedByTime.length / 2);
        const setA = new Set(sortedByTime.slice(0, mid).map((p) => p.id));
        updatedActive = active.map((p) => ({
          ...p,
          folder: setA.has(p.id) ? 'folderA' : 'folderB',
        }));
      } else if (algorithm === 'date-morning-evening') {
        // Group by morning vs evening timestamps
        const sortedByTime = [...active].sort(
          (a, b) => (a.captureTimestamp || a.dateAdded) - (b.captureTimestamp || b.dateAdded)
        );
        const minTime = sortedByTime[0]?.captureTimestamp || sortedByTime[0]?.dateAdded || 0;
        const maxTime = sortedByTime[sortedByTime.length - 1]?.captureTimestamp || sortedByTime[sortedByTime.length - 1]?.dateAdded || 0;
        const midpointTime = (minTime + maxTime) / 2;

        updatedActive = active.map((p) => {
          const t = p.captureTimestamp || p.dateAdded;
          return {
            ...p,
            folder: t <= midpointTime ? 'folderA' : 'folderB',
          };
        });
      } else if (algorithm === 'tag-custom-map' && customParams) {
        const tagsA: string[] = customParams.tagsA || [];
        const tagsB: string[] = customParams.tagsB || [];

        updatedActive = active.map((photo) => {
          const hasTagA = photo.tags?.some((t) => tagsA.includes(t));
          const hasTagB = photo.tags?.some((t) => tagsB.includes(t));

          if (hasTagA && !hasTagB) return { ...photo, folder: 'folderA' };
          if (hasTagB && !hasTagA) return { ...photo, folder: 'folderB' };
          if (hasTagA && hasTagB) {
            // Split tiebreaker
            return { ...photo, folder: 'folderA' };
          }
          return { ...photo, folder: 'unassigned' };
        });

        // Balance unassigned photos evenly
        let countA = updatedActive.filter((p) => p.folder === 'folderA').length;
        let countB = updatedActive.filter((p) => p.folder === 'folderB').length;

        updatedActive = updatedActive.map((p) => {
          if (p.folder === 'unassigned') {
            if (countA <= countB) {
              countA++;
              return { ...p, folder: 'folderA' };
            } else {
              countB++;
              return { ...p, folder: 'folderB' };
            }
          }
          return p;
        });
      } else if (algorithm === 'ai-scene-clustering') {
        if (customParams?.scenesA && customParams?.scenesB) {
          const scenesA: string[] = customParams.scenesA;
          const scenesB: string[] = customParams.scenesB;

          updatedActive = active.map((photo) => {
            if (photo.scene && scenesA.includes(photo.scene)) return { ...photo, folder: 'folderA' };
            if (photo.scene && scenesB.includes(photo.scene)) return { ...photo, folder: 'folderB' };
            return { ...photo, folder: 'unassigned' };
          });
        } else {
          // Automatic scene balance: Group by scene, then alternate A/B within each scene!
          const sceneGroups: { [scene: string]: PhotoItem[] } = {};
          active.forEach((p) => {
            const sc = p.scene || 'General';
            if (!sceneGroups[sc]) sceneGroups[sc] = [];
            sceneGroups[sc].push(p);
          });

          const assignedMap: { [id: string]: 'folderA' | 'folderB' } = {};
          let globalToggle = false;

          Object.values(sceneGroups).forEach((group) => {
            group.forEach((p, idx) => {
              assignedMap[p.id] = (idx % 2 === 0 ? globalToggle : !globalToggle) ? 'folderA' : 'folderB';
            });
            globalToggle = !globalToggle;
          });

          updatedActive = active.map((p) => ({
            ...p,
            folder: assignedMap[p.id] || 'folderA',
          }));
        }
      } else if (algorithm === 'rating-vip') {
        // VIP split: 5-star favorites first, then rest
        const favorites = active.filter((p) => p.isFavorite || (p.rating && p.rating >= 5));
        const regular = active.filter((p) => !p.isFavorite && (!p.rating || p.rating < 5));

        const assignedMap: { [id: string]: 'folderA' | 'folderB' } = {};
        favorites.forEach((p, i) => {
          assignedMap[p.id] = i % 2 === 0 ? 'folderA' : 'folderB';
        });
        regular.forEach((p, i) => {
          assignedMap[p.id] = i % 2 === 0 ? 'folderB' : 'folderA';
        });

        updatedActive = active.map((p) => ({
          ...p,
          folder: assignedMap[p.id] || 'folderA',
        }));
      }

      return [...updatedActive, ...trashed];
    });
  };

  const handleSwapFolders = () => {
    setPhotos((prev) =>
      prev.map((p) => {
        if (p.folder === 'folderA') return { ...p, folder: 'folderB' };
        if (p.folder === 'folderB') return { ...p, folder: 'folderA' };
        return p;
      })
    );
  };

  const handleResetSplit = () => {
    setPhotos((prev) =>
      prev.map((p) => ({ ...p, folder: 'unassigned' }))
    );
  };

  const activePhotos = photos.filter((p) => !p.isTrashed);
  const trashedPhotos = photos.filter((p) => p.isTrashed);

  // Photos selected for batch processing
  const selectedPhotosForBatch = activePhotos.filter((p) => selectedIds.includes(p.id));

  return (
    <div className="min-h-screen bg-[#071026] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans'] antialiased">
      {/* Top Navigation & App Bar */}
      <Header
        photos={photos}
        folderConfig={folderConfig}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenTrash={() => setIsTrashOpen(true)}
        onOpenExport={() => setIsExportOpen(true)}
        onOpenGoogleDrive={() => setIsGoogleDriveOpen(true)}
        onOpenTour={() => setIsTourHelpOpen(true)}
        onLoadSamples={handleLoadSamples}
        hasPhotos={photos.length > 0}
      />

      {/* Interactive Tour Guide & Onboarding Banner */}
      <TourGuide
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isHelpHubOpen={isTourHelpOpen}
        setIsHelpHubOpen={setIsTourHelpOpen}
      />

      {/* Main Content Area */}
      <main className="mx-auto flex-1 w-full max-w-7xl px-4 py-6 sm:px-6 space-y-6">
        {/* Upload Banner / Compact Uploader */}
        {photos.length === 0 ? (
          <UploadZone
            onPhotosAdded={handlePhotosAdded}
            onLoadSamples={handleLoadSamples}
            onOpenGoogleDrive={() => setIsGoogleDriveOpen(true)}
          />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E366E] bg-[#0B1736] px-5 py-3 shadow-lg">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-100">
                <span className="h-2 w-2 rounded-full bg-[#4D7CFF]" />
                <span>{activePhotos.length} Active Photos Loaded</span>
              </div>
              <span className="text-[#25448D]">•</span>
              <span className="text-xs text-blue-200/75">
                Watermark: <strong className="text-white font-medium">{watermarkConfig.text || 'Custom'}</strong> ({watermarkConfig.position})
              </span>
              <span className="text-[#25448D]">•</span>
              <span className="text-xs text-blue-200/75">
                Split: <span className="text-[#88A8FF]">{folderConfig.folderAName || 'Folder A'}</span> & <span className="text-amber-400">{folderConfig.folderBName || 'Folder B'}</span>
              </span>
            </div>

            <UploadZone
              compact
              onPhotosAdded={handlePhotosAdded}
              onLoadSamples={handleLoadSamples}
              onOpenGoogleDrive={() => setIsGoogleDriveOpen(true)}
            />
          </div>
        )}

        {/* Tab 1: Gallery View */}
        {activeTab === 'gallery' && photos.length > 0 && (
          <PhotoGrid
            photos={photos}
            folderConfig={folderConfig}
            filter={viewFilter}
            setFilter={setViewFilter}
            selectedIds={selectedIds}
            setSelectedIds={setSelectedIds}
            onSetFolder={handleSetFolder}
            onBatchSetFolder={handleBatchSetFolder}
            onToggleFavorite={handleToggleFavorite}
            onTrashPhoto={handleTrashPhoto}
            onBatchTrash={handleBatchTrash}
            onOpenLightbox={(photo) => setLightboxPhoto(photo)}
            onOpenBatchProcessor={() => setIsBatchProcessorOpen(true)}
            onOpenRedEye={(photo) => setRedEyePhoto(photo)}
            onBatchRedEyeFix={handleBatchRedEyeFix}
            watermarkText={watermarkConfig.text}
          />
        )}

        {/* Tab 2: Automatic Splitter Studio */}
        {activeTab === 'splitter' && (
          <div className="space-y-6">
            <SplitterControls
              photos={photos}
              folderConfig={folderConfig}
              onUpdateFolderConfig={setFolderConfig}
              onApplySplit={handleApplySplit}
              onSwapFolders={handleSwapFolders}
              onResetSplit={handleResetSplit}
              onRunAiSceneDetection={handleRunAiSceneDetection}
              isDetectingAi={isDetectingAi}
            />

            {/* Splitter Gallery Preview */}
            <div className="border-t border-[#1E366E] pt-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4 font-['Outfit']">
                Folder Assignments Live Grid
              </h3>
              <PhotoGrid
                photos={photos}
                folderConfig={folderConfig}
                filter={viewFilter}
                setFilter={setViewFilter}
                selectedIds={selectedIds}
                setSelectedIds={setSelectedIds}
                onSetFolder={handleSetFolder}
                onBatchSetFolder={handleBatchSetFolder}
                onToggleFavorite={handleToggleFavorite}
                onTrashPhoto={handleTrashPhoto}
                onBatchTrash={handleBatchTrash}
                onOpenLightbox={(photo) => setLightboxPhoto(photo)}
                onOpenBatchProcessor={() => setIsBatchProcessorOpen(true)}
                onOpenRedEye={(photo) => setRedEyePhoto(photo)}
                onBatchRedEyeFix={handleBatchRedEyeFix}
                watermarkText={watermarkConfig.text}
              />
            </div>
          </div>
        )}

        {/* Tab 3: Watermark Designer Studio */}
        {activeTab === 'watermark' && (
          <WatermarkCustomizer
            config={watermarkConfig}
            onChange={setWatermarkConfig}
            previewPhoto={activePhotos[0]}
            allPhotos={photos}
          />
        )}
      </main>

      {/* Footer info bar */}
      <footer className="border-t border-[#1E366E] bg-[#050C1D] py-4 text-center text-xs text-blue-300/60">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
          <p>
            Photos Splitter Studio • High-Resolution Native Watermarking & Multi-Criteria Event Photo Distributor
          </p>
          <div className="flex items-center gap-4 text-blue-200/70">
            <span>Client-Side GPU Canvas Processing</span>
            <span>•</span>
            <span>Zip Archive Packaging</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <TrashBinModal
        isOpen={isTrashOpen}
        onClose={() => setIsTrashOpen(false)}
        trashedPhotos={trashedPhotos}
        onRestorePhoto={handleRestorePhoto}
        onRestoreAll={handleRestoreAll}
        onDeletePermanently={handleDeletePermanently}
        onEmptyTrash={handleEmptyTrash}
      />

      <LightboxModal
        photo={lightboxPhoto}
        allPhotos={photos}
        folderConfig={folderConfig}
        watermarkConfig={watermarkConfig}
        onClose={() => setLightboxPhoto(null)}
        onSelectPhoto={(p) => setLightboxPhoto(p)}
        onSetFolder={handleSetFolder}
        onToggleFavorite={handleToggleFavorite}
        onTrashPhoto={handleTrashPhoto}
        onOpenRedEye={(photo) => setRedEyePhoto(photo)}
      />

      <RedEyeModal
        isOpen={!!redEyePhoto}
        photo={redEyePhoto}
        onClose={() => setRedEyePhoto(null)}
        onSaveCorrection={handleSaveRedEyeCorrection}
      />

      <GoogleDriveImportModal
        isOpen={isGoogleDriveOpen}
        onClose={() => setIsGoogleDriveOpen(false)}
        onImportPhotos={handleGoogleDriveImport}
        folderConfig={folderConfig}
      />

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        photos={photos}
        watermarkConfig={watermarkConfig}
        folderConfig={folderConfig}
      />

      <BatchProcessingModal
        isOpen={isBatchProcessorOpen}
        onClose={() => setIsBatchProcessorOpen(false)}
        selectedPhotos={selectedPhotosForBatch.length > 0 ? selectedPhotosForBatch : activePhotos}
        allPhotos={photos}
        watermarkConfig={watermarkConfig}
        folderConfig={folderConfig}
        onBatchUpdateTags={handleBatchUpdateTags}
        onBatchSetFolder={handleBatchSetFolder}
        onBatchToggleFavorite={(ids, state) => {
          setPhotos((prev) =>
            prev.map((p) => (ids.includes(p.id) ? { ...p, isFavorite: state } : p))
          );
        }}
      />

      {/* Google Picker In-Flight Download Toast/Overlay */}
      {isPickerImporting && pickerProgress && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-4 rounded-2xl border border-amber-500/40 bg-neutral-900/95 p-4 shadow-2xl backdrop-blur-md animate-in slide-in-from-bottom-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
            <div className="h-5 w-5 rounded-full border-2 border-amber-500/20 border-t-amber-400 animate-spin" />
          </div>
          <div className="min-w-[200px]">
            <p className="text-xs font-bold text-neutral-100 flex items-center justify-between">
              <span>Importing from Google Drive...</span>
              <span className="text-amber-400 font-mono">
                {pickerProgress.current}/{pickerProgress.total}
              </span>
            </p>
            <p className="text-[11px] text-neutral-400 truncate max-w-[240px] mt-0.5">
              {pickerProgress.filename}
            </p>
            {/* Progress bar */}
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-300"
                style={{
                  width: `${(pickerProgress.current / pickerProgress.total) * 100}%`,
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
