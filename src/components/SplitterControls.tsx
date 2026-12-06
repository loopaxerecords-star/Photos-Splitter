import React, { useState } from 'react';
import {
  FolderSync,
  Shuffle,
  GitCompare,
  ArrowLeftRight,
  RotateCcw,
  Sparkles,
  Calendar,
  Tag,
  Eye,
  CheckCircle2,
  Split,
  Plus,
  Trash2,
  Layers,
  Clock,
  Wand2,
  ChevronRight,
  Filter,
} from 'lucide-react';
import { AVAILABLE_SCENES, POPULAR_TAGS } from '../data/samplePhotos';
import { CustomFolder, FolderConfig, PhotoItem, SplitAlgorithm, SplitCriteriaType } from '../types';

interface SplitterControlsProps {
  photos: PhotoItem[];
  folderConfig: FolderConfig;
  onUpdateFolderConfig: (config: FolderConfig) => void;
  onApplySplit: (algorithm: SplitAlgorithm, customParams?: any) => void;
  onSwapFolders: () => void;
  onResetSplit: () => void;
  onRunAiSceneDetection: () => void;
  isDetectingAi?: boolean;
}

export const SplitterControls: React.FC<SplitterControlsProps> = ({
  photos,
  folderConfig,
  onUpdateFolderConfig,
  onApplySplit,
  onSwapFolders,
  onResetSplit,
  onRunAiSceneDetection,
  isDetectingAi = false,
}) => {
  const [activeCriteriaTab, setActiveCriteriaTab] = useState<SplitCriteriaType>(
    folderConfig.activeCriteria || 'equal-split'
  );
  const [selectedTagFolderA, setSelectedTagFolderA] = useState<string[]>([]);
  const [selectedTagFolderB, setSelectedTagFolderB] = useState<string[]>([]);
  const [selectedSceneA, setSelectedSceneA] = useState<string[]>([]);
  const [selectedSceneB, setSelectedSceneB] = useState<string[]>([]);

  const activePhotos = photos.filter((p) => !p.isTrashed);
  const total = activePhotos.length;
  const folderACount = activePhotos.filter((p) => p.folder === 'folderA').length;
  const folderBCount = activePhotos.filter((p) => p.folder === 'folderB').length;
  const unassignedCount = activePhotos.filter((p) => p.folder === 'unassigned' || !p.folder).length;

  const percentA = total > 0 ? Math.round((folderACount / total) * 100) : 0;
  const percentB = total > 0 ? Math.round((folderBCount / total) * 100) : 0;
  const percentUnassigned = total > 0 ? Math.round((unassignedCount / total) * 100) : 0;

  const isBalanced = total > 0 && Math.abs(folderACount - folderBCount) <= 1 && unassignedCount === 0;

  // Extract all unique tags present in photos
  const allExistingTags = Array.from(
    new Set(activePhotos.flatMap((p) => p.tags || []).filter(Boolean))
  );

  const handleApplyTagSplit = () => {
    onApplySplit('tag-custom-map', {
      tagsA: selectedTagFolderA,
      tagsB: selectedTagFolderB,
    });
  };

  const handleApplySceneSplit = () => {
    onApplySplit('ai-scene-clustering', {
      scenesA: selectedSceneA,
      scenesB: selectedSceneB,
    });
  };

  const toggleTagA = (tag: string) => {
    setSelectedTagFolderA((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const toggleTagB = (tag: string) => {
    setSelectedTagFolderB((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const toggleSceneA = (scene: string) => {
    setSelectedSceneA((prev) =>
      prev.includes(scene) ? prev.filter((s) => s !== scene) : [...prev, scene]
    );
  };

  const toggleSceneB = (scene: string) => {
    setSelectedSceneB((prev) =>
      prev.includes(scene) ? prev.filter((s) => s !== scene) : [...prev, scene]
    );
  };

  return (
    <div className="space-y-6">
      {/* Overview Container */}
      <div className="rounded-xl border border-[#1E366E] bg-[#0B1736] p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1E366E] pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4D7CFF]/15 text-[#4D7CFF] border border-[#4D7CFF]/30">
                <Split className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white font-['Outfit'] sm:text-lg">
                  Multi-Criteria Smart Event Splitter
                </h2>
                <p className="text-xs text-blue-200/75">
                  Automatically divide photo collections by 50/50 balance, chronological capture time, user event tags, or AI-detected scenes.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onRunAiSceneDetection}
              disabled={isDetectingAi || total === 0}
              className="flex items-center gap-1.5 rounded-lg border border-[#4D7CFF]/40 bg-[#4D7CFF]/15 px-3 py-1.5 text-xs font-semibold text-[#88A8FF] hover:bg-[#4D7CFF]/25 disabled:opacity-50"
            >
              <Wand2 className={`h-3.5 w-3.5 ${isDetectingAi ? 'animate-spin' : ''}`} />
              <span>{isDetectingAi ? 'Analyzing Scenes...' : 'Run AI Scene Detection'}</span>
            </button>

            {total > 0 && (
              <div>
                {isBalanced ? (
                  <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400 border border-emerald-500/30">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Balanced (50/50)
                  </span>
                ) : (
                  <span className="rounded-full bg-[#0E1D45] border border-[#1E366E] px-3 py-1 text-xs font-medium text-blue-200">
                    {unassignedCount > 0 ? `${unassignedCount} Unassigned` : 'Custom Split'}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Folder Naming & Distribution Meter */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Party A Card */}
          <div className="rounded-lg border border-blue-500/30 bg-blue-950/30 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#88A8FF]">
                Album Folder A
              </span>
              <span className="rounded bg-blue-500/20 px-2 py-0.5 font-mono text-xs font-bold text-[#88A8FF]">
                {folderACount} photos ({percentA}%)
              </span>
            </div>
            <div className="mt-2">
              <input
                type="text"
                value={folderConfig.folderAName}
                onChange={(e) =>
                  onUpdateFolderConfig({ ...folderConfig, folderAName: e.target.value })
                }
                placeholder="e.g. Folder A, Set 1, Highlights..."
                className="w-full rounded-md border border-blue-500/30 bg-[#071026] px-3 py-1.5 text-xs font-semibold text-white placeholder-blue-300/40 focus:border-[#4D7CFF] focus:outline-none"
              />
            </div>
          </div>

          {/* Party B Card */}
          <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                Album Folder B
              </span>
              <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-xs font-bold text-amber-300">
                {folderBCount} photos ({percentB}%)
              </span>
            </div>
            <div className="mt-2">
              <input
                type="text"
                value={folderConfig.folderBName}
                onChange={(e) =>
                  onUpdateFolderConfig({ ...folderConfig, folderBName: e.target.value })
                }
                placeholder="e.g. Folder B, Set 2, Archive..."
                className="w-full rounded-md border border-amber-500/30 bg-[#071026] px-3 py-1.5 text-xs font-semibold text-white placeholder-blue-300/40 focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Visual Progress / Ratio Bar */}
        {total > 0 && (
          <div className="mt-4 space-y-1.5">
            <div className="flex justify-between text-[11px] text-blue-200/70">
              <span className="text-[#88A8FF] font-semibold">{folderConfig.folderAName || 'Folder A'}: {folderACount}</span>
              {unassignedCount > 0 && <span className="text-blue-200/60">Unassigned: {unassignedCount}</span>}
              <span className="text-amber-400 font-semibold">{folderConfig.folderBName || 'Folder B'}: {folderBCount}</span>
            </div>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#071026] p-0.5 border border-[#1E366E]">
              <div
                style={{ width: `${percentA}%` }}
                className="h-full rounded-l-full bg-blue-500 transition-all duration-300"
              />
              {unassignedCount > 0 && (
                <div
                  style={{ width: `${percentUnassigned}%` }}
                  className="h-full bg-[#1E366E] transition-all duration-300"
                />
              )}
              <div
                style={{ width: `${percentB}%` }}
                className="h-full rounded-r-full bg-amber-500 transition-all duration-300"
              />
            </div>
          </div>
        )}

        {/* Splitting Strategy Tabs */}
        <div className="mt-6 border-t border-[#1E366E] pt-5">
          <div className="flex items-center justify-between mb-3">
            <label className="text-xs font-bold uppercase tracking-wider text-white">
              Choose Splitting Criteria
            </label>
          </div>

          <div className="flex rounded-lg border border-[#1E366E] bg-[#071026] p-1 mb-4 flex-wrap">
            <button
              onClick={() => setActiveCriteriaTab('equal-split')}
              className={`flex-1 min-w-[120px] flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition ${
                activeCriteriaTab === 'equal-split'
                  ? 'bg-[#172C63] text-white shadow-sm'
                  : 'text-blue-200/70 hover:text-white'
              }`}
            >
              <GitCompare className="h-3.5 w-3.5" />
              <span>50/50 Balance</span>
            </button>
            <button
              onClick={() => setActiveCriteriaTab('date-timeline')}
              className={`flex-1 min-w-[120px] flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition ${
                activeCriteriaTab === 'date-timeline'
                  ? 'bg-[#172C63] text-white shadow-sm'
                  : 'text-blue-200/70 hover:text-white'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Date & Timeline</span>
            </button>
            <button
              onClick={() => setActiveCriteriaTab('event-tags')}
              className={`flex-1 min-w-[120px] flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition ${
                activeCriteriaTab === 'event-tags'
                  ? 'bg-[#172C63] text-white shadow-sm'
                  : 'text-blue-200/70 hover:text-white'
              }`}
            >
              <Tag className="h-3.5 w-3.5" />
              <span>Event Tags</span>
            </button>
            <button
              onClick={() => setActiveCriteriaTab('ai-scenes')}
              className={`flex-1 min-w-[120px] flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition ${
                activeCriteriaTab === 'ai-scenes'
                  ? 'bg-[#172C63] text-white shadow-sm'
                  : 'text-blue-200/70 hover:text-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Scene Detection</span>
            </button>
          </div>

          {/* Criteria 1: 50/50 Balance & Alternating */}
          {activeCriteriaTab === 'equal-split' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <button
                disabled={total === 0}
                onClick={() => onApplySplit('alternating')}
                className="flex flex-col items-start rounded-lg border border-[#1E366E] bg-[#0E1D45] p-3 text-left transition hover:border-[#4D7CFF] hover:bg-[#132657] group"
              >
                <div className="flex items-center gap-2 text-[#4D7CFF] font-semibold text-xs mb-1">
                  <GitCompare className="h-4 w-4" />
                  <span>Alternating (A/B/A/B)</span>
                </div>
                <p className="text-[11px] text-blue-200/75">
                  Evenly distributes shots so both parties get balanced captures throughout the whole shoot.
                </p>
              </button>

              <button
                disabled={total === 0}
                onClick={() => onApplySplit('smart-burst')}
                className="flex flex-col items-start rounded-lg border border-[#1E366E] bg-[#0E1D45] p-3 text-left transition hover:border-[#4D7CFF] hover:bg-[#132657] group"
              >
                <div className="flex items-center gap-2 text-pink-400 font-semibold text-xs mb-1">
                  <Layers className="h-4 w-4" />
                  <span>Paired Burst Split</span>
                </div>
                <p className="text-[11px] text-blue-200/75">
                  Groups pairs of consecutive camera bursts (shot A & shot B) and gives one to each party.
                </p>
              </button>

              <button
                disabled={total === 0}
                onClick={() => onApplySplit('random')}
                className="flex flex-col items-start rounded-lg border border-[#1E366E] bg-[#0E1D45] p-3 text-left transition hover:border-[#4D7CFF] hover:bg-[#132657] group"
              >
                <div className="flex items-center gap-2 text-indigo-400 font-semibold text-xs mb-1">
                  <Shuffle className="h-4 w-4" />
                  <span>Random 50/50 Shuffle</span>
                </div>
                <p className="text-[11px] text-blue-200/75">
                  Randomizes photo order into equal halves for an unpredictable, varied selection.
                </p>
              </button>

              <button
                disabled={total === 0}
                onClick={() => onApplySplit('rating-vip')}
                className="flex flex-col items-start rounded-lg border border-[#1E366E] bg-[#0E1D45] p-3 text-left transition hover:border-[#4D7CFF] hover:bg-[#132657] group"
              >
                <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs mb-1">
                  <Sparkles className="h-4 w-4" />
                  <span>VIP Highlights Split</span>
                </div>
                <p className="text-[11px] text-blue-200/75">
                  Balances 5-star favorite hero shots equally across both folders first, then fills remaining.
                </p>
              </button>
            </div>
          )}

          {/* Criteria 2: Date & Timeline */}
          {activeCriteriaTab === 'date-timeline' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <button
                disabled={total === 0}
                onClick={() => onApplySplit('date-chronological')}
                className="flex flex-col items-start rounded-lg border border-[#1E366E] bg-[#0E1D45] p-3 text-left transition hover:border-[#4D7CFF] hover:bg-[#132657] group"
              >
                <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs mb-1">
                  <Clock className="h-4 w-4" />
                  <span>Timeline First Half / Second Half</span>
                </div>
                <p className="text-[11px] text-blue-200/75">
                  Splits the timeline in the middle: First half of event captures to Folder A, second half to Folder B.
                </p>
              </button>

              <button
                disabled={total === 0}
                onClick={() => onApplySplit('date-morning-evening')}
                className="flex flex-col items-start rounded-lg border border-[#1E366E] bg-[#0E1D45] p-3 text-left transition hover:border-[#4D7CFF] hover:bg-[#132657] group"
              >
                <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs mb-1">
                  <Calendar className="h-4 w-4" />
                  <span>Day Prep & Ceremony / Evening Reception</span>
                </div>
                <p className="text-[11px] text-blue-200/75">
                  Sorts morning/afternoon prep and vows into Folder A, and sundown/evening festivities into Folder B.
                </p>
              </button>

              <button
                disabled={total === 0}
                onClick={() => onApplySplit('halves')}
                className="flex flex-col items-start rounded-lg border border-[#1E366E] bg-[#0E1D45] p-3 text-left transition hover:border-[#4D7CFF] hover:bg-[#132657] group"
              >
                <div className="flex items-center gap-2 text-blue-400 font-semibold text-xs mb-1">
                  <FolderSync className="h-4 w-4" />
                  <span>Sequential 50% Chunking</span>
                </div>
                <p className="text-[11px] text-blue-200/75">
                  Splits strictly by capture index order without interleaving.
                </p>
              </button>
            </div>
          )}

          {/* Criteria 3: User Event Tags */}
          {activeCriteriaTab === 'event-tags' && (
            <div className="rounded-lg border border-[#1E366E] bg-[#071026] p-4 space-y-4">
              <p className="text-xs text-blue-200/75">
                Select which event tags belong to each folder. Photos matching selected tags will be routed automatically:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Folder A Tags */}
                <div className="rounded-md border border-blue-500/30 bg-blue-950/20 p-3 space-y-2">
                  <span className="text-xs font-bold text-[#88A8FF]">
                    Assign to {folderConfig.folderAName || 'Folder A'}:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {POPULAR_TAGS.map((tag) => {
                      const isSelected = selectedTagFolderA.includes(tag);
                      return (
                        <button
                          key={tag}
                          onClick={() => toggleTagA(tag)}
                          className={`rounded px-2 py-1 text-[11px] font-mono transition ${
                            isSelected
                              ? 'bg-blue-600 text-white font-bold'
                              : 'bg-[#0E1D45] text-blue-200/80 hover:text-white'
                          }`}
                        >
                          #{tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Folder B Tags */}
                <div className="rounded-md border border-amber-500/30 bg-amber-950/15 p-3 space-y-2">
                  <span className="text-xs font-bold text-amber-400">
                    Assign to {folderConfig.folderBName || 'Folder B'}:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {POPULAR_TAGS.map((tag) => {
                      const isSelected = selectedTagFolderB.includes(tag);
                      return (
                        <button
                          key={tag}
                          onClick={() => toggleTagB(tag)}
                          className={`rounded px-2 py-1 text-[11px] font-mono transition ${
                            isSelected
                              ? 'bg-amber-600 text-white font-bold'
                              : 'bg-[#0E1D45] text-blue-200/80 hover:text-white'
                          }`}
                        >
                          #{tag}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={handleApplyTagSplit}
                  className="flex items-center gap-2 rounded-md bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 hover:bg-blue-50"
                >
                  <Tag className="h-3.5 w-3.5" />
                  <span>Apply Tag-Based Split</span>
                </button>
              </div>
            </div>
          )}

          {/* Criteria 4: AI Scene Detection */}
          {activeCriteriaTab === 'ai-scenes' && (
            <div className="rounded-lg border border-[#1E366E] bg-[#071026] p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    AI Scene Classification Routing
                  </h4>
                  <p className="text-xs text-blue-200/75">
                    Route photos based on AI-classified scene categories (Ceremony, Portraits, Party, Sunset, Details).
                  </p>
                </div>
                <button
                  onClick={() => onApplySplit('ai-scene-clustering')}
                  className="rounded bg-[#4D7CFF]/20 border border-[#4D7CFF]/40 px-3 py-1 text-xs font-semibold text-[#88A8FF] hover:bg-[#4D7CFF] hover:text-white"
                >
                  Auto-Balance All Scenes
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Scene Routing A */}
                <div className="rounded-md border border-blue-500/30 bg-blue-950/20 p-3 space-y-2">
                  <span className="text-xs font-bold text-[#88A8FF]">
                    Scenes for {folderConfig.folderAName || 'Folder A'}:
                  </span>
                  <div className="space-y-1">
                    {AVAILABLE_SCENES.map((scene) => {
                      const isSelected = selectedSceneA.includes(scene);
                      return (
                        <label
                          key={scene}
                          className="flex items-center justify-between rounded p-1 text-xs text-blue-100 hover:bg-[#0E1D45] cursor-pointer"
                        >
                          <span>{scene}</span>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSceneA(scene)}
                            className="rounded border-[#1E366E] bg-[#071026] text-[#4D7CFF]"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Scene Routing B */}
                <div className="rounded-md border border-amber-500/30 bg-amber-950/15 p-3 space-y-2">
                  <span className="text-xs font-bold text-amber-400">
                    Scenes for {folderConfig.folderBName || 'Folder B'}:
                  </span>
                  <div className="space-y-1">
                    {AVAILABLE_SCENES.map((scene) => {
                      const isSelected = selectedSceneB.includes(scene);
                      return (
                        <label
                          key={scene}
                          className="flex items-center justify-between rounded p-1 text-xs text-blue-100 hover:bg-[#0E1D45] cursor-pointer"
                        >
                          <span>{scene}</span>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSceneB(scene)}
                            className="rounded border-[#1E366E] bg-[#071026] text-amber-500"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={handleApplySceneSplit}
                  className="flex items-center gap-2 rounded-md bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 hover:bg-blue-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Apply AI Scene Split</span>
                </button>
              </div>
            </div>
          )}

          {/* Quick Swap & Reset Utilities */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E366E] pt-4">
            <div className="flex items-center gap-2">
              <button
                disabled={total === 0}
                onClick={onSwapFolders}
                className="flex items-center gap-1.5 rounded-md border border-[#1E366E] bg-[#0E1D45] px-3 py-1.5 text-xs font-semibold text-blue-100 hover:border-[#4D7CFF] hover:text-white disabled:opacity-50"
              >
                <ArrowLeftRight className="h-3.5 w-3.5 text-[#4D7CFF]" />
                <span>Swap Folders (A ⇄ B)</span>
              </button>

              <button
                disabled={total === 0}
                onClick={onResetSplit}
                className="flex items-center gap-1.5 rounded-md border border-[#1E366E] bg-[#0E1D45] px-3 py-1.5 text-xs font-semibold text-blue-200/75 hover:text-white disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Split (Unassign All)</span>
              </button>
            </div>

            <p className="text-[11px] text-blue-200/60">
              Tip: You can also click the A / B / Tag badges on any individual photo card to override manually.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
