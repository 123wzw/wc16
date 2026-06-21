import { join } from 'path';
import { movePhoto } from './fileService.js';
export async function organizePhotosByYear(photos, baseFolder, onProgress) {
    const errors = [];
    let movedCount = 0;
    const total = photos.filter(p => p.year !== null).length;
    let current = 0;
    for (const photo of photos) {
        if (photo.year === null)
            continue;
        try {
            const targetFolder = join(baseFolder, String(photo.year));
            await movePhoto(photo.filePath, targetFolder);
            movedCount++;
            current++;
            onProgress?.(current, total);
        }
        catch (error) {
            errors.push(`Failed to move ${photo.filePath}: ${error.message}`);
        }
    }
    return {
        success: errors.length === 0,
        movedCount,
        errors,
    };
}
