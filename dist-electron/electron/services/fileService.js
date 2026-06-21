import { readdir, stat, mkdir } from 'fs/promises';
import { extname, join, basename } from 'path';
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.webp', '.heic', '.raw'];
export async function scanFolder(folderPath) {
    const results = [];
    let scannedDirs = 0;
    let skippedDirs = 0;
    let skippedFiles = 0;
    async function scan(currentPath, depth = 0) {
        if (depth > 20) {
            console.warn('[scanFolder] Max depth reached at:', currentPath);
            return;
        }
        let entries;
        try {
            entries = await readdir(currentPath, { withFileTypes: true });
            scannedDirs++;
        }
        catch (error) {
            const code = error.code;
            if (code === 'EACCES' || code === 'EPERM') {
                console.warn(`[scanFolder] Permission denied, skipping: ${currentPath}`);
            }
            else if (code === 'ENOENT') {
                console.warn(`[scanFolder] Path not found, skipping: ${currentPath}`);
            }
            else {
                console.warn(`[scanFolder] Failed to read directory ${currentPath}:`, error.message);
            }
            skippedDirs++;
            return;
        }
        for (const entry of entries) {
            const fullPath = join(currentPath, entry.name);
            if (entry.isDirectory()) {
                if (entry.name.startsWith('.')) {
                    continue;
                }
                await scan(fullPath, depth + 1);
            }
            else if (entry.isFile()) {
                const ext = extname(entry.name).toLowerCase();
                if (IMAGE_EXTENSIONS.includes(ext)) {
                    try {
                        const fileStat = await stat(fullPath);
                        results.push({
                            path: fullPath,
                            name: entry.name,
                            size: fileStat.size,
                        });
                    }
                    catch (fileError) {
                        const code = fileError.code;
                        if (code === 'EACCES' || code === 'EPERM') {
                            console.warn(`[scanFolder] Permission denied on file: ${fullPath}`);
                        }
                        else {
                            console.warn(`[scanFolder] Cannot stat file ${fullPath}:`, fileError.message);
                        }
                        skippedFiles++;
                    }
                }
            }
        }
    }
    console.log(`[scanFolder] Starting scan of: ${folderPath}`);
    await scan(folderPath);
    console.log(`[scanFolder] Complete: found ${results.length} files in ${scannedDirs} dirs (skipped ${skippedDirs} dirs, ${skippedFiles} files due to errors)`);
    return results;
}
export async function movePhoto(filePath, targetFolder) {
    try {
        await mkdir(targetFolder, { recursive: true });
    }
    catch (error) {
        throw new Error(`无法创建目标文件夹 ${targetFolder}: ${error.message}`);
    }
    const fileName = basename(filePath);
    const targetPath = join(targetFolder, fileName);
    let finalTargetPath = targetPath;
    let counter = 1;
    while (await fileExists(finalTargetPath)) {
        const ext = extname(fileName);
        const nameWithoutExt = basename(fileName, ext);
        finalTargetPath = join(targetFolder, `${nameWithoutExt}_${counter}${ext}`);
        counter++;
        if (counter > 1000) {
            throw new Error(`文件名冲突过多，无法移动: ${fileName}`);
        }
    }
    try {
        const { rename } = await import('fs/promises');
        await rename(filePath, finalTargetPath);
        return finalTargetPath;
    }
    catch (error) {
        throw new Error(`移动文件失败 ${filePath} → ${finalTargetPath}: ${error.message}`);
    }
}
export async function deletePhoto(filePath) {
    const { unlink } = await import('fs/promises');
    try {
        await unlink(filePath);
        return true;
    }
    catch (error) {
        console.error(`[deletePhoto] Failed to delete ${filePath}:`, error.message);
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
