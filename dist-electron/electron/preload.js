import { contextBridge, ipcRenderer } from 'electron';
contextBridge.exposeInMainWorld('electronAPI', {
    selectFolder: () => ipcRenderer.invoke('folder:select'),
    scanPhotos: (folderPath) => ipcRenderer.invoke('photos:scan', folderPath),
    processPhotos: (folderPath) => ipcRenderer.invoke('photos:process', folderPath),
    organizePhotos: (photos, baseFolder) => ipcRenderer.invoke('photos:organize', photos, baseFolder),
    deletePhoto: (filePath) => ipcRenderer.invoke('photos:delete', filePath),
    generateSlideshow: (photos, config, outputDir) => ipcRenderer.invoke('slideshow:generate', photos, config, outputDir),
    selectMusicFile: () => ipcRenderer.invoke('slideshow:selectMusic'),
    selectOutputDir: () => ipcRenderer.invoke('slideshow:selectOutputDir'),
    onProgress: (callback) => {
        ipcRenderer.on('progress:update', (_e, data) => callback(data));
        return () => ipcRenderer.removeAllListeners('progress:update');
    },
});
