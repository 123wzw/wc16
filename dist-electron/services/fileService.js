import { readdir, stat, mkdir } from 'fs/promises';
import { extname, join, basename } from 'path';
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.webp', '.heic', '.raw'];
export async function scanFolder(folderPath) {
    const results = [];
    async function scan(currentPath) {
        const entries = await readdir(currentPath, { withFileTypes: true });
        for (const entry of entries) {
            const fullPath = join(currentPath, entry.name);
            if (entry.isDirectory()) {
                await scan(fullPath);
            }
            else if (entry.isFile()) {
                const ext = extname(entry.name).toLowerCase();
                if (IMAGE_EXTENSIONS.includes(ext)) {
                    const fileStat = await stat(fullPath);
                    results.push({
                        path: fullPath,
                        name: entry.name,
                        size: fileStat.size,
                    });
                }
            }
        }
    }
    await scan(folderPath);
    return results;
}
export async function movePhoto(filePath, targetFolder) {
    await mkdir(targetFolder, { recursive: true });
    const fileName = basename(filePath);
    const targetPath = join(targetFolder, fileName);
    let finalTargetPath = targetPath;
    let counter = 1;
    while (await fileExists(finalTargetPath)) {
        const ext = extname(fileName);
        const nameWithoutExt = basename(fileName, ext);
        finalTargetPath = join(targetFolder, `${nameWithoutExt}_${counter}${ext}`);
        counter++;
    }
    const { rename } = await import('fs/promises');
    await rename(filePath, finalTargetPath);
    return finalTargetPath;
}
export async function deletePhoto(filePath) {
    const { unlink } = await import('fs/promises');
    try {
        await unlink(filePath);
        return true;
    }
    catch {
        return false;
    }
}
async function fileExists(path) {
    try {
        await stat(path);
        return true;
    }
    catch {
        return false;
    }
}
