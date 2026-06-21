import { contextBridge, ipcRenderer } from 'electron';
contextBridge.exposeInMainWorld('electronAPI', {
    selectFolder: () => ipcRenderer.invoke('folder:select'),
    scanPhotos: (folderPath) => ipcRenderer.invoke('photos:scan', folderPath),
    processPhotos: (folderPath) => ipcRenderer.invoke('photos:process', folderPath),
    organizePhotos: (photos, baseFolder) => ipcRenderer.invoke('photos:organize', photos, baseFolder),
    deletePhoto: (filePath) => ipcRenderer.invoke('photos:delete', filePath),
    onProgress: (callback) => {
        ipcRenderer.on('progress:update', (_e, data) => callback(data));
        return () => ipcRenderer.removeAllListeners('progress:update');
    },
});
