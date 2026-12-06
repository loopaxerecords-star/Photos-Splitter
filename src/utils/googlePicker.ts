import { googleSignIn, getAccessToken } from './googleDriveAuth';
import { downloadAndConvertPickerDoc } from './googleDriveApi';
import { FolderTarget, PhotoItem } from '../types';

declare global {
  interface Window {
    gapi?: any;
    google?: any;
  }
}

let isGapiPickerLoaded = false;
let gapiLoadingPromise: Promise<void> | null = null;

export const loadGooglePickerScript = (): Promise<void> => {
  if (isGapiPickerLoaded && window.google?.picker) {
    return Promise.resolve();
  }

  if (gapiLoadingPromise) {
    return gapiLoadingPromise;
  }

  gapiLoadingPromise = new Promise<void>((resolve, reject) => {
    const checkAndLoadPicker = () => {
      if (!window.gapi) {
        // Dynamically inject script if not present
        const existingScript = document.querySelector('script[src="https://apis.google.com/js/api.js"]');
        if (!existingScript) {
          const script = document.createElement('script');
          script.src = 'https://apis.google.com/js/api.js';
          script.async = true;
          script.defer = true;
          script.onload = () => {
            window.gapi.load('picker', {
              callback: () => {
                isGapiPickerLoaded = true;
                resolve();
              },
              onerror: () => reject(new Error('Failed to load Google Picker module via gapi.load')),
            });
          };
          script.onerror = () => reject(new Error('Failed to load Google API script'));
          document.body.appendChild(script);
          return;
        }
      }

      window.gapi.load('picker', {
        callback: () => {
          isGapiPickerLoaded = true;
          resolve();
        },
        onerror: () => reject(new Error('Failed to initialize Google Picker API.')),
      });
    };

    if (window.gapi) {
      checkAndLoadPicker();
    } else {
      // Wait a short tick for script tag in index.html to finish
      const interval = setInterval(() => {
        if (window.gapi) {
          clearInterval(interval);
          checkAndLoadPicker();
        }
      }, 50);

      setTimeout(() => {
        clearInterval(interval);
        if (!isGapiPickerLoaded && !window.gapi) {
          checkAndLoadPicker();
        }
      }, 3000);
    }
  });

  return gapiLoadingPromise;
};

export interface OpenPickerOptions {
  targetFolder?: FolderTarget;
  onPhotosImported: (photos: PhotoItem[]) => void;
  onProgress?: (status: { current: number; total: number; filename: string }) => void;
  onError?: (error: Error) => void;
  onCancel?: () => void;
}

export const openGooglePicker = async (options: OpenPickerOptions): Promise<void> => {
  const { targetFolder = 'unassigned', onPhotosImported, onProgress, onError, onCancel } = options;

  try {
    // 1. Ensure user is authenticated and has token
    let token = await getAccessToken();
    if (!token) {
      const authRes = await googleSignIn();
      if (!authRes?.accessToken) {
        // User closed or cancelled popup
        if (onCancel) onCancel();
        return;
      }
      token = authRes.accessToken;
    }

    // 2. Ensure Google Picker is loaded
    await loadGooglePickerScript();

    if (!window.google?.picker) {
      throw new Error('Google Picker library is not available.');
    }

    const pickerOrigin =
      window.location.ancestorOrigins && window.location.ancestorOrigins.length > 0
        ? window.location.ancestorOrigins[window.location.ancestorOrigins.length - 1]
        : window.location.origin;

    const pickerCallback = async (data: any) => {
      if (data.action === window.google.picker.Action.PICKED) {
        const docs = data.docs || [];
        if (docs.length === 0) return;

        const importedPhotos: PhotoItem[] = [];
        for (let i = 0; i < docs.length; i++) {
          const doc = docs[i];
          if (onProgress) {
            onProgress({
              current: i + 1,
              total: docs.length,
              filename: doc.name || `Photo ${i + 1}`,
            });
          }

          try {
            const photo = await downloadAndConvertPickerDoc(
              token!,
              {
                id: doc.id,
                name: doc.name,
                mimeType: doc.mimeType,
                sizeBytes: doc.sizeBytes,
              },
              targetFolder
            );
            importedPhotos.push(photo);
          } catch (itemErr) {
            console.error(`Failed to import item ${doc.name}:`, itemErr);
          }
        }

        if (importedPhotos.length > 0) {
          onPhotosImported(importedPhotos);
        }
      } else if (data.action === window.google.picker.Action.CANCEL) {
        if (onCancel) onCancel();
      }
    };

    // Build DocsView for Images
    const imagesView = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS_IMAGES)
      .setIncludeFolders(true)
      .setMode(window.google.picker.DocsViewMode.GRID);

    const allDocsView = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS)
      .setMimeTypes('image/jpeg,image/png,image/webp,image/gif,image/heic,image/tiff,image/bmp,image/svg+xml')
      .setIncludeFolders(true)
      .setMode(window.google.picker.DocsViewMode.GRID);

    const uploadView = new window.google.picker.DocsUploadView();

    const pickerBuilder = new window.google.picker.PickerBuilder()
      .enableFeature(window.google.picker.Feature.MULTISELECT_ENABLED)
      .addView(imagesView)
      .addView(allDocsView)
      .addView(uploadView)
      .setOAuthToken(token)
      .setCallback(pickerCallback)
      .setOrigin(pickerOrigin)
      .setTitle('Select Photos from Google Drive');

    const picker = pickerBuilder.build();
    picker.setVisible(true);
  } catch (err: any) {
    console.error('Error launching Google Picker:', err);
    if (onError) {
      onError(err);
    }
  }
};
