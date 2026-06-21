import { X, Camera, Calendar, Clock, FileText, Trash2, FolderDown } from 'lucide-react';
import { usePhotoStore } from '../store/usePhotoStore';
import { useIpc } from '../hooks/useIpc';

export function DetailPanel() {
  const photos = usePhotoStore((state) => state.photos);
  const selectedPhotoId = usePhotoStore((state) => state.selectedPhotoId);
  const setSelectedPhotoId = usePhotoStore((state) => state.setSelectedPhotoId);
  const removePhoto = usePhotoStore((state) => state.removePhoto);
  const folderPath = usePhotoStore((state) => state.folderPath);
  const setIsProcessing = usePhotoStore((state) => state.setIsProcessing);
  const setProgress = usePhotoStore((state) => state.setProgress);
  const setPhotos = usePhotoStore((state) => state.setPhotos);
  const { deletePhoto, organizePhotos } = useIpc();

  const selectedPhoto = photos.find((p) => p.id === selectedPhotoId);

  if (!selectedPhoto) {
    return (
      <div className="flex h-full w-80 flex-col border-l-2 border-neutral-800 bg-neutral-950">
        <div className="flex h-full items-center justify-center p-4">
          <p className="text-center font-mono text-sm text-neutral-500">
            选择一张照片查看详情
          </p>
        </div>
      </div>
    );
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
    return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `确定要删除 ${selectedPhoto.fileName} 吗？\n此操作不可撤销。`
    );
    if (!confirmed) return;

    try {
      const success = await deletePhoto(selectedPhoto.filePath);
      if (success) {
        removePhoto(selectedPhoto.id);
        setSelectedPhotoId(null);
      } else {
        alert('删除失败，请检查文件是否被占用或权限是否足够。');
      }
    } catch (error) {
      console.error('handleDelete error:', error);
      alert('删除失败: ' + (error as Error).message);
    }
  };

  const handleOrganizeAll = async () => {
    if (!folderPath) return;

    const confirmed = window.confirm(
      `确定要将所有照片按年份归档吗？\n将在 ${folderPath} 下创建年份子文件夹并移动照片。`
    );
    if (!confirmed) return;

    setIsProcessing(true);
    setProgress(null);

    try {
      const result = await organizePhotos(photos, folderPath);
      setIsProcessing(false);

      if (result.success) {
        alert(`归档完成！成功移动 ${result.movedCount} 张照片。`);
        setPhotos([]);
        setSelectedPhotoId(null);
      } else {
        alert(
          `归档完成，移动了 ${result.movedCount} 张照片。\n有 ${result.errors.length} 个错误。`
        );
      }
    } catch (error) {
      console.error('handleOrganizeAll error:', error);
      setIsProcessing(false);
      alert('归档失败: ' + (error as Error).message);
    }
  };

  return (
    <div className="flex h-full w-80 flex-col border-l-2 border-neutral-800 bg-neutral-950">
      <div className="flex items-center justify-between border-b-2 border-neutral-800 p-4">
        <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-neutral-400">
          照片详情
        </h3>
        <button
          onClick={() => setSelectedPhotoId(null)}
          className="flex h-6 w-6 items-center justify-center text-neutral-500 transition-colors hover:text-neutral-300"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {selectedPhoto.thumbnail && (
          <div className="border-b-2 border-neutral-800 p-4">
            <img
              src={selectedPhoto.thumbnail}
              alt={selectedPhoto.fileName}
              className="w-full border-2 border-neutral-800"
            />
          </div>
        )}

        <div className="space-y-4 p-4">
          <div>
            <h4 className="mb-1 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-neutral-500">
              <FileText className="h-3 w-3" />
              文件名
            </h4>
            <p className="break-all font-mono text-sm text-neutral-200">
              {selectedPhoto.fileName}
            </p>
            <p className="mt-1 font-mono text-xs text-neutral-500">
              {formatFileSize(selectedPhoto.fileSize)}
            </p>
          </div>

          {selectedPhoto.year && (
            <div>
              <h4 className="mb-1 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-neutral-500">
                <Calendar className="h-3 w-3" />
                拍摄年份
              </h4>
              <p className="font-mono text-lg font-bold text-amber-500">
                {selectedPhoto.year}
              </p>
            </div>
          )}

          {selectedPhoto.dateTime && (
            <div>
              <h4 className="mb-1 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-neutral-500">
                <Clock className="h-3 w-3" />
                拍摄时间
              </h4>
              <p className="font-mono text-sm text-neutral-200">
                {selectedPhoto.dateTime}
              </p>
            </div>
          )}

          {selectedPhoto.cameraModel && (
            <div>
              <h4 className="mb-1 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-neutral-500">
                <Camera className="h-3 w-3" />
                相机型号
              </h4>
              <p className="font-mono text-sm text-neutral-200">
                {selectedPhoto.cameraModel}
              </p>
            </div>
          )}

          {(selectedPhoto.iso ||
            selectedPhoto.aperture ||
            selectedPhoto.shutterSpeed ||
            selectedPhoto.focalLength) && (
            <div className="border-t-2 border-neutral-800 pt-4">
              <h4 className="mb-3 font-mono text-xs font-bold uppercase tracking-wider text-neutral-500">
                拍摄参数
              </h4>
              <div className="space-y-2 font-mono text-sm">
                {selectedPhoto.iso && (
                  <div className="flex justify-between">
                    <span className="text-neutral-500">ISO</span>
                    <span className="text-neutral-200">{selectedPhoto.iso}</span>
                  </div>
                )}
                {selectedPhoto.aperture && (
                  <div className="flex justify-between">
                    <span className="text-neutral-500">光圈</span>
                    <span className="text-neutral-200">{selectedPhoto.aperture}</span>
                  </div>
                )}
                {selectedPhoto.shutterSpeed && (
                  <div className="flex justify-between">
                    <span className="text-neutral-500">快门</span>
                    <span className="text-neutral-200">
                      {selectedPhoto.shutterSpeed}
                    </span>
                  </div>
                )}
                {selectedPhoto.focalLength && (
                  <div className="flex justify-between">
                    <span className="text-neutral-500">焦距</span>
                    <span className="text-neutral-200">
                      {selectedPhoto.focalLength}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {selectedPhoto.hash && (
            <div className="border-t-2 border-neutral-800 pt-4">
              <h4 className="mb-2 font-mono text-xs font-bold uppercase tracking-wider text-neutral-500">
                PHash 指纹
              </h4>
              <p className="break-all font-mono text-[10px] text-neutral-600">
                {selectedPhoto.hash}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="border-t-2 border-neutral-800 p-4">
        <div className="space-y-2">
          <button
            onClick={handleOrganizeAll}
            className="flex w-full items-center justify-center gap-2 border-2 border-amber-500 bg-amber-500 px-4 py-2 font-mono text-sm font-bold text-neutral-950 transition-all hover:bg-amber-400 active:translate-y-0.5"
          >
            <FolderDown className="h-4 w-4" />
            按年份归档所有照片
          </button>
          <button
            onClick={handleDelete}
            className="flex w-full items-center justify-center gap-2 border-2 border-red-600 px-4 py-2 font-mono text-sm font-bold text-red-500 transition-all hover:bg-red-600 hover:text-white active:translate-y-0.5"
          >
            <Trash2 className="h-4 w-4" />
            删除此照片
          </button>
        </div>
      </div>
    </div>
  );
}
