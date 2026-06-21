export interface Photo {
  id: string;
  filePath: string;
  fileName: string;
  fileSize: number;
  hash: string | null;
  year: number | null;
  dateTime: string | null;
  cameraModel: string | null;
  iso: number | null;
  aperture: string | null;
  shutterSpeed: string | null;
  focalLength: string | null;
  thumbnail: string | null;
}

export interface DuplicatePair {
  id: string;
  photo1Id: string;
  photo2Id: string;
  hammingDistance: number;
  similarity: number;
}

export interface ExifData {
  year: number | null;
  dateTime: string | null;
  cameraModel: string | null;
  iso: number | null;
  aperture: string | null;
  shutterSpeed: string | null;
  focalLength: string | null;
}

export interface OrganizeResult {
  success: boolean;
  movedCount: number;
  errors: string[];
}

export interface ProgressEvent {
  step: 'scanning' | 'reading' | 'hashing' | 'organizing' | 'slideshow';
  current: number;
  total: number;
  message: string;
}

export interface YearStat {
  year: number;
  count: number;
}

export type ViewMode = 'grid' | 'duplicates' | 'slideshow';

export interface SlideshowConfig {
  year: number;
  secondsPerPhoto: number;
  fadeDuration: number;
  resolution: '720p' | '1080p' | '1440p';
  musicFilePath: string | null;
  outputFileName: string;
}

export interface SlideshowProgress {
  stage: 'preparing' | 'resizing' | 'composing' | 'finalizing';
  current: number;
  total: number;
  message: string;
}

export interface SlideshowResult {
  success: boolean;
  outputFilePath: string | null;
  photoCount: number;
  duration: number;
  errors: string[];
}
