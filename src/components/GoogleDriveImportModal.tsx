import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  HardDrive,
  Folder,
  FolderOpen,
  Image as ImageIcon,
  CheckSquare,
  Square,
  Search,
  RefreshCw,
  ChevronRight,
  Download,
  AlertCircle,
  CheckCircle2,
  LogOut,
  User as UserIcon,
  Layers,
  ArrowRight,
  Filter,
} from 'lucide-react';
import {
  initAuth,
  googleSignIn,
  logoutGoogle,
  getAccessToken,
  getCurrentUser,
} from '../utils/googleDriveAuth';
import {
  listDriveItems,
  downloadAndConvertDrivePhoto,
  DriveFileItem,
} from '../utils/googleDriveApi';
import { openGooglePicker } from '../utils/googlePicker';
import { FolderConfig, FolderTarget, PhotoItem } from '../types';

interface BreadcrumbItem {
  id: string;
  name: string;
}

interface GoogleDriveImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportPhotos: (newPhotos: PhotoItem[]) => void;
  folderConfig: FolderConfig;
}

export const GoogleDriveImportModal: React.FC<GoogleDriveImportModalProps> = ({
  isOpen,
  onClose,
  onImportPhotos,
  folderConfig,
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [userPhoto, setUserPhoto] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Drive items & navigation
  const [driveItems, setDriveItems] = useState<DriveFileItem[]>([]);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([
    { id: 'root', name: 'My Drive' },
  ]);
  const [selectedFileIds, setSelectedFileIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoadingItems, setIsLoadingItems] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Import settings & state
  const [targetFolder, setTargetFolder] = useState<FolderTarget>('unassigned');
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [importProgress, setImportProgress] = useState<{
    current: number;
    total: number;
    currentFileName: string;
  } | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'images' | 'folders'>('all');

  const currentFolderId = breadcrumbs[breadcrumbs.length - 1]?.id || 'root';

  // Check auth state
  useEffect(() => {
    if (!isOpen) return;

    const unsubscribe = initAuth(
      (user) => {
        setIsAuthenticated(true);
        setUserEmail(user.email);
        setUserName(user.displayName);
        setUserPhoto(user.photoURL);
        setAuthError(null);
      },
      () => {
        setIsAuthenticated(false);
        setUserEmail(null);
        setUserName(null);
        setUserPhoto(null);
      }
    );

    const currentUser = getCurrentUser();
    if (currentUser) {
      setIsAuthenticated(true);
      setUserEmail(currentUser.email);
      setUserName(currentUser.displayName);
      setUserPhoto(currentUser.photoURL);
    }

    return () => {
      unsubscribe();
    };
  }, [isOpen]);

  // Load items from Google Drive
  const loadFolderContents = useCallback(
    async (folderId: string, search?: string) => {
      setIsLoadingItems(true);
      setFetchError(null);
      try {
        let token = await getAccessToken();
        if (!token) {
          // Attempt sign in if token is missing
          setIsAuthenticated(false);
          setIsLoadingItems(false);
          return;
        }

        const effectiveFolderId = folderId === 'root' ? undefined : folderId;
        const response = await listDriveItems(token, effectiveFolderId, search);
        setDriveItems(response.files);
      } catch (err: any) {
        console.error('Failed to load Google Drive items:', err);
        setFetchError(
          err.message || 'Failed to communicate with Google Drive. Please reconnect.'
        );
      } finally {
        setIsLoadingItems(false);
      }
    },
    []
  );

  // Trigger load when authenticated or folder/search changes
  useEffect(() => {
    if (isOpen && isAuthenticated) {
      loadFolderContents(currentFolderId, searchQuery);
    }
  }, [isOpen, isAuthenticated, currentFolderId, loadFolderContents]);

  const handleSignIn = async () => {
    setIsLoggingIn(true);
    setAuthError(null);
    try {
      const res = await googleSignIn();
      if (res?.user) {
        setIsAuthenticated(true);
        setUserEmail(res.user.email);
        setUserName(res.user.displayName);
        setUserPhoto(res.user.photoURL);
        // Load initial drive files
        loadFolderContents('root');
      }
    } catch (err: any) {
      const msg = err?.message || 'Failed to authenticate with Google Drive.';
      // Clean up any raw Firebase error wrapping if present
      const cleanMsg = msg.replace(/^Firebase:\s*(Error\s*)?\(auth\/[^)]+\)\.?\s*/i, '').trim();
      setAuthError(cleanMsg || 'Unable to connect to Google Drive. Please try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await logoutGoogle();
    setIsAuthenticated(false);
    setUserEmail(null);
    setUserName(null);
    setUserPhoto(null);
    setDriveItems([]);
    setSelectedFileIds(new Set());
    setBreadcrumbs([{ id: 'root', name: 'My Drive' }]);
  };

  const handleFolderClick = (folder: DriveFileItem) => {
    setBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }]);
    setSelectedFileIds(new Set());
  };

  const handleBreadcrumbClick = (index: number) => {
    setBreadcrumbs((prev) => prev.slice(0, index + 1));
    setSelectedFileIds(new Set());
  };

  const handleToggleSelectFile = (fileId: string) => {
    setSelectedFileIds((prev) => {
      const next = new Set(prev);
      if (next.has(fileId)) {
        next.delete(fileId);
      } else {
        next.add(fileId);
      }
      return next;
    });
  };

  const imageFiles = driveItems.filter((item) => !item.isFolder);

  const handleSelectAllImages = () => {
    const next = new Set<string>();
    imageFiles.forEach((img) => next.add(img.id));
    setSelectedFileIds(next);
  };

  const handleDeselectAll = () => {
    setSelectedFileIds(new Set());
  };

  const handleStartImport = async () => {
    const selectedImages = imageFiles.filter((img) => selectedFileIds.has(img.id));
    if (selectedImages.length === 0) return;

    setIsImporting(true);
    setImportProgress({
      current: 0,
      total: selectedImages.length,
      currentFileName: selectedImages[0].name,
    });

    const importedPhotos: PhotoItem[] = [];

    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication expired. Please sign in again.');

      for (let i = 0; i < selectedImages.length; i++) {
        const item = selectedImages[i];
        setImportProgress({
          current: i + 1,
          total: selectedImages.length,
          currentFileName: item.name,
        });

        try {
          const photo = await downloadAndConvertDrivePhoto(token, item, targetFolder);
          importedPhotos.push(photo);
        } catch (itemErr) {
          console.error(`Error downloading ${item.name}:`, itemErr);
        }
      }

      if (importedPhotos.length > 0) {
        onImportPhotos(importedPhotos);
        onClose();
        setSelectedFileIds(new Set());
      }
    } catch (err: any) {
      console.error('Import batch failed:', err);
      alert(`Import error: ${err.message}`);
    } finally {
      setIsImporting(false);
      setImportProgress(null);
    }
  };

  const handleLaunchGooglePicker = async () => {
    setIsImporting(true);
    try {
      await openGooglePicker({
        targetFolder,
        onProgress: (prog) => {
          setImportProgress({
            current: prog.current,
            total: prog.total,
            currentFileName: prog.filename,
          });
        },
        onPhotosImported: (imported) => {
          onImportPhotos(imported);
          onClose();
        },
        onError: (err) => {
          console.error('Google Picker error:', err);
          alert(`Google Picker error: ${err.message || 'Failed to open picker'}`);
        },
        onCancel: () => {
          setIsImporting(false);
          setImportProgress(null);
        },
      });
    } finally {
      setIsImporting(false);
      setImportProgress(null);
    }
  };

  if (!isOpen) return null;

  const filteredItems = driveItems.filter((item) => {
    if (filterType === 'folders') return item.isFolder;
    if (filterType === 'images') return !item.isFolder;
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040917]/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="flex h-[90vh] max-h-[850px] w-full max-w-5xl flex-col rounded-2xl border border-[#1E366E] bg-[#0B1736] shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#1E366E] bg-[#071026] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 shadow-inner">
              <HardDrive className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-neutral-100 flex items-center gap-2">
                Import from Google Drive
                <span className="rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                  Google Workspace
                </span>
              </h2>
              <p className="text-xs text-neutral-400">
                Browse, select, and import your client event photos directly into your workspace.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-neutral-400 transition hover:bg-neutral-800 hover:text-neutral-100"
            title="Close"
            disabled={isImporting}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Content */}
        {!isAuthenticated ? (
          /* Unauthenticated State */
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center bg-neutral-900/50">
            <div className="max-w-md space-y-6">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 shadow-lg">
                <HardDrive className="h-8 w-8" />
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-bold text-neutral-100">
                  Connect your Google Drive
                </h3>
                <p className="text-sm text-neutral-400 leading-relaxed">
                  Sign in with Google to import your high-resolution event galleries, RAW previews,
                  and client albums directly into the Splitter studio.
                </p>
              </div>

              {authError && (
                <div className="flex items-center gap-2 rounded-lg bg-red-950/60 border border-red-500/40 p-3 text-xs text-red-300 text-left">
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                  <span>{authError}</span>
                </div>
              )}

              {/* Google Identity and Picker Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  id="btn-gdrive-signin"
                  onClick={handleSignIn}
                  disabled={isLoggingIn}
                  className="flex items-center gap-3 rounded-xl bg-white px-6 py-3 font-semibold text-neutral-800 shadow-lg hover:bg-neutral-100 hover:shadow-xl transition active:scale-95 disabled:opacity-50"
                >
                  <svg className="h-5 w-5" viewBox="0 0 48 48">
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  <span>{isLoggingIn ? 'Connecting...' : 'Sign in with Google'}</span>
                </button>

                <button
                  id="btn-launch-native-picker-unauth"
                  onClick={handleLaunchGooglePicker}
                  className="flex items-center gap-2 rounded-xl border border-neutral-700 bg-neutral-800 px-5 py-3 text-xs font-semibold text-neutral-200 hover:border-amber-500 hover:bg-neutral-750 transition active:scale-95"
                >
                  <FolderOpen className="h-4 w-4 text-amber-400" />
                  <span>Open Google Picker</span>
                </button>
              </div>

              <p className="text-[11px] text-neutral-500">
                Read-only access is used strictly to download selected photos with your permission.
              </p>
            </div>
          </div>
        ) : (
          /* Authenticated State & Drive Browser */
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Top Toolbar: User Info, Search, and Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 bg-neutral-950/60 px-6 py-3">
              {/* Breadcrumb Navigation */}
              <div className="flex items-center gap-1 overflow-x-auto text-xs py-1">
                {breadcrumbs.map((crumb, idx) => (
                  <React.Fragment key={crumb.id}>
                    {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-neutral-600 shrink-0" />}
                    <button
                      onClick={() => handleBreadcrumbClick(idx)}
                      className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition ${
                        idx === breadcrumbs.length - 1
                          ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30'
                          : 'text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200'
                      }`}
                    >
                      {idx === 0 ? <HardDrive className="h-3.5 w-3.5" /> : <Folder className="h-3.5 w-3.5" />}
                      <span className="truncate max-w-[150px]">{crumb.name}</span>
                    </button>
                  </React.Fragment>
                ))}
              </div>

              {/* User Bar & Disconnect */}
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  id="btn-launch-google-picker-header"
                  onClick={handleLaunchGooglePicker}
                  className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 hover:border-amber-400 transition"
                  title="Open Google's native modal Picker"
                >
                  <FolderOpen className="h-3.5 w-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Google Picker</span>
                </button>

                <div className="flex items-center gap-2 rounded-full bg-neutral-800/80 border border-neutral-700 px-3 py-1 text-xs text-neutral-300">
                  {userPhoto ? (
                    <img src={userPhoto} alt="User avatar" className="h-5 w-5 rounded-full" />
                  ) : (
                    <UserIcon className="h-4 w-4 text-amber-400" />
                  )}
                  <span className="max-w-[140px] truncate font-medium">
                    {userName || userEmail || 'Connected'}
                  </span>
                </div>
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-neutral-400 hover:bg-neutral-800 hover:text-red-400 transition"
                  title="Disconnect Google Drive"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Disconnect</span>
                </button>
              </div>
            </div>

            {/* Sub-bar: Search, Filter Tabs & Selection Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800/80 bg-neutral-900 px-6 py-2.5">
              {/* Search input */}
              <div className="relative flex-1 min-w-[200px] max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      loadFolderContents(currentFolderId, searchQuery);
                    }
                  }}
                  placeholder="Search photos in this folder... (Press Enter)"
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-950 pl-9 pr-8 py-1.5 text-xs text-neutral-200 placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      loadFolderContents(currentFolderId, '');
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 text-xs"
                  >
                    ×
                  </button>
                )}
              </div>

              {/* View filters & Refresh */}
              <div className="flex items-center gap-2">
                <div className="flex items-center rounded-lg bg-neutral-950 p-0.5 border border-neutral-800 text-xs">
                  <button
                    onClick={() => setFilterType('all')}
                    className={`px-2.5 py-1 rounded-md transition ${
                      filterType === 'all'
                        ? 'bg-neutral-800 text-neutral-100 font-semibold'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    All ({driveItems.length})
                  </button>
                  <button
                    onClick={() => setFilterType('images')}
                    className={`px-2.5 py-1 rounded-md transition ${
                      filterType === 'images'
                        ? 'bg-neutral-800 text-neutral-100 font-semibold'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    Images ({imageFiles.length})
                  </button>
                  <button
                    onClick={() => setFilterType('folders')}
                    className={`px-2.5 py-1 rounded-md transition ${
                      filterType === 'folders'
                        ? 'bg-neutral-800 text-neutral-100 font-semibold'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    Folders ({driveItems.filter((i) => i.isFolder).length})
                  </button>
                </div>

                <button
                  onClick={() => loadFolderContents(currentFolderId, searchQuery)}
                  disabled={isLoadingItems}
                  className="flex items-center gap-1 rounded-lg border border-neutral-700 bg-neutral-800 px-2.5 py-1 text-xs text-neutral-300 hover:bg-neutral-700 transition"
                  title="Refresh folder"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isLoadingItems ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {/* Image Selection Actions */}
              {imageFiles.length > 0 && (
                <div className="flex items-center gap-2 text-xs">
                  <button
                    onClick={handleSelectAllImages}
                    className="flex items-center gap-1 text-amber-400 hover:underline"
                  >
                    <CheckSquare className="h-3.5 w-3.5" />
                    <span>Select All Photos ({imageFiles.length})</span>
                  </button>
                  {selectedFileIds.size > 0 && (
                    <button
                      onClick={handleDeselectAll}
                      className="text-neutral-400 hover:text-neutral-200 ml-2"
                    >
                      Clear ({selectedFileIds.size})
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Main File Browser Area */}
            <div className="flex-1 overflow-y-auto p-6">
              {isLoadingItems ? (
                <div className="flex h-64 flex-col items-center justify-center gap-3 text-neutral-400">
                  <RefreshCw className="h-8 w-8 animate-spin text-amber-400" />
                  <p className="text-sm font-medium">Reading Google Drive files...</p>
                </div>
              ) : fetchError ? (
                <div className="flex h-64 flex-col items-center justify-center gap-3 text-neutral-400 text-center max-w-md mx-auto">
                  <AlertCircle className="h-10 w-10 text-red-400" />
                  <p className="text-sm font-semibold text-neutral-200">{fetchError}</p>
                  <button
                    onClick={handleSignIn}
                    className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-neutral-950 hover:bg-amber-400 transition"
                  >
                    Reconnect Google Account
                  </button>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center gap-2 text-neutral-500 text-center">
                  <FolderOpen className="h-12 w-12 stroke-[1.5] text-neutral-600" />
                  <p className="text-sm font-medium text-neutral-300">No photos or folders found</p>
                  <p className="text-xs text-neutral-500">
                    {searchQuery
                      ? 'Try clearing the search query.'
                      : 'This Google Drive folder does not contain any image files.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {filteredItems.map((item) => {
                    const isSelected = selectedFileIds.has(item.id);

                    if (item.isFolder) {
                      return (
                        <div
                          key={item.id}
                          onClick={() => handleFolderClick(item)}
                          className="group relative flex flex-col justify-between rounded-xl border border-neutral-800 bg-neutral-950/70 p-4 cursor-pointer hover:border-amber-500/50 hover:bg-neutral-800/60 transition shadow-md"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 group-hover:scale-105 transition">
                              <Folder className="h-6 w-6 fill-amber-500/20" />
                            </div>
                            <div className="overflow-hidden">
                              <p className="truncate text-xs font-semibold text-neutral-200 group-hover:text-amber-300">
                                {item.name}
                              </p>
                              <p className="text-[10px] text-neutral-500">Folder</p>
                            </div>
                          </div>
                          <div className="mt-3 flex items-center justify-end text-[11px] font-medium text-amber-400 opacity-0 group-hover:opacity-100 transition">
                            <span>Open folder</span>
                            <ArrowRight className="h-3 w-3 ml-1" />
                          </div>
                        </div>
                      );
                    }

                    // Image Card
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleToggleSelectFile(item.id)}
                        className={`group relative flex flex-col rounded-xl border overflow-hidden cursor-pointer transition shadow-md ${
                          isSelected
                            ? 'border-amber-500 bg-neutral-800 ring-2 ring-amber-500/30'
                            : 'border-neutral-800 bg-neutral-950/70 hover:border-neutral-700'
                        }`}
                      >
                        {/* Checkbox badge */}
                        <div className="absolute top-2.5 left-2.5 z-10">
                          <div
                            className={`flex h-5 w-5 items-center justify-center rounded-md border transition ${
                              isSelected
                                ? 'bg-amber-500 border-amber-400 text-neutral-950 font-bold'
                                : 'bg-neutral-900/80 border-neutral-600 text-transparent group-hover:border-neutral-400'
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </div>
                        </div>

                        {/* Thumbnail */}
                        <div className="relative aspect-square w-full overflow-hidden bg-neutral-900 flex items-center justify-center">
                          {item.thumbnailLink ? (
                            <img
                              src={item.thumbnailLink}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                              loading="lazy"
                            />
                          ) : (
                            <ImageIcon className="h-10 w-10 text-neutral-700" />
                          )}

                          {/* Dimensions or metadata pill */}
                          {item.imageMediaMetadata?.width && (
                            <span className="absolute bottom-1.5 right-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-mono text-neutral-300 backdrop-blur-xs">
                              {item.imageMediaMetadata.width}×{item.imageMediaMetadata.height}
                            </span>
                          )}
                        </div>

                        {/* File Details */}
                        <div className="p-2.5">
                          <p
                            className={`truncate text-xs font-medium ${
                              isSelected ? 'text-amber-300 font-semibold' : 'text-neutral-300'
                            }`}
                            title={item.name}
                          >
                            {item.name}
                          </p>
                          <div className="mt-1 flex items-center justify-between text-[10px] text-neutral-500">
                            <span>
                              {item.size ? `${(parseInt(item.size, 10) / 1024 / 1024).toFixed(1)} MB` : 'Image'}
                            </span>
                            {item.imageMediaMetadata?.cameraModel && (
                              <span className="truncate max-w-[80px]">
                                {item.imageMediaMetadata.cameraModel}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom Footer & Import Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-neutral-800 bg-neutral-950 px-6 py-4">
              {/* Folder Target Chooser */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-neutral-400 font-medium flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-neutral-400" />
                  Assign imported photos to:
                </span>
                <div className="flex items-center rounded-lg bg-neutral-900 p-1 border border-neutral-800 text-xs">
                  <button
                    onClick={() => setTargetFolder('unassigned')}
                    className={`px-3 py-1 rounded-md transition ${
                      targetFolder === 'unassigned'
                        ? 'bg-neutral-800 text-neutral-100 font-semibold shadow-xs'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    Unassigned Staging
                  </button>
                  <button
                    onClick={() => setTargetFolder('folderA')}
                    className={`px-3 py-1 rounded-md transition ${
                      targetFolder === 'folderA'
                        ? 'bg-amber-500 text-neutral-950 font-bold shadow-xs'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    {folderConfig.folderAName || 'Folder A'}
                  </button>
                  <button
                    onClick={() => setTargetFolder('folderB')}
                    className={`px-3 py-1 rounded-md transition ${
                      targetFolder === 'folderB'
                        ? 'bg-sky-500 text-neutral-950 font-bold shadow-xs'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    {folderConfig.folderBName || 'Folder B'}
                  </button>
                </div>
              </div>

              {/* Import Button / Progress */}
              <div className="flex items-center gap-3">
                {isImporting && importProgress ? (
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-xs font-semibold text-amber-400">
                        Downloading {importProgress.current} of {importProgress.total}...
                      </p>
                      <p className="text-[10px] text-neutral-500 truncate max-w-[150px]">
                        {importProgress.currentFileName}
                      </p>
                    </div>
                    <div className="h-8 w-8 rounded-full border-2 border-amber-500/20 border-t-amber-500 animate-spin" />
                  </div>
                ) : (
                  <>
                    <button
                      id="btn-footer-launch-picker"
                      onClick={handleLaunchGooglePicker}
                      className="flex items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-850 px-3.5 py-2.5 text-xs font-semibold text-amber-300 hover:border-amber-500/50 hover:bg-neutral-800 transition"
                      title="Open Google Picker to select from any folder or shared album"
                    >
                      <FolderOpen className="h-4 w-4 text-amber-400" />
                      <span>Google Picker...</span>
                    </button>
                    <button
                      onClick={onClose}
                      className="rounded-xl px-4 py-2.5 text-xs font-medium text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200 transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleStartImport}
                      disabled={selectedFileIds.size === 0}
                      className="flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-neutral-950 shadow-lg hover:bg-amber-400 transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Download className="h-4 w-4" />
                      <span>
                        Import {selectedFileIds.size > 0 ? `${selectedFileIds.size} Photos` : 'Photos'}
                      </span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
