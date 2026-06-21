import { join } from 'path';
import { movePhoto } from './fileService.js';
import type { Photo, OrganizeResult } from '../../shared/types.js';

export async function organizePhotosByYear(
  photos: Photo[],
  baseFolder: string,
  onProgress?: (current: number, total: number) => void
): Promise<OrganizeResult> {
  const errors: string[] = [];
  let movedCount = 0;
  const total = photos.filter(p => p.year !== null).length;
  let current = 0;

  for (const photo of photos) {
    if (photo.year === null) continue;

    try {
      const targetFolder = join(baseFolder, String(photo.year));
      await movePhoto(photo.filePath, targetFolder);
      movedCount++;
      current++;
      onProgress?.(current, total);
    } catch (error) {
      errors.push(`Failed to move ${photo.filePath}: ${(error as Error).message}`);
    }
  }

  return {
    success: errors.length === 0,
    movedCount,
    errors,
  };
}
