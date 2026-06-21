import { useState, useMemo } from 'react';
import {
  Film,
  Music,
  FolderOpen,
  Play,
  Clock,
  Monitor,
  Sparkles,
  CheckCircle,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { usePhotoStore, getYearStats } from '../store/usePhotoStore';
import type { SlideshowConfig, SlideshowResult } from '../types';

export function SlideshowGenerator() {
  const photos = usePhotoStore((state) => state.photos);
  const progress = usePhotoStore((state) => state.progress);
  const isProcessing = usePhotoStore((state) => state.isProcessing);

  const yearStats = getYearStats(photos);

  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [secondsPerPhoto, setSecondsPerPhoto] = useState(3);
  const [fadeDuration, setFadeDuration] = useState(0.5);
  const [resolution, setResolution] = useState<SlideshowConfig['resolution']>('1080p');
  const [musicPath, setMusicPath] = useState<string | null>(null);
  const [musicName, setMusicName] = useState<string | null>(null);
  const [outputDir, setOutputDir] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<SlideshowResult | null>(null);

  const yearPhotoCount = useMemo(() => {
    if (!selectedYear) return 0;
    return photos.filter((p) => p.year === selectedYear).length;
  }, [photos, selectedYear]);

  const estimatedDuration = useMemo(() => {
    const count = yearPhotoCount;
    if (count === 0) return '0:00';
    const totalSec = count * (secondsPerPhoto + fadeDuration);
    const min = Math.floor(totalSec / 60);
    const sec = Math.floor(totalSec % 60);
    return `${min}:${String(sec).padStart(2, '0')}`;
  }, [yearPhotoCount, secondsPerPhoto, fadeDuration]);

  const handleSelectMusic = async () => {
    if (!window.electronAPI) return;
    const res = await window.electronAPI.selectMusicFile();
    if (res.path) {
      setMusicPath(res.path);
      const parts = res.path.replace(/\\/g, '/').split('/');
      setMusicName(parts[parts.length - 1]);
    }
  };

  const handleSelectOutputDir = async () => {
    if (!window.electronAPI) return;
    const res = await window.electronAPI.selectOutputDir();
    if (res.path) {
      setOutputDir(res.path);
    }
  };

  const handleGenerate = async () => {
    if (!selectedYear || !outputDir || !window.electronAPI) return;

    setIsGenerating(true);
    setResult(null);

    const config: SlideshowConfig = {
      year: selectedYear,
      secondsPerPhoto,
      fadeDuration,
      resolution,
      musicFilePath: musicPath,
      outputFileName: `${selectedYear}_回忆影集.mp4`,
    };

    try {
      const res = await window.electronAPI.generateSlideshow(photos, config, outputDir);
      setResult(res);
    } catch (error) {
      setResult({
        success: false,
        outputFilePath: null,
        photoCount: 0,
        duration: 0,
        errors: [(error as Error).message],
      });
    } finally {
      setIsGenerating(false);
    }
  };

  if (photos.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="mb-4 text-6xl">🎬</div>
          <h2 className="mb-2 font-mono text-xl font-bold text-neutral-300">
            年度回忆影集
          </h2>
          <p className="font-mono text-sm text-neutral-500">
            请先导入照片，然后选择年份生成幻灯片视频
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="border-b-2 border-neutral-800 bg-neutral-950 p-4">
        <div className="flex items-center gap-3">
          <Film className="h-5 w-5 text-amber-500" />
          <div>
            <h2 className="font-mono text-lg font-bold text-amber-500">
              年度照片回忆影集
            </h2>
            <p className="font-mono text-xs text-neutral-500">
              选择年份，自动生成带淡入淡出过渡和背景音乐的幻灯片视频
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 p-6">
        <div className="mx-auto max-w-2xl space-y-6">
          {/* Year Selection */}
          <div className="border-2 border-neutral-800 bg-neutral-900 p-4">
            <h3 className="mb-3 flex items-center gap-2 font-mono text-sm font-bold uppercase tracking-wider text-neutral-400">
              <Sparkles className="h-4 w-4 text-amber-500" />
              选择年份
            </h3>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
              {yearStats
                .filter((s) => s.year > 0)
                .map((stat) => (
                  <button
                    key={stat.year}
                    onClick={() => {
                      setSelectedYear(stat.year);
                      setResult(null);
                    }}
                    className={`border-2 px-3 py-2 font-mono text-sm transition-all ${
                      selectedYear === stat.year
                        ? 'border-amber-500 bg-amber-500/10 text-amber-500'
                        : 'border-neutral-700 text-neutral-400 hover:border-neutral-500 hover:text-neutral-200'
                    }`}
                  >
                    <div className="text-base font-bold">{stat.year}</div>
                    <div className="text-[10px] text-neutral-500">
                      {stat.count} 张
                    </div>
                  </button>
                ))}
            </div>
          </div>

          {/* Speed & Transition Controls */}
          <div className="border-2 border-neutral-800 bg-neutral-900 p-4">
            <h3 className="mb-4 flex items-center gap-2 font-mono text-sm font-bold uppercase tracking-wider text-neutral-400">
              <Clock className="h-4 w-4 text-amber-500" />
              播放速度与过渡
            </h3>

            <div className="space-y-5">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="font-mono text-xs text-neutral-400">
                    每张照片时长
                  </label>
                  <span className="font-mono text-sm font-bold text-amber-500">
                    {secondsPerPhoto}s
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={secondsPerPhoto}
                  onChange={(e) =>
                    setSecondsPerPhoto(parseFloat(e.target.value))
                  }
                  className="w-full accent-amber-500"
                />
                <div className="mt-1 flex justify-between font-mono text-[10px] text-neutral-600">
                  <span>1s (快)</span>
                  <span>5s</span>
                  <span>10s (慢)</span>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="font-mono text-xs text-neutral-400">
                    淡入淡出时长
                  </label>
                  <span className="font-mono text-sm font-bold text-amber-500">
                    {fadeDuration}s
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.1}
                  value={fadeDuration}
                  onChange={(e) =>
                    setFadeDuration(parseFloat(e.target.value))
                  }
                  className="w-full accent-amber-500"
                />
                <div className="mt-1 flex justify-between font-mono text-[10px] text-neutral-600">
                  <span>0s (无过渡)</span>
                  <span>1s</span>
                  <span>2s (长过渡)</span>
                </div>
              </div>

              <div className="flex items-center gap-4 border-t-2 border-neutral-800 pt-4">
                <div className="flex items-center gap-2 font-mono text-xs text-neutral-400">
                  <Clock className="h-3 w-3" />
                  预计总时长:
                </div>
                <span className="font-mono text-base font-bold text-amber-500">
                  {estimatedDuration}
                </span>
                <span className="font-mono text-xs text-neutral-500">
                  ({yearPhotoCount} 张照片)
                </span>
              </div>
            </div>
          </div>

          {/* Resolution */}
          <div className="border-2 border-neutral-800 bg-neutral-900 p-4">
            <h3 className="mb-3 flex items-center gap-2 font-mono text-sm font-bold uppercase tracking-wider text-neutral-400">
              <Monitor className="h-4 w-4 text-amber-500" />
              输出分辨率
            </h3>
            <div className="flex gap-2">
              {(['720p', '1080p', '1440p'] as const).map((res) => (
                <button
                  key={res}
                  onClick={() => setResolution(res)}
                  className={`flex-1 border-2 px-3 py-2 font-mono text-sm transition-all ${
                    resolution === res
                      ? 'border-amber-500 bg-amber-500/10 text-amber-500'
                      : 'border-neutral-700 text-neutral-400 hover:border-neutral-500'
                  }`}
                >
                  {res}
                </button>
              ))}
            </div>
            <p className="mt-2 font-mono text-[10px] text-neutral-600">
              {resolution === '720p' && '1280×720 · 文件较小，生成较快'}
              {resolution === '1080p' && '1920×1080 · 全高清，推荐选项'}
              {resolution === '1440p' && '2560×1440 · 2K画质，文件较大'}
            </p>
          </div>

          {/* Background Music */}
          <div className="border-2 border-neutral-800 bg-neutral-900 p-4">
            <h3 className="mb-3 flex items-center gap-2 font-mono text-sm font-bold uppercase tracking-wider text-neutral-400">
              <Music className="h-4 w-4 text-amber-500" />
              背景音乐
            </h3>

            <div className="space-y-3">
              <button
                onClick={handleSelectMusic}
                className="flex w-full items-center gap-3 border-2 border-neutral-700 px-4 py-3 font-mono text-sm text-neutral-300 transition-all hover:border-amber-500 hover:text-amber-500"
              >
                <Music className="h-4 w-4" />
                {musicName ? musicName : '选择音乐文件 (MP3/WAV/AAC...)'}
              </button>

              {musicName && (
                <div className="flex items-center justify-between">
                  <span className="truncate font-mono text-xs text-neutral-400">
                    {musicName}
                  </span>
                  <button
                    onClick={() => {
                      setMusicPath(null);
                      setMusicName(null);
                    }}
                    className="font-mono text-xs text-red-500 hover:text-red-400"
                  >
                    移除
                  </button>
                </div>
              )}

              {!musicName && (
                <p className="font-mono text-[10px] text-neutral-600">
                  不选择音乐时，将生成静音视频
                </p>
              )}
            </div>
          </div>

          {/* Output Directory */}
          <div className="border-2 border-neutral-800 bg-neutral-900 p-4">
            <h3 className="mb-3 flex items-center gap-2 font-mono text-sm font-bold uppercase tracking-wider text-neutral-400">
              <FolderOpen className="h-4 w-4 text-amber-500" />
              输出目录
            </h3>

            <button
              onClick={handleSelectOutputDir}
              className="flex w-full items-center gap-3 border-2 border-neutral-700 px-4 py-3 font-mono text-sm text-neutral-300 transition-all hover:border-amber-500 hover:text-amber-500"
            >
              <FolderOpen className="h-4 w-4" />
              {outputDir
                ? outputDir
                : '选择输出目录'}
            </button>
          </div>

          {/* Generate Button */}
          <div className="pt-2">
            <button
              onClick={handleGenerate}
              disabled={!selectedYear || !outputDir || isGenerating}
              className="flex w-full items-center justify-center gap-3 border-2 border-amber-500 bg-amber-500 px-6 py-4 font-mono text-base font-bold text-neutral-950 transition-all hover:bg-amber-400 active:translate-y-0.5 disabled:cursor-not-allowed disabled:border-neutral-700 disabled:bg-neutral-800 disabled:text-neutral-600"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  正在生成影集...
                </>
              ) : (
                <>
                  <Play className="h-5 w-5" />
                  生成 {selectedYear || '____'} 年回忆影集
                </>
              )}
            </button>

            {!selectedYear && (
              <p className="mt-2 text-center font-mono text-xs text-amber-500">
                请先选择一个年份
              </p>
            )}
            {selectedYear && !outputDir && (
              <p className="mt-2 text-center font-mono text-xs text-amber-500">
                请选择输出目录
              </p>
            )}
          </div>

          {/* Progress */}
          {isGenerating && progress && progress.step === 'slideshow' && (
            <div className="border-2 border-amber-500/30 bg-neutral-900 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-xs text-amber-500">
                  {progress.message}
                </span>
                <span className="font-mono text-xs text-neutral-400">
                  {progress.total > 0
                    ? `${Math.round((progress.current / progress.total) * 100)}%`
                    : '...'}
                </span>
              </div>
              <div className="h-2 w-full bg-neutral-800">
                <div
                  className="h-full bg-amber-500 transition-all"
                  style={{
                    width:
                      progress.total > 0
                        ? `${(progress.current / progress.total) * 100}%`
                        : '0%',
                  }}
                />
              </div>
            </div>
          )}

          {/* Result */}
          {result && !isGenerating && (
            <div
              className={`border-2 p-4 ${
                result.success
                  ? 'border-green-600 bg-green-900/20'
                  : 'border-red-600 bg-red-900/20'
              }`}
            >
              <div className="flex items-start gap-3">
                {result.success ? (
                  <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-500" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500" />
                )}
                <div className="flex-1">
                  <h4
                    className={`font-mono text-sm font-bold ${
                      result.success ? 'text-green-500' : 'text-red-500'
                    }`}
                  >
                    {result.success ? '影集生成成功！' : '影集生成失败'}
                  </h4>

                  {result.success && (
                    <div className="mt-2 space-y-1 font-mono text-xs text-neutral-400">
                      <p>
                        照片数量: {result.photoCount} 张
                      </p>
                      <p>
                        视频时长: {Math.floor(result.duration / 60)}分
                        {Math.floor(result.duration % 60)}秒
                      </p>
                      {result.outputFilePath && (
                        <p className="break-all">
                          输出路径: {result.outputFilePath}
                        </p>
                      )}
                    </div>
                  )}

                  {result.errors.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {result.errors.map((err, i) => (
                        <p
                          key={i}
                          className="font-mono text-xs text-red-400"
                        >
                          {err}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
