import { useEffect, useCallback } from 'react';
import { usePhotoStore } from '../store/usePhotoStore';
import type { ProgressEvent } from '../types';

export function useIpc() {
  const setProgress = usePhotoStore((state) => state.setProgress);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.electronAPI) {
      const cleanup = window.electronAPI.onProgress((event: ProgressEvent) => {
        setProgress(event);
      });
      return cleanup;
    }
  }, [setProgress]);

  const selectFolder = useCallback(async () => {
    if (typeof window !== 'undefined' && window.electronAPI) {
      return window.electronAPI.selectFolder();
    }
    return { path: null };
  }, []);

  const processPhotos = useCallback(async (folderPath: string) => {
    if (typeof window !== 'undefined' && window.electronAPI) {
      return window.electronAPI.processPhotos(folderPath);
    }
    return { photos: [], duplicates: [] };
  }, []);

  const organizePhotos = useCallback(async (photos: any[], baseFolder: string) => {
    if (typeof window !== 'undefined' && window.electronAPI) {
      return window.electronAPI.organizePhotos(photos, baseFolder);
    }
    return { success: false, movedCount: 0, errors: [] };
  }, []);

  const deletePhoto = useCallback(async (filePath: string) => {
    if (typeof window !== 'undefined' && window.electronAPI) {
      return window.electronAPI.deletePhoto(filePath);
    }
    return false;
  }, []);

  return {
    selectFolder,
    processPhotos,
    organizePhotos,
    deletePhoto,
  };
}
