export {};

declare global {
  interface Window {
    electronAPI: {
      selectFolder: () => Promise<{ path: string | null }>;
      scanPhotos: (folderPath: string) => Promise<any[]>;
      processPhotos: (folderPath: string) => Promise<{ photos: any[]; duplicates: any[] }>;
      organizePhotos: (photos: any[], baseFolder: string) => Promise<any>;
      deletePhoto: (filePath: string) => Promise<boolean>;
      generateSlideshow: (photos: any[], config: any, outputDir: string) => Promise<any>;
      selectMusicFile: () => Promise<{ path: string | null }>;
      selectOutputDir: () => Promise<{ path: string | null }>;
      onProgress: (callback: (event: any) => void) => () => void;
    };
  }
}
