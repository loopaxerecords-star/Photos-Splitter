import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  Eye,
  Sparkles,
  Sliders,
  Check,
  X,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Trash2,
  Layers,
  Split,
  Plus,
  Sun,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { PhotoItem, RedEyeCorrectionData, RedEyeSpot } from '../types';
import {
  applyRedEyeCorrection,
  DEFAULT_RED_EYE_SETTINGS,
  detectRedEyes,
} from '../utils/redEyeEngine';

interface RedEyeModalProps {
  photo: PhotoItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSave?: (photoId: string, redEyeData: RedEyeCorrectionData) => void;
  onRevert?: (photoId: string) => void;
  onSaveCorrection?: (updatedPhoto: PhotoItem) => void;
}

export const RedEyeModal: React.FC<RedEyeModalProps> = ({
  photo,
  isOpen,
  onClose,
  onSave,
  onRevert,
  onSaveCorrection,
}) => {
  const [spots, setSpots] = useState<RedEyeSpot[]>([]);
  const [intensity, setIntensity] = useState<number>(0.92);
  const [darkening, setDarkening] = useState<number>(0.85);
  const [feather, setFeather] = useState<number>(0.65);
  const [preserveGlint, setPreserveGlint] = useState<boolean>(true);

  const [isDetecting, setIsDetecting] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [compareMode, setCompareMode] = useState<'slider' | 'toggle' | 'side-by-side'>('slider');
  const [sliderPos, setSliderPos] = useState(50); // 0% to 100%
  const [showOriginalInToggle, setShowOriginalInToggle] = useState(false);

  const [correctedDataUrl, setCorrectedDataUrl] = useState<string | null>(null);
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null);
  const [isAddingManualSpot, setIsAddingManualSpot] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);

  const imageContainerRef = useRef<HTMLDivElement>(null);

  // Initialize state from photo props
  useEffect(() => {
    if (!photo || !isOpen) return;

    if (photo.redEyeData && photo.redEyeData.spots.length > 0) {
      setSpots(photo.redEyeData.spots);
      setIntensity(photo.redEyeData.intensity ?? 0.92);
      setDarkening(photo.redEyeData.darkening ?? 0.85);
      setFeather(photo.redEyeData.feather ?? 0.65);
      setPreserveGlint(photo.redEyeData.preserveGlint ?? true);
      setCorrectedDataUrl(photo.redEyeData.correctedUrl || null);
    } else {
      // Auto run initial detection if no prior red-eye data
      handleAutoScan();
    }
  }, [photo?.id, isOpen]);

  // Recompute corrected canvas whenever spots or parameters change
  const renderCorrection = useCallback(async () => {
    if (!photo) return;
    setIsProcessing(true);
    try {
      const config: RedEyeCorrectionData = {
        applied: true,
        intensity,
        darkening,
        feather,
        preserveGlint,
        spots,
      };

      const canvas = await applyRedEyeCorrection(photo.originalUrl, config);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
      setCorrectedDataUrl(dataUrl);
    } catch (e) {
      console.error('Failed to render red-eye correction preview:', e);
    } finally {
      setIsProcessing(false);
    }
  }, [photo, spots, intensity, darkening, feather, preserveGlint]);

  useEffect(() => {
    if (photo && isOpen && spots.length > 0) {
      const debounce = setTimeout(() => {
        renderCorrection();
      }, 60);
      return () => clearTimeout(debounce);
    } else if (spots.length === 0) {
      setCorrectedDataUrl(null);
    }
  }, [photo, spots, intensity, darkening, feather, preserveGlint, isOpen, renderCorrection]);

  const handleAutoScan = async () => {
    if (!photo) return;
    setIsDetecting(true);
    try {
      const detected = await detectRedEyes(photo.originalUrl);
      setSpots(detected);
      if (detected.length > 0) {
        setSelectedSpotId(detected[0].id);
      }
    } catch (e) {
      console.error('Auto detection error:', e);
    } finally {
      setIsDetecting(false);
    }
  };

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!photo || !imageContainerRef.current) return;

    const rect = imageContainerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

    if (isAddingManualSpot) {
      const newSpot: RedEyeSpot = {
        id: `manual_${Date.now()}`,
        x: Number(x.toFixed(4)),
        y: Number(y.toFixed(4)),
        radius: 0.018, // 1.8% of shortest edge default
        confidence: 1.0,
        enabled: true,
        manual: true,
      };
      setSpots((prev) => [...prev, newSpot]);
      setSelectedSpotId(newSpot.id);
      setIsAddingManualSpot(false);
    } else {
      // Find closest spot to select
      let closest: RedEyeSpot | null = null;
      let minDistance = 0.05; // 5% radius threshold
      for (const s of spots) {
        const d = Math.hypot(s.x - x, s.y - y);
        if (d < minDistance) {
          minDistance = d;
          closest = s;
        }
      }
      setSelectedSpotId(closest ? closest.id : null);
    }
  };

  const handleToggleSpot = (spotId: string) => {
    setSpots((prev) =>
      prev.map((s) => (s.id === spotId ? { ...s, enabled: !s.enabled } : s))
    );
  };

  const handleDeleteSpot = (spotId: string) => {
    setSpots((prev) => prev.filter((s) => s.id !== spotId));
    if (selectedSpotId === spotId) {
      setSelectedSpotId(null);
    }
  };

  const handleUpdateSpotRadius = (spotId: string, delta: number) => {
    setSpots((prev) =>
      prev.map((s) => {
        if (s.id !== spotId) return s;
        const newRadius = Math.max(0.005, Math.min(0.08, s.radius + delta));
        return { ...s, radius: Number(newRadius.toFixed(4)) };
      })
    );
  };

  const handleSaveAndApply = async () => {
    if (!photo) return;
    setIsProcessing(true);
    try {
      const config: RedEyeCorrectionData = {
        applied: true,
        intensity,
        darkening,
        feather,
        preserveGlint,
        spots,
        autoDetectedCount: spots.filter((s) => !s.manual).length,
      };

      const canvas = await applyRedEyeCorrection(photo.originalUrl, config);
      const fullResUrl = canvas.toDataURL('image/jpeg', 0.96);
      config.correctedUrl = fullResUrl;

      if (onSave) {
        onSave(photo.id, config);
      }
      if (onSaveCorrection) {
        onSaveCorrection({
          ...photo,
          hasRedEyeCorrection: true,
          redEyeData: config,
        });
      }
      onClose();
    } catch (e) {
      console.error('Save error:', e);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRevertOriginal = () => {
    if (!photo) return;
    if (onRevert) {
      onRevert(photo.id);
    }
    if (onSaveCorrection) {
      onSaveCorrection({
        ...photo,
        hasRedEyeCorrection: false,
        redEyeData: undefined,
      });
    }
    onClose();
  };

  if (!isOpen || !photo) return null;

  const enabledSpotsCount = spots.filter((s) => s.enabled).length;

  return (
    <div
      id="modal-redeye-studio"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040917]/90 backdrop-blur-md p-3 sm:p-6 animate-in fade-in duration-200"
    >
      <div className="flex flex-col h-full max-h-[92vh] w-full max-w-6xl overflow-hidden rounded-2xl border border-[#1E366E] bg-[#071026] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1E366E] bg-[#0B1736] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/10 border border-red-500/30 text-red-400">
              <Eye className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white font-['Outfit']">
                  Red-Eye Detection & Reduction Studio
                </h2>
                <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-[10px] font-bold text-red-400 border border-red-500/20">
                  CV ENHANCED
                </span>
              </div>
              <p className="text-xs text-[#888888]">
                {photo.name} • {photo.width} × {photo.height}px
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleAutoScan}
              disabled={isDetecting}
              className="flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/20 active:scale-95"
            >
              <Sparkles className={`h-3.5 w-3.5 ${isDetecting ? 'animate-spin' : ''}`} />
              <span>{isDetecting ? 'Scanning Pixels...' : 'Auto-Detect Red-Eyes'}</span>
            </button>

            <button
              onClick={onClose}
              className="rounded-xl p-2 text-[#888888] hover:bg-[#222222] hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Studio Workspace Body */}
        <div className="flex flex-1 flex-col lg:flex-row overflow-hidden">
          {/* Left Canvas Preview Area */}
          <div className="relative flex flex-1 flex-col bg-[#070707] overflow-hidden">
            {/* View Comparison Toolbar */}
            <div className="flex items-center justify-between border-b border-[#1A1A1A] bg-[#0F0F0F] px-4 py-2 text-xs">
              <div className="flex items-center gap-1 bg-[#1A1A1A] p-0.5 rounded-lg border border-[#262626]">
                <button
                  onClick={() => setCompareMode('slider')}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 transition ${
                    compareMode === 'slider'
                      ? 'bg-red-500/20 text-red-300 font-bold border border-red-500/40'
                      : 'text-[#888888] hover:text-white'
                  }`}
                >
                  <Split className="h-3.5 w-3.5" />
                  <span>Split Slider</span>
                </button>
                <button
                  onClick={() => setCompareMode('toggle')}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 transition ${
                    compareMode === 'toggle'
                      ? 'bg-red-500/20 text-red-300 font-bold border border-red-500/40'
                      : 'text-[#888888] hover:text-white'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Hold to Toggle</span>
                </button>
                <button
                  onClick={() => setCompareMode('side-by-side')}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 transition ${
                    compareMode === 'side-by-side'
                      ? 'bg-red-500/20 text-red-300 font-bold border border-red-500/40'
                      : 'text-[#888888] hover:text-white'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>Side-by-Side</span>
                </button>
              </div>

              {/* Manual Spot Adder and Zoom Controls */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsAddingManualSpot(!isAddingManualSpot)}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    isAddingManualSpot
                      ? 'bg-amber-500 text-black font-bold ring-2 ring-amber-400'
                      : 'border border-[#333333] bg-[#161616] text-[#CCCCCC] hover:border-white'
                  }`}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isAddingManualSpot ? 'Click Eye to Place' : 'Add Eye Spot'}</span>
                </button>

                <div className="flex items-center rounded-lg bg-[#161616] border border-[#282828] p-0.5">
                  <button
                    onClick={() => setZoomLevel((z) => Math.max(0.75, z - 0.25))}
                    className="p-1 text-[#888888] hover:text-white"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-2 text-[11px] font-mono text-[#AAAAAA]">
                    {Math.round(zoomLevel * 100)}%
                  </span>
                  <button
                    onClick={() => setZoomLevel((z) => Math.min(3, z + 0.25))}
                    className="p-1 text-[#888888] hover:text-white"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive Image Viewport */}
            <div className="relative flex flex-1 items-center justify-center p-4 overflow-auto select-none">
              {compareMode === 'slider' && (
                <div
                  ref={imageContainerRef}
                  onClick={handleImageClick}
                  className="relative max-h-[60vh] max-w-full overflow-hidden rounded-xl border border-[#222222] shadow-2xl cursor-crosshair"
                  style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center center' }}
                >
                  {/* Base Original Image */}
                  <img
                    src={photo.originalUrl}
                    alt="Original"
                    className="max-h-[60vh] w-auto max-w-full object-contain pointer-events-none"
                  />

                  {/* Corrected Layer clipped by Split Position */}
                  {correctedDataUrl && (
                    <div
                      className="absolute inset-0 overflow-hidden pointer-events-none"
                      style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                    >
                      <img
                        src={correctedDataUrl}
                        alt="Corrected"
                        className="h-full w-full object-contain"
                      />
                    </div>
                  )}

                  {/* Split Divider Line & Handle */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.8)] pointer-events-none z-20"
                    style={{ left: `${sliderPos}%` }}
                  >
                    <div className="absolute top-1/2 -left-3.5 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-red-500 text-white shadow-lg border-2 border-white">
                      <Split className="h-3.5 w-3.5" />
                    </div>
                  </div>

                  {/* Interactive Red-Eye Marker Rings */}
                  {spots.map((s, idx) => {
                    const isSelected = s.id === selectedSpotId;
                    return (
                      <div
                        key={s.id}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none transition-all ${
                          isSelected
                            ? 'border-2 border-amber-400 bg-amber-400/20 shadow-[0_0_12px_rgba(245,158,11,0.8)]'
                            : s.enabled
                            ? 'border-2 border-red-500 bg-red-500/15 shadow-[0_0_8px_rgba(239,68,68,0.5)]'
                            : 'border-2 border-dashed border-[#666666] opacity-40'
                        }`}
                        style={{
                          left: `${s.x * 100}%`,
                          top: `${s.y * 100}%`,
                          width: `${Math.max(16, s.radius * 200)}px`,
                          height: `${Math.max(16, s.radius * 200)}px`,
                        }}
                      >
                        <span className="absolute -top-4 left-1/2 -translate-x-1/2 rounded bg-black/80 px-1 py-0.2 text-[9px] font-mono text-white whitespace-nowrap">
                          Eye #{idx + 1}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {compareMode === 'toggle' && (
                <div
                  ref={imageContainerRef}
                  onClick={handleImageClick}
                  onMouseDown={() => setShowOriginalInToggle(true)}
                  onMouseUp={() => setShowOriginalInToggle(false)}
                  onTouchStart={() => setShowOriginalInToggle(true)}
                  onTouchEnd={() => setShowOriginalInToggle(false)}
                  className="relative max-h-[60vh] max-w-full overflow-hidden rounded-xl border border-[#222222] shadow-2xl cursor-pointer"
                  style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center center' }}
                >
                  <img
                    src={
                      showOriginalInToggle || !correctedDataUrl
                        ? photo.originalUrl
                        : correctedDataUrl
                    }
                    alt="Preview"
                    className="max-h-[60vh] w-auto max-w-full object-contain pointer-events-none"
                  />
                  <div className="absolute bottom-3 left-3 rounded-md bg-black/80 px-2.5 py-1 text-xs font-mono font-bold text-white border border-[#333333]">
                    {showOriginalInToggle ? 'ORIGINAL (FLASH)' : 'RED-EYE CORRECTED'}
                  </div>
                </div>
              )}

              {compareMode === 'side-by-side' && (
                <div className="grid grid-cols-2 gap-3 max-h-[60vh] w-full max-w-4xl">
                  <div className="flex flex-col items-center rounded-xl border border-[#222222] bg-[#111111] p-2">
                    <span className="text-[11px] font-mono text-red-400 font-bold mb-1">
                      BEFORE (Flash Reflection)
                    </span>
                    <img
                      src={photo.originalUrl}
                      alt="Before"
                      className="max-h-[50vh] w-auto object-contain rounded"
                    />
                  </div>
                  <div className="flex flex-col items-center rounded-xl border border-[#222222] bg-[#111111] p-2">
                    <span className="text-[11px] font-mono text-emerald-400 font-bold mb-1">
                      AFTER (Pupil Restored)
                    </span>
                    <img
                      src={correctedDataUrl || photo.originalUrl}
                      alt="After"
                      className="max-h-[50vh] w-auto object-contain rounded"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Split Slider Controller bar at bottom of canvas */}
            {compareMode === 'slider' && (
              <div className="flex items-center justify-between border-t border-[#1A1A1A] bg-[#0E0E0E] px-6 py-2.5">
                <span className="text-[11px] font-mono text-[#888888]">
                  ← Original (Flash)
                </span>
                <div className="flex-1 max-w-md mx-4 flex items-center gap-3">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={sliderPos}
                    onChange={(e) => setSliderPos(Number(e.target.value))}
                    className="w-full h-1.5 bg-[#222222] rounded-lg appearance-none cursor-pointer accent-red-500"
                  />
                  <span className="text-xs font-mono text-red-400 w-10 text-right">
                    {sliderPos}%
                  </span>
                </div>
                <span className="text-[11px] font-mono text-red-400 font-bold">
                  Corrected Pupil →
                </span>
              </div>
            )}
          </div>

          {/* Right Control Sidebar */}
          <div className="flex w-full lg:w-80 flex-col border-t lg:border-t-0 lg:border-l border-[#222222] bg-[#111111] p-4 overflow-y-auto space-y-5">
            {/* Status Card */}
            <div className="rounded-xl border border-[#222222] bg-[#161616] p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#888888]">Detection Status</span>
                <span
                  className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${
                    spots.length > 0
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-[#222222] text-[#888888]'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {spots.length} Pupil{spots.length === 1 ? '' : 's'} Found
                </span>
              </div>
              <p className="mt-1 text-xs text-[#AAAAAA]">
                {spots.length > 0
                  ? `${enabledSpotsCount} active correction spot${enabledSpotsCount === 1 ? '' : 's'} applied with catchlight retention.`
                  : 'Click "Auto-Detect Red-Eyes" or click "Add Eye Spot" to place manual correction.'}
              </p>
            </div>

            {/* Tuning Controls */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  Reduction Parameters
                </h3>
                <button
                  onClick={() => {
                    setIntensity(0.92);
                    setDarkening(0.85);
                    setFeather(0.65);
                    setPreserveGlint(true);
                  }}
                  className="flex items-center gap-1 text-[11px] text-[#888888] hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              </div>

              {/* Intensity Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#AAAAAA]">Red Desaturation Intensity</span>
                  <span className="font-mono text-red-400">{Math.round(intensity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="1.0"
                  step="0.02"
                  value={intensity}
                  onChange={(e) => setIntensity(Number(e.target.value))}
                  className="w-full h-1.5 bg-[#222222] rounded-lg appearance-none cursor-pointer accent-red-500"
                />
              </div>

              {/* Pupil Darkening Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#AAAAAA]">Pupil Natural Depth / Darkening</span>
                  <span className="font-mono text-red-400">{Math.round(darkening * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="1.0"
                  step="0.02"
                  value={darkening}
                  onChange={(e) => setDarkening(Number(e.target.value))}
                  className="w-full h-1.5 bg-[#222222] rounded-lg appearance-none cursor-pointer accent-red-500"
                />
              </div>

              {/* Edge Feather / Softness Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#AAAAAA]">Iris Edge Feather & Blending</span>
                  <span className="font-mono text-red-400">{Math.round(feather * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="1.0"
                  step="0.02"
                  value={feather}
                  onChange={(e) => setFeather(Number(e.target.value))}
                  className="w-full h-1.5 bg-[#222222] rounded-lg appearance-none cursor-pointer accent-red-500"
                />
              </div>

              {/* Catchlight Glint Preservation */}
              <div className="rounded-lg border border-[#222222] bg-[#161616] p-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-white">Preserve Specular Glint</p>
                  <p className="text-[10px] text-[#888888]">
                    Keeps natural flash catchlight reflection in pupil
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={preserveGlint}
                  onChange={(e) => setPreserveGlint(e.target.checked)}
                  className="h-4 w-4 rounded border-[#333333] bg-[#222222] text-red-500 focus:ring-0 cursor-pointer"
                />
              </div>
            </div>

            {/* Detected Spots List */}
            <div className="space-y-2 flex-1">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  Active Eye Spots ({spots.length})
                </h3>
              </div>

              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {spots.map((spot, index) => {
                  const isSelected = spot.id === selectedSpotId;
                  return (
                    <div
                      key={spot.id}
                      onClick={() => setSelectedSpotId(spot.id)}
                      className={`flex items-center justify-between rounded-lg border p-2 text-xs transition cursor-pointer ${
                        isSelected
                          ? 'border-amber-500 bg-amber-500/10'
                          : 'border-[#222222] bg-[#141414] hover:border-[#333333]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={spot.enabled}
                          onChange={(e) => {
                            e.stopPropagation();
                            handleToggleSpot(spot.id);
                          }}
                          className="h-3.5 w-3.5 rounded border-[#333333] bg-[#222222] text-red-500 cursor-pointer"
                        />
                        <span className="font-medium text-[#CCCCCC]">
                          Eye Spot #{index + 1}
                        </span>
                        {spot.manual ? (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.2 text-[9px] font-mono text-amber-300">
                            MANUAL
                          </span>
                        ) : (
                          <span className="rounded bg-red-500/20 px-1.5 py-0.2 text-[9px] font-mono text-red-300">
                            {Math.round(spot.confidence * 100)}% CONF
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {/* Radius adjustments */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUpdateSpotRadius(spot.id, -0.003);
                          }}
                          className="h-5 w-5 rounded bg-[#222222] text-[#AAAAAA] hover:text-white flex items-center justify-center font-mono"
                          title="Decrease spot radius"
                        >
                          -
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUpdateSpotRadius(spot.id, 0.003);
                          }}
                          className="h-5 w-5 rounded bg-[#222222] text-[#AAAAAA] hover:text-white flex items-center justify-center font-mono"
                          title="Increase spot radius"
                        >
                          +
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSpot(spot.id);
                          }}
                          className="p-1 text-[#666666] hover:text-red-400"
                          title="Remove spot"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {spots.length === 0 && (
                  <div className="rounded-lg border border-dashed border-[#262626] p-4 text-center text-xs text-[#666666]">
                    No red-eyes detected. Click "Add Eye Spot" to place one manually.
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-2 border-t border-[#222222] space-y-2">
              <button
                onClick={handleSaveAndApply}
                disabled={isProcessing}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-red-500/20 hover:bg-red-400 active:scale-95 transition"
              >
                <Check className="h-4 w-4" />
                <span>{isProcessing ? 'Applying Red-Eye Fix...' : 'Save & Apply Correction'}</span>
              </button>

              {photo.hasRedEyeCorrection && (
                <button
                  onClick={handleRevertOriginal}
                  className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-[#333333] bg-[#161616] px-3 py-1.5 text-xs font-semibold text-[#888888] hover:text-white hover:border-[#444444] transition"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Revert to Uncorrected Original</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
