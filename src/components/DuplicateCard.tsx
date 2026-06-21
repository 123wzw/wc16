import { Trash2, Check } from 'lucide-react';
import { usePhotoStore, getDuplicatePhotoById } from '../store/usePhotoStore';
import { useIpc } from '../hooks/useIpc';
import type { DuplicatePair } from '../types';

interface DuplicateCardProps {
  duplicate: DuplicatePair;
}

export function DuplicateCard({ duplicate }: DuplicateCardProps) {
  const photos = usePhotoStore((state) => state.photos);
  const toggleSelectedDuplicate = usePhotoStore((state) => state.toggleSelectedDuplicate);
  const selectedDuplicateIds = usePhotoStore((state) => state.selectedDuplicateIds);
  const removePhoto = usePhotoStore((state) => state.removePhoto);
  const setDuplicates = usePhotoStore((state) => state.setDuplicates);
  const duplicates = usePhotoStore((state) => state.duplicates);
  const { deletePhoto } = useIpc();

  const { photo1, photo2 } = getDuplicatePhotoById(duplicate, photos);
  const isSelected = selectedDuplicateIds.has(duplicate.id);

  const similarityColor =
    duplicate.hammingDistance <= 5
      ? 'text-red-500'
      : duplicate.hammingDistance <= 8
        ? 'text-amber-500'
        : 'text-yellow-500';

  const similarityPercent = Math.round(duplicate.similarity);

  const handleDeletePhoto1 = async () => {
    if (!photo1) return;
    const confirmed = window.confirm(`确定要删除 ${photo1.fileName} 吗？`);
    if (!confirmed) return;

    const success = await deletePhoto(photo1.filePath);
    if (success) {
      removePhoto(photo1.id);
      setDuplicates(duplicates.filter((d) => d.id !== duplicate.id));
    }
  };

  const handleDeletePhoto2 = async () => {
    if (!photo2) return;
    const confirmed = window.confirm(`确定要删除 ${photo2.fileName} 吗？`);
    if (!confirmed) return;

    const success = await deletePhoto(photo2.filePath);
    if (success) {
      removePhoto(photo2.id);
      setDuplicates(duplicates.filter((d) => d.id !== duplicate.id));
    }
  };

  const handleSelect = () => {
    toggleSelectedDuplicate(duplicate.id);
  };

  if (!photo1 || !photo2) return null;

  const outerClassName = `border-2 transition-all duration-200 ${
    isSelected
      ? 'border-amber-500 bg-amber-500/5'
      : 'border-amber-600/40 bg-neutral-900/50'
  }`;

  const checkboxClassName = `flex h-5 w-5 items-center justify-center border-2 transition-colors ${
    isSelected
      ? 'border-amber-500 bg-amber-500'
      : 'border-neutral-600 hover:border-amber-500'
  }`;

  return (
    <div className={outerClassName}>
      <div className="flex items-center justify-between border-b border-amber-600/30 bg-neutral-950 px-4 py-2">
        <div className="flex items-center gap-3">
          <button onClick={handleSelect} className={checkboxClassName}>
            {isSelected && <Check className="h-3 w-3 text-neutral-950" />}
          </button>
          <span className="font-mono text-sm font-bold text-amber-500">
            相似度: {similarityPercent}%
          </span>
          <span className={`font-mono text-xs ${similarityColor}`}>
            距离: {duplicate.hammingDistance}
          </span>
        </div>
        <span className="font-mono text-xs text-neutral-500">
          {photo1.fileSize > photo2.fileSize ? '左图较大' : '右图较大'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-0">
        <div className="relative border-r border-neutral-800">
          {photo1.thumbnail && (
            <img
              src={photo1.thumbnail}
              alt={photo1.fileName}
              className="h-48 w-full object-cover"
            />
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-neutral-950 to-transparent p-2">
            <p className="truncate font-mono text-xs text-neutral-300">
              {photo1.fileName}
            </p>
            <p className="font-mono text-[10px] text-neutral-500">
              {photo1.year || '未知'} · {(photo1.fileSize / 1024 / 1024).toFixed(1)}MB
            </p>
          </div>
          <button
            onClick={handleDeletePhoto1}
            className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center bg-red-600 text-white transition-colors hover:bg-red-700"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          {photo1.fileSize > photo2.fileSize && (
            <div className="absolute left-2 top-2 bg-neutral-950/80 px-1.5 py-0.5 font-mono text-[10px] text-amber-500">
              较大
            </div>
          )}
        </div>

        <div className="relative">
          {photo2.thumbnail && (
            <img
              src={photo2.thumbnail}
              alt={photo2.fileName}
              className="h-48 w-full object-cover"
            />
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-neutral-950 to-transparent p-2">
            <p className="truncate font-mono text-xs text-neutral-300">
              {photo2.fileName}
            </p>
            <p className="font-mono text-[10px] text-neutral-500">
              {photo2.year || '未知'} · {(photo2.fileSize / 1024 / 1024).toFixed(1)}MB
            </p>
          </div>
          <button
            onClick={handleDeletePhoto2}
            className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center bg-red-600 text-white transition-colors hover:bg-red-700"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          {photo2.fileSize > photo1.fileSize && (
            <div className="absolute left-2 top-2 bg-neutral-950/80 px-1.5 py-0.5 font-mono text-[10px] text-amber-500">
              较大
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
