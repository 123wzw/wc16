import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { scanFolder, deletePhoto as deleteFile } from './services/fileService';
import { readExif } from './services/exifService';
import { calculatePHash, calculateSimilarity, generateThumbnail } from './services/hashService';
import { organizePhotosByYear } from './services/organizeService';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let mainWindow = null;
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1280,
        minHeight: 720,
        backgroundColor: '#0a0a0a',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false,
        },
        frame: true,
        titleBarStyle: 'default',
    });
    if (process.env.VITE_DEV_SERVER_URL) {
        mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    }
    else {
        mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    }
}
function sendProgress(event) {
    mainWindow?.webContents.send('progress:update', event);
}
ipcMain.handle('folder:select', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openDirectory'],
        title: '选择照片文件夹',
    });
    if (result.canceled || result.filePaths.length === 0) {
        return { path: null };
    }
    return { path: result.filePaths[0] };
});
ipcMain.handle('photos:scan', async (_e, folderPath) => {
    sendProgress({
        step: 'scanning',
        current: 0,
        total: 0,
        message: '正在扫描文件夹...',
    });
    const files = await scanFolder(folderPath);
    const photos = files.map((file, index) => ({
        id: `photo-${index}-${Date.now()}`,
        filePath: file.path,
        fileName: file.name,
        fileSize: file.size,
        hash: null,
        year: null,
        dateTime: null,
        cameraModel: null,
        iso: null,
        aperture: null,
        shutterSpeed: null,
        focalLength: null,
        thumbnail: null,
    }));
    sendProgress({
        step: 'scanning',
        current: photos.length,
        total: photos.length,
        message: `扫描完成，共找到 ${photos.length} 张照片`,
    });
    return photos;
});
ipcMain.handle('photos:process', async (_e, folderPath) => {
    const files = await scanFolder(folderPath);
    const total = files.length;
    const photos = [];
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        sendProgress({
            step: 'reading',
            current: i,
            total,
            message: `正在读取EXIF: ${file.name}`,
        });
        const exifData = await readExif(file.path);
        const thumbnail = await generateThumbnail(file.path);
        photos.push({
            id: `photo-${i}-${Date.now()}`,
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
    for (let i = 0; i < photos.length; i++) {
        const photo = photos[i];
        sendProgress({
            step: 'hashing',
            current: i,
            total,
            message: `正在计算PHash: ${photo.fileName}`,
        });
        photo.hash = await calculatePHash(photo.filePath);
    }
    sendProgress({
        step: 'hashing',
        current: total,
        total,
        message: '正在检测重复照片...',
    });
    const duplicates = [];
    const processed = new Set();
    for (let i = 0; i < photos.length; i++) {
        for (let j = i + 1; j < photos.length; j++) {
            const p1 = photos[i];
            const p2 = photos[j];
            if (!p1.hash || !p2.hash)
                continue;
            const pairKey = [p1.id, p2.id].sort().join('-');
            if (processed.has(pairKey))
                continue;
            const { distance, similarity } = calculateSimilarity(p1.hash, p2.hash);
            if (distance <= 10) {
                duplicates.push({
                    id: `dup-${Date.now()}-${i}-${j}`,
                    photo1Id: p1.id,
                    photo2Id: p2.id,
                    hammingDistance: distance,
                    similarity: Math.round(similarity * 100) / 100,
                });
                processed.add(pairKey);
            }
        }
    }
    sendProgress({
        step: 'hashing',
        current: total,
        total,
        message: `处理完成！找到 ${photos.length} 张照片，${duplicates.length} 组疑似重复`,
    });
    return { photos, duplicates };
});
ipcMain.handle('photos:organize', async (_e, photos, baseFolder) => {
    const total = photos.filter(p => p.year !== null).length;
    return organizePhotosByYear(photos, baseFolder, (current, total) => {
        sendProgress({
            step: 'organizing',
            current,
            total,
            message: `正在整理照片: ${current}/${total}`,
        });
    });
});
ipcMain.handle('photos:delete', async (_e, filePath) => {
    return deleteFile(filePath);
});
app.whenReady().then(() => {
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
