import { PhotoItem, FolderTarget } from '../types';

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  thumbnailLink?: string;
  iconLink?: string;
  size?: string;
  modifiedTime?: string;
  imageMediaMetadata?: {
    width?: number;
    height?: number;
    time?: string;
    cameraMake?: string;
    cameraModel?: string;
    isoSpeed?: number;
    aperture?: number;
    focalLength?: number;
    exposureTime?: number;
  };
  parents?: string[];
  isFolder: boolean;
}

export interface DriveListResponse {
  files: DriveFileItem[];
  nextPageToken?: string;
}

export async function listDriveItems(
  accessToken: string,
  parentFolderId?: string,
  searchQuery?: string,
  pageToken?: string
): Promise<DriveListResponse> {
  const queryParts: string[] = ['trashed = false'];

  if (parentFolderId) {
    queryParts.push(`'${parentFolderId}' in parents`);
  } else {
    // If not searching, default to root or recent images/folders
    if (!searchQuery) {
      queryParts.push(`'root' in parents`);
    }
  }

  // Filter for folders and image files
  queryParts.push(
    `(mimeType = 'application/vnd.google-apps.folder' or mimeType contains 'image/')`
  );

  if (searchQuery && searchQuery.trim().length > 0) {
    const sanitized = searchQuery.trim().replace(/['\\]/g, '');
    queryParts.push(`name contains '${sanitized}'`);
  }

  const q = queryParts.join(' and ');
  const fields =
    'nextPageToken, files(id, name, mimeType, thumbnailLink, iconLink, size, modifiedTime, imageMediaMetadata, parents)';
  const pageSize = 50;
  const orderBy = 'folder desc, modifiedTime desc';

  const url = new URL('https://www.googleapis.com/drive/v3/files');
  url.searchParams.set('q', q);
  url.searchParams.set('fields', fields);
  url.searchParams.set('pageSize', pageSize.toString());
  url.searchParams.set('orderBy', orderBy);
  if (pageToken) {
    url.searchParams.set('pageToken', pageToken);
  }

  const res = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const errorBody = await res.text();
    throw new Error(`Google Drive API error (${res.status}): ${errorBody}`);
  }

  const data = await res.json();
  const files: DriveFileItem[] = (data.files || []).map((f: any) => ({
    id: f.id,
    name: f.name,
    mimeType: f.mimeType,
    thumbnailLink: f.thumbnailLink,
    iconLink: f.iconLink,
    size: f.size,
    modifiedTime: f.modifiedTime,
    imageMediaMetadata: f.imageMediaMetadata,
    parents: f.parents,
    isFolder: f.mimeType === 'application/vnd.google-apps.folder',
  }));

  return {
    files,
    nextPageToken: data.nextPageToken,
  };
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function calculateAspectRatio(width: number, height: number): string {
  if (!width || !height) return '16:9';
  const divisor = gcd(width, height);
  const wRatio = width / divisor;
  const hRatio = height / divisor;

  // Approximate common ratios
  const ratio = width / height;
  if (Math.abs(ratio - 1.5) < 0.05 || Math.abs(ratio - 0.66) < 0.05) {
    return width > height ? '3:2' : '2:3';
  }
  if (Math.abs(ratio - 1.33) < 0.05 || Math.abs(ratio - 0.75) < 0.05) {
    return width > height ? '4:3' : '3:4';
  }
  if (Math.abs(ratio - 1.77) < 0.05 || Math.abs(ratio - 0.56) < 0.05) {
    return width > height ? '16:9' : '9:16';
  }
  if (Math.abs(ratio - 1) < 0.05) {
    return '1:1';
  }
  return `${wRatio}:${hRatio}`;
}

export async function getDriveFileMetadata(
  accessToken: string,
  fileId: string
): Promise<DriveFileItem> {
  const fields = 'id, name, mimeType, thumbnailLink, iconLink, size, modifiedTime, imageMediaMetadata, parents';
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}?fields=${encodeURIComponent(fields)}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch file metadata for ${fileId} (${res.status})`);
  }

  const f = await res.json();
  return {
    id: f.id,
    name: f.name,
    mimeType: f.mimeType,
    thumbnailLink: f.thumbnailLink,
    iconLink: f.iconLink,
    size: f.size,
    modifiedTime: f.modifiedTime,
    imageMediaMetadata: f.imageMediaMetadata,
    parents: f.parents,
    isFolder: f.mimeType === 'application/vnd.google-apps.folder',
  };
}

export async function downloadAndConvertPickerDoc(
  accessToken: string,
  doc: { id: string; name?: string; mimeType?: string; sizeBytes?: number },
  targetFolder: FolderTarget = 'unassigned'
): Promise<PhotoItem> {
  let fileItem: DriveFileItem;
  try {
    fileItem = await getDriveFileMetadata(accessToken, doc.id);
  } catch {
    fileItem = {
      id: doc.id,
      name: doc.name || `Google_Photo_${doc.id.substring(0, 6)}.jpg`,
      mimeType: doc.mimeType || 'image/jpeg',
      size: doc.sizeBytes?.toString(),
      isFolder: false,
    };
  }

  return downloadAndConvertDrivePhoto(accessToken, fileItem, targetFolder);
}

export async function downloadAndConvertDrivePhoto(
  accessToken: string,
  file: DriveFileItem,
  targetFolder: FolderTarget = 'unassigned'
): Promise<PhotoItem> {
  const downloadUrl = `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`;
  const res = await fetch(downloadUrl, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    throw new Error(`Failed to download photo ${file.name} (${res.status})`);
  }

  const blob = await res.blob();
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

  // Measure natural dimensions
  const dims = await new Promise<{ width: number; height: number }>((resolve) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || file.imageMediaMetadata?.width || 1920,
        height: img.naturalHeight || file.imageMediaMetadata?.height || 1080,
      });
    };
    img.onerror = () => {
      resolve({
        width: file.imageMediaMetadata?.width || 1920,
        height: file.imageMediaMetadata?.height || 1080,
      });
    };
    img.src = dataUrl;
  });

  const sizeBytes = blob.size || (file.size ? parseInt(file.size, 10) : 0);
  const sizeFormatted = formatBytes(sizeBytes);
  const aspectRatio = calculateAspectRatio(dims.width, dims.height);

  let cameraModel = file.imageMediaMetadata?.cameraModel;
  if (file.imageMediaMetadata?.cameraMake && cameraModel) {
    if (!cameraModel.startsWith(file.imageMediaMetadata.cameraMake)) {
      cameraModel = `${file.imageMediaMetadata.cameraMake} ${cameraModel}`;
    }
  }

  let captureTimestamp: number | undefined;
  let captureDateFormatted: string | undefined;
  if (file.imageMediaMetadata?.time) {
    // Standard EXIF format "YYYY:MM:DD HH:MM:SS" or ISO
    const rawTime = file.imageMediaMetadata.time.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3');
    const parsed = Date.parse(rawTime);
    if (!isNaN(parsed)) {
      captureTimestamp = parsed;
      captureDateFormatted = new Date(parsed).toLocaleString();
    }
  } else if (file.modifiedTime) {
    const parsed = Date.parse(file.modifiedTime);
    if (!isNaN(parsed)) {
      captureTimestamp = parsed;
      captureDateFormatted = new Date(parsed).toLocaleString();
    }
  }

  const now = Date.now();
  const photo: PhotoItem = {
    id: `gdrive_${file.id}_${now}_${Math.random().toString(36).substring(2, 7)}`,
    name: file.name,
    originalUrl: dataUrl,
    width: dims.width,
    height: dims.height,
    sizeBytes,
    sizeFormatted,
    aspectRatio,
    folder: targetFolder,
    tags: ['Google Drive'],
    isTrashed: false,
    dateAdded: now,
    captureTimestamp,
    captureDateFormatted,
    cameraModel: cameraModel || 'Google Drive Import',
  };

  return photo;
}
