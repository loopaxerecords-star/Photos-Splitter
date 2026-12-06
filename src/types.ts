export type FolderTarget = 'folderA' | 'folderB' | string;

export interface RedEyeSpot {
  id: string;
  x: number; // 0..1 relative horizontal coordinate
  y: number; // 0..1 relative vertical coordinate
  radius: number; // 0..1 relative radius based on min image dimension
  confidence: number; // 0..1 detection confidence score
  enabled: boolean;
  manual?: boolean;
}

export interface RedEyeCorrectionData {
  applied: boolean;
  intensity: number; // 0.1 to 1.0 (default 0.9)
  darkening: number; // 0.1 to 1.0 pupil darkening (default 0.8)
  feather: number; // 0.1 to 1.0 edge softness (default 0.6)
  preserveGlint: boolean; // keep specular catchlight reflections
  spots: RedEyeSpot[];
  correctedUrl?: string; // High-res corrected data URL
  correctedThumbnailUrl?: string;
  autoDetectedCount?: number;
}

export interface PhotoItem {
  id: string;
  name: string;
  originalUrl: string;
  file?: File;
  width: number;
  height: number;
  sizeBytes: number;
  sizeFormatted: string;
  aspectRatio: string;
  folder: FolderTarget;
  tags: string[];
  scene?: string; // AI detected scene
  sceneConfidence?: number; // 0.0 - 1.0
  redEyeData?: RedEyeCorrectionData;
  hasRedEyeCorrection?: boolean;
  isTrashed: boolean;
  trashedAt?: number;
  isFavorite?: boolean;
  rating?: number;
  dateAdded: number;
  captureTimestamp?: number; // Simulated camera capture timestamp
  captureDateFormatted?: string;
  cameraModel?: string;
}

export type WatermarkPosition =
  | 'bottom-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'top-right'
  | 'top-left'
  | 'top-center'
  | 'middle-left'
  | 'middle-right'
  | 'center'
  | 'tiled'
  | 'custom';

export type WatermarkStyle =
  | 'signature'
  | 'modern'
  | 'badge'
  | 'minimal'
  | 'editorial'
  | 'bordered'
  | 'frosted-pill'
  | 'gold-foil';

export interface WatermarkConfig {
  type: 'text' | 'logo';
  text: string;
  subtext: string;
  fontFamily: string;
  style: WatermarkStyle;
  fontSizePercent: number; // 1% to 15% of shortest image edge
  color: string;
  opacity: number; // 0.05 to 1.0
  position: WatermarkPosition;
  marginPercent: number; // 0% to 15%
  offsetXPercent: number; // -50% to +50%
  offsetYPercent: number; // -50% to +50%
  rotationAngle: number; // -180 deg to +180 deg
  shadow: boolean;
  shadowBlur: number;
  shadowColor: string;
  stroke: boolean;
  strokeColor: string;
  strokeWidth: number;
  bgBadge: boolean;
  bgBadgeColor: string;
  bgBadgeOpacity: number;
  logoDataUrl?: string;
  logoScalePercent: number; // 5% to 50%
  logoInvertColor?: boolean;
  includeCopyrightSymbol: boolean;
  includeDateStamp?: boolean;
  blendMode: GlobalCompositeOperation;
}

export type SplitCriteriaType =
  | 'equal-split'
  | 'date-timeline'
  | 'event-tags'
  | 'ai-scenes'
  | 'rating-priority'
  | 'aspect-ratio';

export type SplitAlgorithm =
  | 'alternating'
  | 'random'
  | 'halves'
  | 'smart-burst'
  | 'date-chronological'
  | 'date-morning-evening'
  | 'tag-ceremony-party'
  | 'tag-custom-map'
  | 'ai-scene-clustering'
  | 'rating-vip';

export interface CustomFolder {
  id: string;
  name: string;
  color: string;
  description?: string;
  matchTags?: string[];
  matchScenes?: string[];
}

export interface FolderConfig {
  folderAName: string;
  folderBName: string;
  folderAColor: string;
  folderBColor: string;
  customFolders?: CustomFolder[];
  activeCriteria?: SplitCriteriaType;
}

export interface ExportPreset {
  id: string;
  name: string;
  platform: string;
  format: 'image/jpeg' | 'image/png' | 'image/webp';
  quality: number;
  maxDimension?: number;
  aspectRatioRatio?: number;
  aspectLabel?: string;
  description: string;
  iconName: string;
}

export type ViewFilter = 'all' | 'folderA' | 'folderB' | 'unassigned' | 'favorites' | 'trash' | string;
