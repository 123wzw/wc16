import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { scanFolder, deletePhoto as deleteFile } from './services/fileService.js';
import { readExif } from './services/exifService.js';
import { calculatePHash, calculateSimilarity, generateThumbnail } from './services/hashService.js';
import { organizePhotosByYear } from './services/organizeService.js';
import { generateSlideshow } from './services/videoService.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
process.on('uncaughtException', (error) => {
    console.error('UNCAUGHT EXCEPTION in main process:', error);
});
process.on('unhandledRejection', (reason, promise) => {
    console.error('UNHANDLED REJECTION at:', promise, 'reason:', reason);
});
let mainWindow = null;
function resolveHtmlPath() {
    if (process.env.VITE_DEV_SERVER_URL) {
        return process.env.VITE_DEV_SERVER_URL;
    }
    const htmlPath = path.resolve(__dirname, '../../dist/index.html');
    const fileUrl = `file://${htmlPath.replace(/\\/g, '/')}`;
    console.log('Loading HTML from:', fileUrl);
    return fileUrl;
}
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1280,
        minHeight: 720,
        backgroundColor: '#0a0a0a',
        show: false,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false,
        },
        frame: true,
        titleBarStyle: 'default',
    });
    mainWindow.once('ready-to-show', () => {
        mainWindow?.show();
        console.log('Window ready and shown');
    });
    mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
        console.error('PAGE LOAD FAILED:', errorCode, errorDescription);
        mainWindow?.webContents.openDevTools({ mode: 'detach' });
    });
    mainWindow.webContents.on('did-finish-load', () => {
        console.log('Page loaded successfully');
    });
    const htmlPath = resolveHtmlPath();
    console.log('Loading:', htmlPath);
    if (process.env.VITE_DEV_SERVER_URL) {
        mainWindow.loadURL(htmlPath).catch((err) => {
            console.error('Failed to load URL:', err);
        });
    }
    else {
        mainWindow.loadURL(htmlPath).catch((err) => {
            console.error('Failed to load file:', err);
        });
    }
}
function sendProgress(event) {
    if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('progress:update', event);
    }
}
function sendError(title, message) {
    if (mainWindow && !mainWindow.isDestroyed()) {
        dialog.showErrorBox(title, message);
    }
}
ipcMain.handle('folder:select', async () => {
    try {
        const result = await dialog.showOpenDialog(mainWindow, {
            properties: ['openDirectory'],
            title: '选择照片文件夹',
        });
        if (result.canceled || result.filePaths.length === 0) {
            return { path: null };
        }
        return { path: result.filePaths[0] };
    }
    catch (error) {
        console.error('folder:select error:', error);
        sendError('选择文件夹失败', error.message);
        return { path: null };
    }
});
ipcMain.handle('photos:process', async (_e, folderPath) => {
    console.log('[photos:process] Starting with folder:', folderPath);
    try {
        const files = await scanFolder(folderPath);
        const total = files.length;
        console.log(`[photos:process] Found ${total} image files`);
        if (total === 0) {
            sendProgress({
                step: 'hashing',
                current: 0,
                total: 0,
                message: '该文件夹中没有找到图片文件',
            });
            return { photos: [], duplicates: [] };
        }
        const photos = [];
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            sendProgress({
                step: 'reading',
                current: i,
                total,
                message: `正在读取EXIF: ${file.name}`,
            });
            try {
                const exifData = await readExif(file.path);
                const thumbnail = await generateThumbnail(file.path);
                photos.push({
                    id: `photo-${i}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                    filePath: file.path,
                    fileName: file.name,
                    fileSize: file.size,
                    hash: null,
                    year: exifData.year,
                    dateTime: exifData.dateTime,
                    cameraModel: exifData.cameraModel,
                    iso: exifData.iso,
                    aperture: exifData.aperture,
                    shutterSpeed: exifData.shutterSpeed,
                    focalLength: exifData.focalLength,
                    thumbnail,
                });
            }
            catch (fileError) {
                console.warn(`Failed to process ${file.name}:`, fileError.message);
            }
        }
        console.log(`[photos:process] EXIF read complete. Now computing PHashes for ${photos.length} photos.`);
        for (let i = 0; i < photos.length; i++) {
            const photo = photos[i];
            sendProgress({
                step: 'hashing',
                current: i,
                total,
                message: `正在计算PHash: ${photo.fileName}`,
            });
            try {
                const hash = await calculatePHash(photo.filePath);
                photo.hash = hash;
                console.log(`[PHash] ${photo.fileName}: ${hash.slice(0, 16)}...`);
            }
            catch (hashError) {
                console.warn(`PHash failed for ${photo.fileName}:`, hashError.message);
                photo.hash = null;
            }
        }
        console.log('[photos:process] PHashing complete. Detecting duplicates...');
        sendProgress({
            step: 'hashing',
            current: total,
            total,
            message: '正在检测重复照片...',
        });
        const duplicates = [];
        const processed = new Set();
        const validPhotos = photos.filter((p) => p.hash && p.hash.length === 64);
        for (let i = 0; i < validPhotos.length; i++) {
            for (let j = i + 1; j < validPhotos.length; j++) {
                const p1 = validPhotos[i];
                const p2 = validPhotos[j];
                if (!p1.hash || !p2.hash)
                    continue;
                const pairKey = [p1.id, p2.id].sort().join('-');
                if (processed.has(pairKey))
                    continue;
                try {
                    const { distance, similarity } = calculateSimilarity(p1.hash, p2.hash);
                    if (distance <= 10) {
                        duplicates.push({
                            id: `dup-${Date.now()}-${i}-${j}-${Math.random().toString(36).slice(2, 6)}`,
                            photo1Id: p1.id,
                            photo2Id: p2.id,
                            hammingDistance: distance,
                            similarity: Math.round(similarity * 100) / 100,
                        });
                        processed.add(pairKey);
                    }
                }
                catch (compError) {
                    console.warn('Similarity comparison error:', compError);
                }
            }
        }
        console.log(`[photos:process] Done. Found ${photos.length} photos, ${duplicates.length} duplicate pairs.`);
        sendProgress({
            step: 'hashing',
            current: total,
            total,
            message: `处理完成！找到 ${photos.length} 张照片，${duplicates.length} 组疑似重复`,
        });
        return { photos, duplicates };
    }
    catch (error) {
        console.error('[photos:process] FATAL ERROR:', error);
        sendError('处理照片失败', error.message);
        return { photos: [], duplicates: [] };
    }
});
ipcMain.handle('photos:organize', async (_e, photos, baseFolder) => {
    try {
        const total = photos.filter((p) => p.year !== null).length;
        return organizePhotosByYear(photos, baseFolder, (current, totalCount) => {
            sendProgress({
                step: 'organizing',
                current,
                total: totalCount,
                message: `正在整理照片: ${current}/${totalCount}`,
            });
        });
    }
    catch (error) {
        console.error('photos:organize error:', error);
        sendError('整理照片失败', error.message);
        return { success: false, movedCount: 0, errors: [error.message] };
    }
});
ipcMain.handle('photos:delete', async (_e, filePath) => {
    try {
        return await deleteFile(filePath);
    }
    catch (error) {
        console.error('photos:delete error:', error);
        return false;
    }
});
ipcMain.handle('slideshow:generate', async (_e, photos, config, outputDir) => {
    console.log('[slideshow:generate] Starting for year:', config.year);
    try {
        const result = await generateSlideshow(photos, config.year, config, outputDir, (progress) => {
            sendProgress({
                step: 'slideshow',
                current: progress.current,
                total: progress.total,
                message: progress.message,
            });
        });
        console.log('[slideshow:generate] Result:', result.success ? 'SUCCESS' : 'FAILED', result.outputFilePath);
        return result;
    }
    catch (error) {
        console.error('[slideshow:generate] FATAL ERROR:', error);
        sendError('生成影集失败', error.message);
        return {
            success: false,
            outputFilePath: null,
            photoCount: 0,
            duration: 0,
            errors: [error.message],
        };
    }
});
ipcMain.handle('slideshow:selectMusic', async () => {
    try {
        const result = await dialog.showOpenDialog(mainWindow, {
            properties: ['openFile'],
            title: '选择背景音乐',
            filters: [
                { name: '音频文件', extensions: ['mp3', 'wav', 'aac', 'ogg', 'flac', 'm4a'] },
            ],
        });
        if (result.canceled || result.filePaths.length === 0) {
            return { path: null };
        }
        return { path: result.filePaths[0] };
    }
    catch (error) {
        console.error('slideshow:selectMusic error:', error);
        return { path: null };
    }
});
ipcMain.handle('slideshow:selectOutputDir', async () => {
    try {
        const result = await dialog.showOpenDialog(mainWindow, {
            properties: ['openDirectory'],
            title: '选择输出目录',
        });
        if (result.canceled || result.filePaths.length === 0) {
            return { path: null };
        }
        return { path: result.filePaths[0] };
    }
    catch (error) {
        console.error('slideshow:selectOutputDir error:', error);
        return { path: null };
    }
});
app.whenReady().then(() => {
    console.log('App ready, creating window');
    createWindow();
    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
