import { contextBridge, ipcRenderer } from 'electron';
import type { Photo, ExifData, OrganizeResult, ProgressEvent, DuplicatePair, SlideshowConfig, SlideshowResult } from '../shared/types.js';

contextBridge.exposeInMainWorld('electronAPI', {
  selectFolder: () => ipcRenderer.invoke('folder:select'),

  scanPhotos: (folderPath: string) => ipcRenderer.invoke('photos:scan', folderPath),

  processPhotos: (folderPath: string) => ipcRenderer.invoke('photos:process', folderPath),

  organizePhotos: (photos: Photo[], baseFolder: string) =>
    ipcRenderer.invoke('photos:organize', photos, baseFolder),

  deletePhoto: (filePath: string) => ipcRenderer.invoke('photos:delete', filePath),

  generateSlideshow: (photos: Photo[], config: SlideshowConfig, outputDir: string) =>
    ipcRenderer.invoke('slideshow:generate', photos, config, outputDir),

  selectMusicFile: () => ipcRenderer.invoke('slideshow:selectMusic'),

  selectOutputDir: () => ipcRenderer.invoke('slideshow:selectOutputDir'),

  onProgress: (callback: (event: ProgressEvent) => void) => {
    ipcRenderer.on('progress:update', (_e, data) => callback(data));
    return () => ipcRenderer.removeAllListeners('progress:update');
  },
});

declare global {
  interface Window {
    electronAPI: {
      selectFolder: () => Promise<{ path: string | null }>;
      scanPhotos: (folderPath: string) => Promise<Photo[]>;
      processPhotos: (folderPath: string) => Promise<{ photos: Photo[]; duplicates: DuplicatePair[] }>;
      organizePhotos: (photos: Photo[], baseFolder: string) => Promise<OrganizeResult>;
      deletePhoto: (filePath: string) => Promise<boolean>;
      generateSlideshow: (photos: Photo[], config: SlideshowConfig, outputDir: string) => Promise<SlideshowResult>;
      selectMusicFile: () => Promise<{ path: string | null }>;
      selectOutputDir: () => Promise<{ path: string | null }>;
      onProgress: (callback: (event: ProgressEvent) => void) => () => void;
    };
  }
}
