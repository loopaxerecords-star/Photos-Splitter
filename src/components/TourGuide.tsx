import React, { useEffect, useState, useCallback } from 'react';
import {
  HelpCircle,
  Compass,
  Play,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  X,
  CheckCircle2,
  BookOpen,
  Sparkles,
  Layers,
  Sliders,
  HardDrive,
  Eye,
  Download,
  Trash2,
} from 'lucide-react';

export type GuidanceLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export interface TourStep {
  id: string;
  targetSelector: string;
  requiredTab?: 'gallery' | 'splitter' | 'watermark';
  title: string;
  descriptions: Record<GuidanceLevel, string>;
  featureTag: string;
}

export interface TutorialModule {
  id: string;
  title: string;
  icon: 'upload' | 'splitter' | 'watermark' | 'redeye' | 'export';
  summary: string;
  steps: TourStep[];
}

const COMPLETE_TOUR_STEPS: TourStep[] = [
  {
    id: 'step-upload',
    targetSelector: '#upload-dropzone, #btn-upload-more',
    requiredTab: 'gallery',
    title: 'Import Your Event Photos',
    featureTag: 'Workspace Input',
    descriptions: {
      BEGINNER:
        'Start by dragging and dropping JPEG, PNG, or WebP photos from your computer, or click "Import from Google Drive" to pull albums directly from the cloud. All processing stays 100% private in your browser.',
      INTERMEDIATE:
        'Batch upload local captures or connect Google Drive & Google Picker to load high-resolution photos into the staging gallery.',
      ADVANCED:
        'Client-side multi-file ingestion with automatic aspect-ratio and scene classification.',
    },
  },
  {
    id: 'step-gdrive',
    targetSelector: '#btn-header-gdrive',
    requiredTab: 'gallery',
    title: 'Google Drive & Google Picker Integration',
    featureTag: 'Cloud Import',
    descriptions: {
      BEGINNER:
        'Click "Drive Import" at any time to browse your Google Drive folders or launch the native Google Picker modal to select specific client albums without downloading them manually first.',
      INTERMEDIATE:
        'Authenticate with Google Workspace OAuth to browse Drive folders or pick multi-select images via Google Picker directly into Folder A, Folder B, or Unassigned staging.',
      ADVANCED:
        'OAuth 2.0 read-only Drive API + Google Picker integration with direct blob conversion.',
    },
  },
  {
    id: 'step-gallery',
    targetSelector: '#tab-gallery',
    requiredTab: 'gallery',
    title: 'Gallery Curation & Red-Eye Studio',
    featureTag: 'Curation & Retouch',
    descriptions: {
      BEGINNER:
        'In the Gallery tab, review every photo, mark favorites with a star, filter by AI scenes, and open the Red-Eye Detection Studio on any portrait to automatically fix flash glare.',
      INTERMEDIATE:
        'Filter by Folder A/B, Starred, or Red-Eye Fixed status. Select multiple photos to run batch red-eye reduction or simultaneous batch watermarking.',
      ADVANCED:
        'Multi-criteria filtering, batch selection toolbar, and computer-vision red-eye pupil restoration with specular catchlight preservation.',
    },
  },
  {
    id: 'step-splitter',
    targetSelector: '#tab-splitter',
    requiredTab: 'splitter',
    title: 'Multi-Criteria Dual Album Splitter',
    featureTag: 'Automated Distribution',
    descriptions: {
      BEGINNER:
        'Switch to the Album Splitter tab to rename Folder A and Folder B, then automatically divide your photos evenly (50/50), by capture time, by event tags, or by AI-detected scene categories.',
      INTERMEDIATE:
        'Configure custom folder names and apply Alternating, Paired Burst, Chronological Timeline, Tag-Based, or AI Scene Clustering split algorithms with one click.',
      ADVANCED:
        'Deterministic and heuristic two-party partition engine with live ratio meter and A/B folder swap.',
    },
  },
  {
    id: 'step-watermark',
    targetSelector: '#tab-watermark',
    requiredTab: 'watermark',
    title: '60FPS Live Watermark Designer',
    featureTag: 'Branding Studio',
    descriptions: {
      BEGINNER:
        'Customize your studio signature or upload a transparent PNG logo. Choose from 9 anchor positions or diagonal anti-theft tiling, and see changes immediately on the live preview canvas.',
      INTERMEDIATE:
        'Use instant style presets, dynamic macros ({YEAR}, {DATE}, {FILENAME}), protective drop shadows, or custom composite blend modes.',
      ADVANCED:
        'Resolution-independent relative edge-scaling canvas renderer with configurable typography, stroke, badge box, and blend modes.',
    },
  },
  {
    id: 'step-trash',
    targetSelector: '#btn-open-trash',
    title: 'Non-Destructive Culling Trash Bin',
    featureTag: 'Safe Culling',
    descriptions: {
      BEGINNER:
        'Moved a blurry or duplicate photo to the trash? Click "Trash Bin" to inspect culled shots. Trashed photos are excluded from exports, and you can restore them anytime.',
      INTERMEDIATE:
        'Review rejected captures in the Culling Trash Bin, restore individual items, or permanently purge them from the session.',
      ADVANCED:
        'Non-destructive soft-delete staging isolated from active split calculations and ZIP packaging.',
    },
  },
  {
    id: 'step-export',
    targetSelector: '#btn-open-export',
    title: 'High-Resolution ZIP Export',
    featureTag: 'Client Delivery',
    descriptions: {
      BEGINNER:
        'When your watermark and folder split are ready, click "Export High-Res ZIP" to package your watermarked photos into organized Folder A and Folder B subdirectories inside a single ZIP download.',
      INTERMEDIATE:
        'Choose between Dual Split Subdirectories, Folder A/B standalone archives, or flat structure, and select native camera resolution or web/social platform presets.',
      ADVANCED:
        'Client-side HTML5 Canvas batch encoding with JSZip stream packaging and zero server upload.',
    },
  },
];

const TUTORIAL_MODULES: TutorialModule[] = [
  {
    id: 'tut-full-tour',
    title: 'Complete Studio Walkthrough',
    icon: 'upload',
    summary: 'End-to-end guided tour of importing, culling, splitting, watermarking, and exporting.',
    steps: COMPLETE_TOUR_STEPS,
  },
  {
    id: 'tut-splitting',
    title: 'Smart Two-Party Album Splitting',
    icon: 'splitter',
    summary: 'Learn how to balance photos between Folder A and Folder B using 50/50, timeline, or AI scenes.',
    steps: COMPLETE_TOUR_STEPS.filter((s) => ['step-splitter', 'step-gallery', 'step-export'].includes(s.id)),
  },
  {
    id: 'tut-watermarking',
    title: 'Custom Watermark & Anti-Theft Tiling',
    icon: 'watermark',
    summary: 'Configure studio text, dynamic macros, PNG logos, and diagonal security tiling.',
    steps: COMPLETE_TOUR_STEPS.filter((s) => ['step-watermark', 'step-export'].includes(s.id)),
  },
  {
    id: 'tut-cloud-redeye',
    title: 'Google Drive Import & Red-Eye Reduction',
    icon: 'redeye',
    summary: 'Import directly from Google Drive/Picker and fix flash red-eye on portraits.',
    steps: COMPLETE_TOUR_STEPS.filter((s) => ['step-gdrive', 'step-gallery'].includes(s.id)),
  },
];

interface TourPreferences {
  onboardingDone: boolean;
  guidanceLevel: GuidanceLevel;
  completedTutorials: string[];
  savedTourId: string | null;
  savedStepIndex: number;
}

const STORAGE_KEY = 'ps_tour_guide_prefs_v1';

const DEFAULT_PREFS: TourPreferences = {
  onboardingDone: false,
  guidanceLevel: 'BEGINNER',
  completedTutorials: [],
  savedTourId: null,
  savedStepIndex: 0,
};

interface TourGuideProps {
  activeTab: 'gallery' | 'splitter' | 'watermark';
  setActiveTab: (tab: 'gallery' | 'splitter' | 'watermark') => void;
  isHelpHubOpen: boolean;
  setIsHelpHubOpen: (open: boolean) => void;
}

export const TourGuide: React.FC<TourGuideProps> = ({
  activeTab,
  setActiveTab,
  isHelpHubOpen,
  setIsHelpHubOpen,
}) => {
  const [prefs, setPrefs] = useState<TourPreferences>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_PREFS;
  });

  const [showFirstTimeBanner, setShowFirstTimeBanner] = useState<boolean>(() => !prefs.onboardingDone);
  const [activeTourSteps, setActiveTourSteps] = useState<TourStep[] | null>(null);
  const [activeTutorialId, setActiveTutorialId] = useState<string | null>(null);
  const [currentStepIdx, setCurrentStepIdx] = useState<number>(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  const currentStep = activeTourSteps ? activeTourSteps[currentStepIdx] : null;

  // Locate target DOM element and switch tab if required
  const updateTargetPosition = useCallback(() => {
    if (!currentStep) {
      setTargetRect(null);
      return;
    }

    if (currentStep.requiredTab && currentStep.requiredTab !== activeTab) {
      setActiveTab(currentStep.requiredTab);
    }

    const selectors = currentStep.targetSelector.split(',').map((s) => s.trim());
    let el: HTMLElement | null = null;
    for (const sel of selectors) {
      const candidate = document.querySelector(sel) as HTMLElement | null;
      if (candidate) {
        el = candidate;
        break;
      }
    }

    if (el) {
      const rect = el.getBoundingClientRect();
      setTargetRect(rect);
    } else {
      setTargetRect(null);
    }
  }, [currentStep, activeTab, setActiveTab]);

  useEffect(() => {
    if (!currentStep) return;
    const timer = setTimeout(() => {
      updateTargetPosition();
    }, 100);

    window.addEventListener('resize', updateTargetPosition);
    window.addEventListener('scroll', updateTargetPosition, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateTargetPosition);
      window.removeEventListener('scroll', updateTargetPosition, true);
    };
  }, [currentStep, updateTargetPosition]);

  const startTutorial = (tutorial: TutorialModule, startIndex = 0) => {
    setIsHelpHubOpen(false);
    setShowFirstTimeBanner(false);
    setActiveTutorialId(tutorial.id);
    setActiveTourSteps(tutorial.steps);
    setCurrentStepIdx(startIndex);
    setPrefs((prev) => ({
      ...prev,
      onboardingDone: true,
      savedTourId: tutorial.id,
      savedStepIndex: startIndex,
    }));
  };

  const handleNextStep = () => {
    if (!activeTourSteps) return;
    if (currentStepIdx < activeTourSteps.length - 1) {
      const nextIdx = currentStepIdx + 1;
      setCurrentStepIdx(nextIdx);
      setPrefs((prev) => ({
        ...prev,
        savedStepIndex: nextIdx,
      }));
    } else {
      // Completed tour
      const finishedId = activeTutorialId || 'tut-full-tour';
      setPrefs((prev) => ({
        ...prev,
        onboardingDone: true,
        savedTourId: null,
        savedStepIndex: 0,
        completedTutorials: Array.from(new Set([...prev.completedTutorials, finishedId])),
      }));
      setActiveTourSteps(null);
      setActiveTutorialId(null);
    }
  };

  const handlePrevStep = () => {
    if (!activeTourSteps || currentStepIdx <= 0) return;
    const prevIdx = currentStepIdx - 1;
    setCurrentStepIdx(prevIdx);
    setPrefs((prev) => ({
      ...prev,
      savedStepIndex: prevIdx,
    }));
  };

  const handleExitTour = (markCompleted = false) => {
    if (markCompleted && activeTutorialId) {
      setPrefs((prev) => ({
        ...prev,
        onboardingDone: true,
        savedTourId: null,
        savedStepIndex: 0,
        completedTutorials: Array.from(new Set([...prev.completedTutorials, activeTutorialId])),
      }));
    } else {
      setPrefs((prev) => ({
        ...prev,
        onboardingDone: true,
      }));
    }
    setActiveTourSteps(null);
    setActiveTutorialId(null);
  };

  const handleDismissFirstTimeBanner = () => {
    setShowFirstTimeBanner(false);
    setPrefs((prev) => ({
      ...prev,
      onboardingDone: true,
    }));
  };

  const setGuidanceLevel = (level: GuidanceLevel) => {
    setPrefs((prev) => ({
      ...prev,
      guidanceLevel: level,
    }));
  };

  const savedTutorial = prefs.savedTourId
    ? TUTORIAL_MODULES.find((m) => m.id === prefs.savedTourId)
    : null;

  return (
    <>
      {/* Non-Blocking First-Time Onboarding Welcome Banner */}
      {showFirstTimeBanner && !activeTourSteps && (
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
          <div className="relative overflow-hidden rounded-2xl border border-sky-400/40 bg-gradient-to-r from-[#0D2150] via-[#112A63] to-[#0B1B42] p-4 sm:p-5 shadow-2xl">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 shadow-inner">
                  <Compass className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm sm:text-base font-bold text-white font-['Outfit']">
                      Welcome to Photos Splitter & Watermark Studio
                    </h2>
                    <span className="rounded-full bg-sky-500/20 border border-sky-400/30 px-2.5 py-0.5 text-[10px] font-bold text-sky-300">
                      INTERACTIVE TOUR GUIDE
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-blue-100/85 max-w-2xl leading-relaxed">
                    Batch watermark high-resolution photos, fix flash red-eye, import from Google Drive & Google Picker, and split event albums between two folders automatically. Take a 60-second interactive tour or jump straight into your project.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {/* Quick Guidance Level Picker */}
                <div className="flex items-center rounded-lg bg-[#071026]/90 p-0.5 border border-[#1E366E] text-[10px]">
                  {(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as GuidanceLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => setGuidanceLevel(lvl)}
                      className={`px-2 py-1 rounded font-semibold transition ${
                        prefs.guidanceLevel === lvl
                          ? 'bg-sky-500 text-slate-950 font-bold'
                          : 'text-blue-200/75 hover:text-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => startTutorial(TUTORIAL_MODULES[0], 0)}
                  className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400 transition active:scale-95"
                >
                  <Play className="h-3.5 w-3.5 fill-slate-950" />
                  <span>Start Interactive Tour</span>
                </button>

                <button
                  onClick={handleDismissFirstTimeBanner}
                  className="rounded-xl border border-[#25448D] bg-[#0B1736] px-3 py-2 text-xs font-semibold text-blue-200 hover:bg-[#132757] hover:text-white transition"
                >
                  Skip for Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Interactive Walkthrough Spotlight & Tooltip */}
      {activeTourSteps && currentStep && (
        <div className="fixed inset-0 z-50 pointer-events-none">
          {/* Highlight ring around actual application DOM element */}
          {targetRect && (
            <div
              className="fixed z-50 rounded-xl border-2 border-amber-400 shadow-[0_0_0_9999px_rgba(4,9,23,0.72),0_0_25px_rgba(245,158,11,0.7)] transition-all duration-300 pointer-events-none"
              style={{
                top: Math.max(4, targetRect.top - 6),
                left: Math.max(4, targetRect.left - 6),
                width: Math.min(window.innerWidth - 8, targetRect.width + 12),
                height: targetRect.height + 12,
              }}
            />
          )}

          {/* Contextual Interactive Walkthrough Card */}
          <div
            className="pointer-events-auto fixed z-50 w-[92vw] max-w-md rounded-2xl border border-sky-400/40 bg-[#0A183B] p-5 text-white shadow-2xl backdrop-blur-xl transition-all duration-300"
            style={
              targetRect
                ? {
                    top:
                      targetRect.bottom + 240 < window.innerHeight
                        ? Math.max(16, targetRect.bottom + 16)
                        : Math.max(16, targetRect.top - 230),
                    left: Math.min(
                      Math.max(16, targetRect.left),
                      Math.max(16, window.innerWidth - 460)
                    ),
                  }
                : {
                    bottom: 24,
                    right: 24,
                  }
            }
          >
            {/* Top Bar: Step counter, Feature badge & Exit */}
            <div className="flex items-center justify-between gap-2 border-b border-[#1E366E] pb-3">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-amber-500/20 border border-amber-500/40 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                  Step {currentStepIdx + 1} of {activeTourSteps.length}
                </span>
                <span className="rounded-md bg-sky-500/15 border border-sky-400/30 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                  {currentStep.featureTag}
                </span>
              </div>

              <button
                onClick={() => handleExitTour(false)}
                className="rounded-lg p-1 text-blue-200/70 hover:bg-[#152A61] hover:text-white transition"
                title="Pause & Exit Tour (Progress is saved)"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Step Title & Adaptive Explanation */}
            <div className="mt-3.5 space-y-2">
              <h3 className="text-base font-bold text-white font-['Outfit']">
                {currentStep.title}
              </h3>
              <p className="text-xs text-blue-100/90 leading-relaxed">
                {currentStep.descriptions[prefs.guidanceLevel]}
              </p>
            </div>

            {/* Adaptive Guidance Level Selector */}
            <div className="mt-4 flex items-center justify-between rounded-xl bg-[#071026] px-3 py-2 border border-[#1E366E]">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-300/80">
                Guidance Depth:
              </span>
              <div className="flex items-center gap-1">
                {(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as GuidanceLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setGuidanceLevel(lvl)}
                    className={`rounded px-2 py-0.5 text-[10px] font-bold transition ${
                      prefs.guidanceLevel === lvl
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-blue-300/70 hover:text-white'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#071026]">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-sky-400 transition-all duration-300"
                style={{
                  width: `${((currentStepIdx + 1) / activeTourSteps.length) * 100}%`,
                }}
              />
            </div>

            {/* Navigation Controls: Back, Skip, Next/Finish */}
            <div className="mt-4 flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrevStep}
                  disabled={currentStepIdx === 0}
                  className="flex items-center gap-1 rounded-xl border border-[#1E366E] bg-[#0E1D45] px-3 py-1.5 text-xs font-semibold text-blue-100 hover:bg-[#162C66] disabled:opacity-40 transition"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Back</span>
                </button>

                <button
                  onClick={() => handleExitTour(true)}
                  className="rounded-xl px-2.5 py-1.5 text-xs font-medium text-blue-300/75 hover:text-white transition"
                >
                  Skip Tour
                </button>
              </div>

              <button
                onClick={handleNextStep}
                className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-1.5 text-xs font-bold text-slate-950 shadow-md hover:bg-amber-400 transition active:scale-95"
              >
                <span>
                  {currentStepIdx === activeTourSteps.length - 1 ? 'Finish Tour' : 'Next Step'}
                </span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contextual Help & Interactive Tutorials Modal */}
      {isHelpHubOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040917]/85 p-4 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#1E366E] bg-[#0B1736] shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#1E366E] bg-[#071026] px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-400">
                  <HelpCircle className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white font-['Outfit'] sm:text-lg">
                    Interactive Tour Guide & Contextual Help Center
                  </h2>
                  <p className="text-xs text-blue-200/75">
                    Step-by-step interactive walkthroughs, adaptive guidance levels, and current screen reference
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsHelpHubOpen(false)}
                className="rounded-xl p-2 text-blue-200/70 hover:bg-[#132757] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Resume Interrupted Tour Banner if applicable */}
              {savedTutorial && prefs.savedStepIndex > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
                  <div>
                    <p className="text-xs font-bold text-amber-300">
                      Resume Interrupted Walkthrough: {savedTutorial.title}
                    </p>
                    <p className="text-[11px] text-blue-100/80 mt-0.5">
                      You left off at Step {prefs.savedStepIndex + 1} of {savedTutorial.steps.length}.
                    </p>
                  </div>
                  <button
                    onClick={() => startTutorial(savedTutorial, prefs.savedStepIndex)}
                    className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition"
                  >
                    <Play className="h-3.5 w-3.5 fill-slate-950" />
                    <span>Resume Step {prefs.savedStepIndex + 1}</span>
                  </button>
                </div>
              )}

              {/* Adaptive Guidance Level Selector */}
              <div className="rounded-xl border border-[#1E366E] bg-[#071026] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                      Adaptive Guidance Level
                    </h3>
                    <p className="text-xs text-blue-200/70 mt-0.5">
                      Tailor walkthrough explanations to your experience level. Saved automatically.
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 rounded-xl bg-[#0B1736] p-1 border border-[#1E366E]">
                    {(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as GuidanceLevel[]).map((level) => (
                      <button
                        key={level}
                        onClick={() => setGuidanceLevel(level)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                          prefs.guidanceLevel === level
                            ? 'bg-sky-500 text-slate-950 shadow'
                            : 'text-blue-200/75 hover:text-white'
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Interactive Guided Tutorials List */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                    <Compass className="h-4 w-4 text-amber-400" />
                    <span>Interactive Guided Walkthroughs</span>
                  </h3>
                  {prefs.completedTutorials.length > 0 && (
                    <button
                      onClick={() =>
                        setPrefs((prev) => ({
                          ...prev,
                          completedTutorials: [],
                          savedTourId: null,
                          savedStepIndex: 0,
                        }))
                      }
                      className="flex items-center gap-1 text-[11px] text-blue-300 hover:text-white"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Reset Completion Progress</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {TUTORIAL_MODULES.map((tut) => {
                    const isCompleted = prefs.completedTutorials.includes(tut.id);
                    return (
                      <div
                        key={tut.id}
                        className="flex flex-col justify-between rounded-xl border border-[#1E366E] bg-[#0E1D45] p-4 transition hover:border-sky-400/50"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-white font-['Outfit']">
                              {tut.title}
                            </span>
                            {isCompleted ? (
                              <span className="flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                                <CheckCircle2 className="h-3 w-3" />
                                Done
                              </span>
                            ) : (
                              <span className="rounded-full bg-[#172C63] px-2 py-0.5 text-[10px] font-mono text-blue-200">
                                {tut.steps.length} steps
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-xs text-blue-200/80 leading-relaxed">
                            {tut.summary}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-end">
                          <button
                            onClick={() => startTutorial(tut, 0)}
                            className="flex items-center gap-1.5 rounded-lg bg-[#172C63] border border-sky-400/30 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500 hover:text-slate-950 transition"
                          >
                            <Play className="h-3 w-3" />
                            <span>{isCompleted ? 'Restart Tutorial' : 'Start Walkthrough'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Contextual Help for Current Screen */}
              <div className="rounded-xl border border-[#1E366E] bg-[#071026] p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-sky-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                    Current Screen Guide:{' '}
                    <span className="text-amber-400 capitalize">{activeTab} Studio</span>
                  </h3>
                </div>

                {activeTab === 'gallery' && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs text-blue-100/85">
                    <div className="rounded-lg bg-[#0B1736] p-3 border border-[#1E366E]">
                      <strong className="text-white flex items-center gap-1.5 mb-1">
                        <HardDrive className="h-3.5 w-3.5 text-amber-400" /> Local & Google Drive Import
                      </strong>
                      Drag and drop files or use Google Drive / Google Picker to load high-res images directly into your session.
                    </div>
                    <div className="rounded-lg bg-[#0B1736] p-3 border border-[#1E366E]">
                      <strong className="text-white flex items-center gap-1.5 mb-1">
                        <Eye className="h-3.5 w-3.5 text-red-400" /> Red-Eye Detection Studio
                      </strong>
                      Hover over any photo and click "Red-Eye" (or press R in Lightbox) to auto-detect and correct flash glare.
                    </div>
                  </div>
                )}

                {activeTab === 'splitter' && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs text-blue-100/85">
                    <div className="rounded-lg bg-[#0B1736] p-3 border border-[#1E366E]">
                      <strong className="text-white flex items-center gap-1.5 mb-1">
                        <Layers className="h-3.5 w-3.5 text-sky-400" /> Multi-Criteria Splitting
                      </strong>
                      Divide photos using 50/50 Alternating, Paired Camera Bursts, Timeline Halves, Event Tags, or AI Scene Categories.
                    </div>
                    <div className="rounded-lg bg-[#0B1736] p-3 border border-[#1E366E]">
                      <strong className="text-white flex items-center gap-1.5 mb-1">
                        <Sparkles className="h-3.5 w-3.5 text-amber-400" /> Manual Folder Overrides
                      </strong>
                      Use the A / B buttons at the bottom of any photo card to fine-tune individual folder assignments.
                    </div>
                  </div>
                )}

                {activeTab === 'watermark' && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs text-blue-100/85">
                    <div className="rounded-lg bg-[#0B1736] p-3 border border-[#1E366E]">
                      <strong className="text-white flex items-center gap-1.5 mb-1">
                        <Sliders className="h-3.5 w-3.5 text-amber-400" /> Typography & PNG Logos
                      </strong>
                      Switch between custom typography with dynamic macros or upload a transparent brand logo PNG/SVG.
                    </div>
                    <div className="rounded-lg bg-[#0B1736] p-3 border border-[#1E366E]">
                      <strong className="text-white flex items-center gap-1.5 mb-1">
                        <Download className="h-3.5 w-3.5 text-sky-400" /> 9-Point Anchor & Security Tiling
                      </strong>
                      Place your watermark at any corner/center anchor or enable diagonal anti-theft tiling across the entire frame.
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-[#1E366E] bg-[#071026] px-6 py-4">
              <span className="text-xs text-blue-200/70">
                Completed {prefs.completedTutorials.length} of {TUTORIAL_MODULES.length} interactive tutorials
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => startTutorial(TUTORIAL_MODULES[0], 0)}
                  className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition"
                >
                  <Play className="h-3.5 w-3.5 fill-slate-950" />
                  <span>Launch Full App Tour</span>
                </button>
                <button
                  onClick={() => setIsHelpHubOpen(false)}
                  className="rounded-xl border border-[#1E366E] bg-[#0E1D45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#172C63]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
