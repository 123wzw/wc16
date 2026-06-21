import { create } from 'zustand';
import type { Photo, DuplicatePair, ProgressEvent, YearStat, ViewMode, SlideshowConfig, SlideshowResult } from '../types';

interface PhotoState {
  folderPath: string | null;
  photos: Photo[];
  duplicates: DuplicatePair[];
  selectedPhotoId: string | null;
  selectedDuplicateIds: Set<string>;
  progress: ProgressEvent | null;
  isProcessing: boolean;
  viewMode: ViewMode;
  filterYear: number | null;

  setFolderPath: (path: string | null) => void;
  setPhotos: (photos: Photo[]) => void;
  setDuplicates: (duplicates: DuplicatePair[]) => void;
  setSelectedPhotoId: (id: string | null) => void;
  setProgress: (progress: ProgressEvent | null) => void;
  setIsProcessing: (processing: boolean) => void;
  setViewMode: (mode: ViewMode) => void;
  setFilterYear: (year: number | null) => void;
  addSelectedDuplicate: (id: string) => void;
  removeSelectedDuplicate: (id: string) => void;
  toggleSelectedDuplicate: (id: string) => void;
  removePhoto: (id: string) => void;
  reset: () => void;
}

export const usePhotoStore = create<PhotoState>((set, get) => ({
  folderPath: null,
  photos: [],
  duplicates: [],
  selectedPhotoId: null,
  selectedDuplicateIds: new Set(),
  progress: null,
  isProcessing: false,
  viewMode: 'grid',
  filterYear: null,

  setFolderPath: (path) => set({ folderPath: path }),
  setPhotos: (photos) => set({ photos }),
  setDuplicates: (duplicates) => set({ duplicates }),
  setSelectedPhotoId: (id) => set({ selectedPhotoId: id }),
  setProgress: (progress) => set({ progress }),
  setIsProcessing: (isProcessing) => set({ isProcessing }),
  setViewMode: (viewMode) => set({ viewMode }),
  setFilterYear: (filterYear) => set({ filterYear }),

  addSelectedDuplicate: (id) => {
    const newSet = new Set(get().selectedDuplicateIds);
    newSet.add(id);
    set({ selectedDuplicateIds: newSet });
  },

  removeSelectedDuplicate: (id) => {
    const newSet = new Set(get().selectedDuplicateIds);
    newSet.delete(id);
    set({ selectedDuplicateIds: newSet });
  },

  toggleSelectedDuplicate: (id) => {
    const newSet = new Set(get().selectedDuplicateIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    set({ selectedDuplicateIds: newSet });
  },

  removePhoto: (id) => {
    set({
      photos: get().photos.filter((p) => p.id !== id),
      selectedPhotoId: get().selectedPhotoId === id ? null : get().selectedPhotoId,
    });
  },

  reset: () =>
    set({
      folderPath: null,
      photos: [],
      duplicates: [],
      selectedPhotoId: null,
      selectedDuplicateIds: new Set(),
      progress: null,
      isProcessing: false,
      viewMode: 'grid',
      filterYear: null,
    }),
}));

export const getYearStats = (photos: Photo[]): YearStat[] => {
  const yearMap = new Map<number, number>();

  for (const photo of photos) {
    const year = photo.year ?? 0;
    yearMap.set(year, (yearMap.get(year) ?? 0) + 1);
  }

  return Array.from(yearMap.entries())
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => b.year - a.year);
};

export const getPhotosByYear = (photos: Photo[], year: number | null): Photo[] => {
  if (year === null) return photos;
  return photos.filter((p) => (p.year ?? 0) === year);
};

export const getDuplicatePhotoById = (duplicate: DuplicatePair, photos: Photo[]) => {
  const photo1 = photos.find((p) => p.id === duplicate.photo1Id);
  const photo2 = photos.find((p) => p.id === duplicate.photo2Id);
  return { photo1, photo2 };
};
