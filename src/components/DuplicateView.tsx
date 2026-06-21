import { Trash2, CheckSquare } from 'lucide-react';
import { usePhotoStore } from '../store/usePhotoStore';
import { useIpc } from '../hooks/useIpc';
import { DuplicateCard } from './DuplicateCard';

export function DuplicateView() {
  const duplicates = usePhotoStore((state) => state.duplicates);
  const photos = usePhotoStore((state) => state.photos);
  const selectedDuplicateIds = usePhotoStore((state) => state.selectedDuplicateIds);
  const removePhoto = usePhotoStore((state) => state.removePhoto);
  const setDuplicates = usePhotoStore((state) => state.setDuplicates);
  const setProgress = usePhotoStore((state) => state.setProgress);
  const setIsProcessing = usePhotoStore((state) => state.setIsProcessing);
  const { deletePhoto } = useIpc();

  const sortedDuplicates = [...duplicates].sort(
    (a, b) => a.hammingDistance - b.hammingDistance
  );

  const handleDeleteSelected = async () => {
    if (selectedDuplicateIds.size === 0) return;

    const confirmed = window.confirm(
      `确定要删除选中的 ${selectedDuplicateIds.size} 组重复照片中的较小文件吗？\n此操作不可撤销。`
    );
    if (!confirmed) return;

    setIsProcessing(true);
    setProgress(null);

    let deletedCount = 0;
    const errors: string[] = [];
    const remainingDuplicates = [...duplicates];

    for (const dupId of selectedDuplicateIds) {
      const duplicate = duplicates.find((d) => d.id === dupId);
      if (!duplicate) continue;

      const p1 = photos.find((p) => p.id === duplicate.photo1Id);
      const p2 = photos.find((p) => p.id === duplicate.photo2Id);

      if (!p1 || !p2) continue;

      const photoToDelete = p1.fileSize <= p2.fileSize ? p1 : p2;

      try {
        const success = await deletePhoto(photoToDelete.filePath);
        if (success) {
          removePhoto(photoToDelete.id);
          const idx = remainingDuplicates.findIndex((d) => d.id === dupId);
          if (idx !== -1) {
            remainingDuplicates.splice(idx, 1);
          }
          deletedCount++;
        }
      } catch (e) {
        errors.push(`删除 ${photoToDelete.fileName} 失败: ${(e as Error).message}`);
      }
    }

    setDuplicates(remainingDuplicates);
    setIsProcessing(false);

    let message = `已删除 ${deletedCount} 张重复照片。`;
    if (errors.length > 0) {
      message += `\n有 ${errors.length} 个错误：\n${errors.join('\n')}`;
    }
    alert(message);
  };

  if (photos.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="mb-4 text-6xl">🔍</div>
          <h2 className="mb-2 font-mono text-xl font-bold text-neutral-300">
            请先导入照片
          </h2>
          <p className="font-mono text-sm text-neutral-500">
            点击左侧「导入照片文件夹」开始检测
          </p>
        </div>
      </div>
    );
  }

  if (duplicates.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="mb-4 text-6xl">🎉</div>
          <h2 className="mb-2 font-mono text-xl font-bold text-green-500">
            没有发现重复照片
          </h2>
          <p className="font-mono text-sm text-neutral-500">
            您的照片库很整洁，没有找到疑似重复的照片
          </p>
        </div>
      </div>
    );
  }

  const highSimilarityCount = duplicates.filter((d) => d.hammingDistance <= 5).length;
  const mediumSimilarityCount = duplicates.filter(
    (d) => d.hammingDistance > 5 && d.hammingDistance <= 8
  ).length;
  const lowSimilarityCount = duplicates.filter((d) => d.hammingDistance > 8).length;

  return (
    <div className="flex h-full flex-col">
      <div className="border-b-2 border-neutral-800 bg-neutral-950 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-mono text-lg font-bold text-amber-500">
              疑似重复照片
            </h2>
            <p className="mt-1 flex gap-4 font-mono text-xs text-neutral-500">
              <span className="text-red-500">高度相似: {highSimilarityCount}</span>
              <span className="text-amber-500">中度相似: {mediumSimilarityCount}</span>
              <span className="text-yellow-500">低度相似: {lowSimilarityCount}</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-neutral-500">
              已选择: {selectedDuplicateIds.size} 组
            </span>
            <button
              onClick={handleDeleteSelected}
              disabled={selectedDuplicateIds.size === 0}
              className="flex items-center gap-2 border-2 border-red-600 bg-red-600 px-4 py-2 font-mono text-sm font-bold text-white transition-all hover:bg-red-700 active:translate-y-0.5 disabled:cursor-not-allowed disabled:border-neutral-700 disabled:bg-neutral-800 disabled:text-neutral-600"
            >
              <Trash2 className="h-4 w-4" />
              删除选中 (保留较大文件)
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {sortedDuplicates.map((duplicate) => (
            <DuplicateCard key={duplicate.id} duplicate={duplicate} />
          ))}
        </div>
      </div>
    </div>
  );
}
