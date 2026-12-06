import React, { useEffect, useRef, useState } from 'react';
import {
  Type,
  Image as ImageIcon,
  Sliders,
  Sparkles,
  Move,
  Eye,
  Check,
  Palette,
  Layers,
  Upload,
  RotateCw,
  Maximize2,
  Shield,
  Download,
  Calendar,
  Grid,
} from 'lucide-react';
import { PhotoItem, WatermarkConfig, WatermarkPosition, WatermarkStyle } from '../types';
import {
  BLEND_MODES,
  FONT_OPTIONS,
  WATERMARK_PRESETS,
  canvasToBlob,
  createNeutralPlaceholderCanvas,
  renderWatermarkedCanvas,
} from '../utils/watermarkEngine';

interface WatermarkCustomizerProps {
  config: WatermarkConfig;
  onChange: (config: WatermarkConfig) => void;
  previewPhoto?: PhotoItem;
  allPhotos: PhotoItem[];
}

export const WatermarkCustomizer: React.FC<WatermarkCustomizerProps> = ({
  config,
  onChange,
  previewPhoto,
  allPhotos,
}) => {
  const [selectedPhotoId, setSelectedPhotoId] = useState<string>(previewPhoto?.id || '');
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [activeTab, setActiveTab] = useState<'text' | 'position' | 'style' | 'logo'>('text');
  const logoInputRef = useRef<HTMLInputElement>(null);

  const activePhotos = allPhotos.filter((p) => !p.isTrashed);
  const activePhoto =
    activePhotos.find((p) => p.id === selectedPhotoId) || activePhotos[0] || previewPhoto;

  useEffect(() => {
    let isMounted = true;
    setIsRendering(true);

    const timer = setTimeout(async () => {
      try {
        let canvas: HTMLCanvasElement;
        if (activePhoto) {
          const targetWidth = Math.min(activePhoto.width, 1400);
          canvas = await renderWatermarkedCanvas(
            activePhoto.originalUrl,
            config,
            targetWidth,
            undefined,
            activePhoto.name
          );
        } else {
          const placeholderCanvas = createNeutralPlaceholderCanvas(1200, 800);
          canvas = await renderWatermarkedCanvas(
            placeholderCanvas,
            config,
            1200,
            800,
            'PREVIEW_PHOTO.JPG'
          );
        }

        if (isMounted && previewCanvasRef.current) {
          const displayCanvas = previewCanvasRef.current;
          displayCanvas.width = canvas.width;
          displayCanvas.height = canvas.height;
          const ctx = displayCanvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, displayCanvas.width, displayCanvas.height);
            ctx.drawImage(canvas, 0, 0);
          }
        }
      } catch (err) {
        console.error('Error rendering watermark preview:', err);
      } finally {
        if (isMounted) setIsRendering(false);
      }
    }, 40);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [config, activePhoto]);

  const updateConfig = (updates: Partial<WatermarkConfig>) => {
    onChange({ ...config, ...updates });
  };

  const handleApplyPreset = (presetConfig: Partial<WatermarkConfig>) => {
    onChange({
      ...config,
      ...presetConfig,
    });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        updateConfig({
          type: 'logo',
          logoDataUrl: event.target.result as string,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const insertMacro = (macro: string) => {
    updateConfig({
      text: `${config.text} ${macro}`.trim(),
    });
  };

  const handleDownloadTestSample = async () => {
    try {
      let canvas: HTMLCanvasElement;
      if (activePhoto) {
        canvas = await renderWatermarkedCanvas(
          activePhoto.originalUrl,
          config,
          undefined,
          undefined,
          activePhoto.name
        );
      } else {
        const placeholderCanvas = createNeutralPlaceholderCanvas(1920, 1080);
        canvas = await renderWatermarkedCanvas(
          placeholderCanvas,
          config,
          1920,
          1080,
          'WATERMARK_PREVIEW.JPG'
        );
      }
      const blob = await canvasToBlob(canvas, 'image/jpeg', 0.96);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `watermark_sample_${activePhoto ? activePhoto.name : 'preview.jpg'}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Failed to download test sample:', e);
    }
  };

  const ninePointPositions: { id: WatermarkPosition; label: string; row: number; col: number }[] = [
    { id: 'top-left', label: 'Top Left', row: 1, col: 1 },
    { id: 'top-center', label: 'Top Center', row: 1, col: 2 },
    { id: 'top-right', label: 'Top Right', row: 1, col: 3 },
    { id: 'middle-left', label: 'Middle Left', row: 2, col: 1 },
    { id: 'center', label: 'Center', row: 2, col: 2 },
    { id: 'middle-right', label: 'Middle Right', row: 2, col: 3 },
    { id: 'bottom-left', label: 'Bottom Left', row: 3, col: 1 },
    { id: 'bottom-center', label: 'Bottom Center', row: 3, col: 2 },
    { id: 'bottom-right', label: 'Bottom Right', row: 3, col: 3 },
  ];

  const colorPresets = [
    { name: 'Pure White', value: '#FFFFFF' },
    { name: 'Champagne Gold', value: '#F3E5AB' },
    { name: 'Warm Amber', value: '#F59E0B' },
    { name: 'Platinum Silver', value: '#E2E8F0' },
    { name: 'Rose Gold', value: '#FECDD3' },
    { name: 'Obsidian Black', value: '#111111' },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Controls Sidebar (Left 5 Cols) */}
      <div className="space-y-4 lg:col-span-5">
        {/* Style Presets Reel */}
        <div className="rounded-xl border border-[#1E366E] bg-[#0B1736] p-4 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold uppercase tracking-widest text-blue-300/70">
              Instant Style Presets
            </span>
            <Sparkles className="h-3.5 w-3.5 text-[#4D7CFF]" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {WATERMARK_PRESETS.map((p) => {
              const isSelected = config.style === p.config.style && config.position === p.config.position;
              return (
                <button
                  key={p.id}
                  onClick={() => handleApplyPreset(p.config)}
                  className={`flex flex-col items-start rounded-lg border p-2 text-left transition ${
                    isSelected
                      ? 'border-[#4D7CFF] bg-[#4D7CFF]/15 text-white'
                      : 'border-[#1E366E] bg-[#0E1D45] text-blue-200/75 hover:border-blue-400/50 hover:text-white'
                  }`}
                >
                  <span className="text-xs font-semibold">{p.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Controls Navigation */}
        <div className="flex rounded-lg border border-[#1E366E] bg-[#0B1736] p-1">
          <button
            onClick={() => setActiveTab('text')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition ${
              activeTab === 'text'
                ? 'bg-[#172C63] text-white shadow-sm'
                : 'text-blue-200/70 hover:text-white'
            }`}
          >
            <Type className="h-3.5 w-3.5" />
            <span>Text & Font</span>
          </button>
          <button
            onClick={() => setActiveTab('position')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition ${
              activeTab === 'position'
                ? 'bg-[#172C63] text-white shadow-sm'
                : 'text-blue-200/70 hover:text-white'
            }`}
          >
            <Move className="h-3.5 w-3.5" />
            <span>Position & Size</span>
          </button>
          <button
            onClick={() => setActiveTab('style')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition ${
              activeTab === 'style'
                ? 'bg-[#172C63] text-white shadow-sm'
                : 'text-blue-200/70 hover:text-white'
            }`}
          >
            <Palette className="h-3.5 w-3.5" />
            <span>Style & FX</span>
          </button>
          <button
            onClick={() => setActiveTab('logo')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition ${
              activeTab === 'logo'
                ? 'bg-[#172C63] text-white shadow-sm'
                : 'text-blue-200/70 hover:text-white'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>Logo PNG</span>
          </button>
        </div>

        {/* Tab 1: Text & Typography */}
        {activeTab === 'text' && (
          <div className="rounded-xl border border-[#1E366E] bg-[#0B1736] p-4 space-y-4 shadow-xl">
            {/* Watermark Type Selector */}
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-white">
                Watermark Type
              </label>
              <div className="flex rounded-md border border-[#1E366E] bg-[#071026] p-0.5">
                <button
                  onClick={() => updateConfig({ type: 'text' })}
                  className={`px-3 py-1 text-xs font-medium rounded ${
                    config.type === 'text' ? 'bg-[#172C63] text-white' : 'text-blue-200/70'
                  }`}
                >
                  Text
                </button>
                <button
                  onClick={() => updateConfig({ type: 'logo' })}
                  className={`px-3 py-1 text-xs font-medium rounded ${
                    config.type === 'logo' ? 'bg-[#172C63] text-white' : 'text-blue-200/70'
                  }`}
                >
                  Logo
                </button>
              </div>
            </div>

            {/* Primary Text Field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-blue-200">Primary Text / Name</label>
                <button
                  onClick={() => updateConfig({ includeCopyrightSymbol: !config.includeCopyrightSymbol })}
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                    config.includeCopyrightSymbol
                      ? 'border-[#4D7CFF] text-[#4D7CFF] bg-[#4D7CFF]/10'
                      : 'border-[#1E366E] text-blue-300/60'
                  }`}
                >
                  {config.includeCopyrightSymbol ? '✓ © Included' : '+ Add ©'}
                </button>
              </div>
              <input
                type="text"
                value={config.text}
                onChange={(e) => updateConfig({ text: e.target.value })}
                placeholder="e.g. STUDIO NAME / PHOTOGRAPHER"
                className="w-full rounded-md border border-[#1E366E] bg-[#071026] px-3 py-2 text-sm text-white placeholder-blue-300/40 focus:border-[#4D7CFF] focus:outline-none"
              />

              {/* Dynamic Macro Tags */}
              <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                <span className="text-[10px] text-blue-300/60">Macros:</span>
                <button
                  onClick={() => insertMacro('{YEAR}')}
                  className="rounded bg-[#0E1D45] border border-[#1E366E] px-1.5 py-0.5 text-[10px] font-mono text-blue-200 hover:text-white"
                >
                  {'{YEAR}'}
                </button>
                <button
                  onClick={() => insertMacro('{DATE}')}
                  className="rounded bg-[#0E1D45] border border-[#1E366E] px-1.5 py-0.5 text-[10px] font-mono text-blue-200 hover:text-white"
                >
                  {'{DATE}'}
                </button>
                <button
                  onClick={() => insertMacro('{FILENAME}')}
                  className="rounded bg-[#0E1D45] border border-[#1E366E] px-1.5 py-0.5 text-[10px] font-mono text-blue-200 hover:text-white"
                >
                  {'{FILENAME}'}
                </button>
              </div>
            </div>

            {/* Subtext Field */}
            <div>
              <label className="block text-xs font-medium text-blue-200 mb-1.5">
                Secondary Subtitle / Studio Details (Optional)
              </label>
              <input
                type="text"
                value={config.subtext}
                onChange={(e) => updateConfig({ subtext: e.target.value })}
                placeholder="e.g. ALL RIGHTS RESERVED • 2026"
                className="w-full rounded-md border border-[#1E366E] bg-[#071026] px-3 py-2 text-xs text-white placeholder-blue-300/40 focus:border-[#4D7CFF] focus:outline-none"
              />
            </div>

            {/* Font Family Selector */}
            <div>
              <label className="block text-xs font-medium text-blue-200 mb-1.5">
                Font Family
              </label>
              <select
                value={config.fontFamily}
                onChange={(e) => updateConfig({ fontFamily: e.target.value })}
                className="w-full rounded-md border border-[#1E366E] bg-[#071026] px-3 py-2 text-xs text-white focus:border-[#4D7CFF] focus:outline-none"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Tab 2: Position, Size & Rotation */}
        {activeTab === 'position' && (
          <div className="rounded-xl border border-[#1E366E] bg-[#0B1736] p-4 space-y-4 shadow-xl">
            {/* 9-Point Grid + Tiled */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold uppercase tracking-wider text-white">
                  9-Point Anchor Position
                </label>
                <span className="text-[10px] font-mono text-[#88A8FF] capitalize">
                  {config.position}
                </span>
              </div>

              {/* 3x3 Grid Buttons */}
              <div className="grid grid-cols-3 gap-1.5 max-w-[200px] mx-auto p-2 bg-[#071026] rounded-lg border border-[#1E366E]">
                {ninePointPositions.map((pos) => {
                  const isSelected = config.position === pos.id;
                  return (
                    <button
                      key={pos.id}
                      onClick={() => updateConfig({ position: pos.id })}
                      title={pos.label}
                      className={`h-9 flex items-center justify-center rounded border transition ${
                        isSelected
                          ? 'border-[#4D7CFF] bg-[#4D7CFF] text-white shadow'
                          : 'border-[#1E366E] bg-[#0E1D45] text-blue-200/75 hover:border-blue-400 hover:text-white'
                      }`}
                    >
                      <span className="text-[10px] font-bold">
                        {pos.id === 'top-left' && '↖'}
                        {pos.id === 'top-center' && '↑'}
                        {pos.id === 'top-right' && '↗'}
                        {pos.id === 'middle-left' && '←'}
                        {pos.id === 'center' && '•'}
                        {pos.id === 'middle-right' && '→'}
                        {pos.id === 'bottom-left' && '↙'}
                        {pos.id === 'bottom-center' && '↓'}
                        {pos.id === 'bottom-right' && '↘'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Tiled security button */}
              <button
                onClick={() =>
                  updateConfig({
                    position: config.position === 'tiled' ? 'bottom-right' : 'tiled',
                    rotationAngle: config.position === 'tiled' ? 0 : -30,
                    opacity: config.position === 'tiled' ? 0.9 : 0.35,
                  })
                }
                className={`mt-2.5 w-full flex items-center justify-center gap-2 rounded-md border py-1.5 text-xs font-semibold transition ${
                  config.position === 'tiled'
                    ? 'border-[#4D7CFF] bg-[#4D7CFF]/20 text-[#88A8FF]'
                    : 'border-[#1E366E] bg-[#0E1D45] text-blue-200/75 hover:text-white'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Diagonal Anti-Theft Security Tiling</span>
              </button>
            </div>

            {/* Size Slider */}
            <div>
              <div className="flex justify-between text-xs font-medium text-blue-200 mb-1">
                <span>Watermark Size / Scale</span>
                <span className="font-mono text-white font-bold">{config.fontSizePercent}% edge</span>
              </div>
              <input
                type="range"
                min="1.0"
                max="14.0"
                step="0.2"
                value={config.fontSizePercent}
                onChange={(e) => updateConfig({ fontSizePercent: parseFloat(e.target.value) })}
                className="w-full accent-[#4D7CFF]"
              />
              <div className="flex justify-between text-[10px] text-blue-300/60">
                <span>Tiny (1%)</span>
                <span>Balanced (4%)</span>
                <span>Prominent (14%)</span>
              </div>
            </div>

            {/* Opacity Slider */}
            <div>
              <div className="flex justify-between text-xs font-medium text-blue-200 mb-1">
                <span>Watermark Opacity</span>
                <span className="font-mono text-white font-bold">
                  {Math.round(config.opacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0.05"
                max="1.0"
                step="0.01"
                value={config.opacity}
                onChange={(e) => updateConfig({ opacity: parseFloat(e.target.value) })}
                className="w-full accent-[#4D7CFF]"
              />
              <div className="flex justify-between text-[10px] text-blue-300/60">
                <span>Subtle (10%)</span>
                <span>Standard (80%)</span>
                <span>Solid (100%)</span>
              </div>
            </div>

            {/* Margin & X/Y Offsets */}
            <div className="space-y-2 pt-2 border-t border-[#1E366E]">
              <div className="flex justify-between text-xs font-medium text-blue-200 mb-1">
                <span>Edge Margin</span>
                <span className="font-mono text-white font-bold">{config.marginPercent}%</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="15.0"
                step="0.5"
                value={config.marginPercent}
                onChange={(e) => updateConfig({ marginPercent: parseFloat(e.target.value) })}
                className="w-full accent-[#4D7CFF]"
              />

              {/* Rotation Angle */}
              <div className="pt-2">
                <div className="flex justify-between text-xs font-medium text-blue-200 mb-1">
                  <span>Rotation Angle</span>
                  <span className="font-mono text-white font-bold">{config.rotationAngle || 0}°</span>
                </div>
                <input
                  type="range"
                  min="-90"
                  max="90"
                  step="5"
                  value={config.rotationAngle || 0}
                  onChange={(e) => updateConfig({ rotationAngle: parseInt(e.target.value) })}
                  className="w-full accent-[#4D7CFF]"
                />
                <div className="flex gap-1 mt-1 justify-end">
                  <button
                    onClick={() => updateConfig({ rotationAngle: 0 })}
                    className="px-1.5 py-0.5 text-[9px] bg-[#0E1D45] text-blue-200 rounded hover:text-white"
                  >
                    0° Flat
                  </button>
                  <button
                    onClick={() => updateConfig({ rotationAngle: -45 })}
                    className="px-1.5 py-0.5 text-[9px] bg-[#0E1D45] text-blue-200 rounded hover:text-white"
                  >
                    -45°
                  </button>
                  <button
                    onClick={() => updateConfig({ rotationAngle: 45 })}
                    className="px-1.5 py-0.5 text-[9px] bg-[#0E1D45] text-blue-200 rounded hover:text-white"
                  >
                    +45°
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Style, Colors & FX */}
        {activeTab === 'style' && (
          <div className="rounded-xl border border-[#1E366E] bg-[#0B1736] p-4 space-y-4 shadow-xl">
            {/* Color Picker & Palettes */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-white mb-2">
                Watermark Color
              </label>
              <div className="flex items-center gap-2 mb-2">
                <input
                  type="color"
                  value={config.color}
                  onChange={(e) => updateConfig({ color: e.target.value })}
                  className="h-8 w-10 cursor-pointer rounded border border-[#1E366E] bg-[#071026] p-0.5"
                />
                <input
                  type="text"
                  value={config.color}
                  onChange={(e) => updateConfig({ color: e.target.value })}
                  className="w-28 rounded border border-[#1E366E] bg-[#071026] px-2 py-1 text-xs font-mono text-white uppercase focus:border-[#4D7CFF] focus:outline-none"
                />
              </div>

              {/* Quick Swatches */}
              <div className="flex gap-1.5 flex-wrap">
                {colorPresets.map((c) => (
                  <button
                    key={c.value}
                    onClick={() => updateConfig({ color: c.value })}
                    className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] transition ${
                      config.color.toUpperCase() === c.value.toUpperCase()
                        ? 'border-[#4D7CFF] bg-[#4D7CFF]/20 text-white'
                        : 'border-[#1E366E] bg-[#0E1D45] text-blue-200/75 hover:text-white'
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.value }} />
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Protective Drop Shadow */}
            <div className="rounded-lg border border-[#1E366E] bg-[#071026] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Protective Drop Shadow</span>
                <input
                  type="checkbox"
                  checked={config.shadow}
                  onChange={(e) => updateConfig({ shadow: e.target.checked })}
                  className="h-4 w-4 rounded border-[#1E366E] bg-[#071026] text-[#4D7CFF] focus:ring-[#4D7CFF]"
                />
              </div>
              {config.shadow && (
                <div>
                  <div className="flex justify-between text-[11px] text-blue-200/75 mb-1">
                    <span>Shadow Blur</span>
                    <span className="font-mono text-white">{config.shadowBlur || 18}%</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    value={config.shadowBlur || 18}
                    onChange={(e) => updateConfig({ shadowBlur: parseInt(e.target.value) })}
                    className="w-full accent-[#4D7CFF]"
                  />
                </div>
              )}
            </div>

            {/* Background Pill / Badge Box */}
            <div className="rounded-lg border border-[#1E366E] bg-[#071026] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Translucent Badge / Pill Box</span>
                <input
                  type="checkbox"
                  checked={config.bgBadge}
                  onChange={(e) => updateConfig({ bgBadge: e.target.checked })}
                  className="h-4 w-4 rounded border-[#1E366E] bg-[#071026] text-[#4D7CFF] focus:ring-[#4D7CFF]"
                />
              </div>
              {config.bgBadge && (
                <div className="space-y-2 pt-1">
                  <div className="flex justify-between text-[11px] text-blue-200/75">
                    <span>Badge Opacity</span>
                    <span className="font-mono text-white">
                      {Math.round((config.bgBadgeOpacity ?? 0.7) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="1.0"
                    step="0.05"
                    value={config.bgBadgeOpacity ?? 0.7}
                    onChange={(e) => updateConfig({ bgBadgeOpacity: parseFloat(e.target.value) })}
                    className="w-full accent-[#4D7CFF]"
                  />
                </div>
              )}
            </div>

            {/* Contrast Stroke Outline */}
            <div className="rounded-lg border border-[#1E366E] bg-[#071026] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">High-Contrast Stroke Outline</span>
                <input
                  type="checkbox"
                  checked={config.stroke}
                  onChange={(e) => updateConfig({ stroke: e.target.checked })}
                  className="h-4 w-4 rounded border-[#1E366E] bg-[#071026] text-[#4D7CFF] focus:ring-[#4D7CFF]"
                />
              </div>
              {config.stroke && (
                <div className="space-y-2 pt-1">
                  <div className="flex justify-between text-[11px] text-blue-200/75">
                    <span>Stroke Width</span>
                    <span className="font-mono text-white">{config.strokeWidth || 3}px</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="8"
                    value={config.strokeWidth || 3}
                    onChange={(e) => updateConfig({ strokeWidth: parseInt(e.target.value) })}
                    className="w-full accent-[#4D7CFF]"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 4: Logo Upload & Scaling */}
        {activeTab === 'logo' && (
          <div className="rounded-xl border border-[#1E366E] bg-[#0B1736] p-4 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-white">
                Logo Graphic Watermark
              </label>
              <button
                onClick={() => updateConfig({ type: 'logo' })}
                className="text-[10px] text-[#4D7CFF] font-semibold hover:underline"
              >
                Set as Active Mode
              </button>
            </div>

            {/* Upload Area */}
            <div
              onClick={() => logoInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#1E366E] bg-[#071026] p-4 text-center hover:border-[#4D7CFF] hover:bg-[#0E1D45] transition"
            >
              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/svg+xml,image/jpeg"
                onChange={handleLogoUpload}
                className="hidden"
              />
              {config.logoDataUrl ? (
                <div className="flex flex-col items-center gap-2">
                  <img
                    src={config.logoDataUrl}
                    alt="Logo preview"
                    className="max-h-16 max-w-full object-contain filter drop-shadow"
                  />
                  <span className="text-[10px] text-[#4D7CFF]">Click to change logo</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1.5">
                  <Upload className="h-6 w-6 text-blue-300/60" />
                  <span className="text-xs font-semibold text-white">Upload Brand Logo</span>
                  <span className="text-[10px] text-blue-200/70">Transparent PNG or SVG recommended</span>
                </div>
              )}
            </div>

            {/* Logo Scale Slider */}
            <div>
              <div className="flex justify-between text-xs font-medium text-blue-200 mb-1">
                <span>Logo Scale</span>
                <span className="font-mono text-white font-bold">{config.logoScalePercent || 18}%</span>
              </div>
              <input
                type="range"
                min="5"
                max="45"
                step="1"
                value={config.logoScalePercent || 18}
                onChange={(e) => updateConfig({ logoScalePercent: parseInt(e.target.value) })}
                className="w-full accent-[#4D7CFF]"
              />
            </div>

            {/* Blend Mode */}
            <div>
              <label className="block text-xs font-medium text-blue-200 mb-1">
                Composite Blend Mode
              </label>
              <select
                value={config.blendMode || 'source-over'}
                onChange={(e) =>
                  updateConfig({ blendMode: e.target.value as GlobalCompositeOperation })
                }
                className="w-full rounded-md border border-[#1E366E] bg-[#071026] px-3 py-2 text-xs text-white focus:border-[#4D7CFF] focus:outline-none"
              >
                {BLEND_MODES.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Live Interactive Preview Canvas (Right 7 Cols) */}
      <div className="space-y-4 lg:col-span-7">
        {/* Preview Frame Container */}
        <div className="relative flex flex-col rounded-xl border border-[#1E366E] bg-[#0B1736] p-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-[#1E366E] pb-3 mb-3">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-[#4D7CFF]" />
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                Live High-Precision Canvas Preview
              </span>
            </div>

            <div className="flex items-center gap-2">
              {isRendering && (
                <span className="text-[10px] text-[#4D7CFF] animate-pulse">Rendering 60FPS...</span>
              )}
              <button
                onClick={handleDownloadTestSample}
                className="flex items-center gap-1.5 rounded-md border border-[#1E366E] bg-[#0E1D45] px-2.5 py-1 text-xs font-semibold text-white hover:border-[#4D7CFF]"
              >
                <Download className="h-3 w-3 text-[#4D7CFF]" />
                <span>Save Sample</span>
              </button>
            </div>
          </div>

          {/* Interactive Canvas */}
          <div className="relative flex min-h-[360px] items-center justify-center overflow-hidden rounded-lg bg-[#050B1A] border border-[#1E366E]">
            <canvas
              ref={previewCanvasRef}
              className="max-h-[500px] w-auto max-w-full object-contain rounded shadow-lg"
            />
          </div>

          {/* Photo Switcher Reel */}
          <div className="mt-3">
            {activePhotos.length > 0 ? (
              <>
                <div className="text-[10px] font-bold uppercase tracking-wider text-blue-300/70 mb-1.5">
                  Switch Photo to Test Watermark Against Different Backgrounds:
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {activePhotos.map((p) => {
                    const isCurrent = p.id === activePhoto?.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => setSelectedPhotoId(p.id)}
                        className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-md border transition ${
                          isCurrent
                            ? 'border-[#4D7CFF] ring-2 ring-[#4D7CFF]/40'
                            : 'border-[#1E366E] opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img src={p.originalUrl} alt={p.name} className="h-full w-full object-cover" />
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="text-xs text-blue-200/80 bg-[#071026] rounded-lg p-3 border border-[#1E366E] text-center">
                Previewing on live studio canvas. Upload photos in the Gallery to test on your project captures.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
