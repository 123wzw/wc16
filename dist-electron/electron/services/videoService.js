import ffmpeg from 'fluent-ffmpeg';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import sharp from 'sharp';
let ffmpegPath = null;
try {
    const ffmpegInstaller = await import('@ffmpeg-installer/ffmpeg');
    ffmpegPath = ffmpegInstaller.path;
    ffmpeg.setFfmpegPath(ffmpegPath);
    console.log('[videoService] ffmpeg path:', ffmpegPath);
}
catch {
    console.warn('[videoService] @ffmpeg-installer/ffmpeg not available, using system ffmpeg');
}
const RESOLUTION_MAP = {
    '720p': { width: 1280, height: 720 },
    '1080p': { width: 1920, height: 1080 },
    '1440p': { width: 2560, height: 1440 },
};
function sortPhotosByDate(photos) {
    return [...photos].sort((a, b) => {
        if (a.dateTime && b.dateTime) {
            return a.dateTime.localeCompare(b.dateTime);
        }
        if (a.dateTime)
            return -1;
        if (b.dateTime)
            return 1;
        return a.fileName.localeCompare(b.fileName);
    });
}
async function resizePhotoToFrame(inputPath, outputPath, targetWidth, targetHeight) {
    const buffer = await sharp(inputPath)
        .resize(targetWidth, targetHeight, {
        fit: 'cover',
        position: 'center',
        kernel: 'lanczos3',
    })
        .jpeg({ quality: 95 })
        .toBuffer();
    await fs.promises.writeFile(outputPath, buffer);
}
async function generateSilentAudio(outputPath, durationSeconds) {
    return new Promise((resolve, reject) => {
        ffmpeg()
            .input(`anullsrc=channel_layout=stereo:sample_rate=44100`)
            .inputFormat('lavfi')
            .duration(durationSeconds)
            .audioCodec('aac')
            .audioBitrate('128k')
            .save(outputPath)
            .on('end', () => resolve())
            .on('error', (err) => reject(err));
    });
}
async function getAudioDuration(filePath) {
    return new Promise((resolve, reject) => {
        ffmpeg.ffprobe(filePath, (err, data) => {
            if (err) {
                reject(err);
                return;
            }
            const duration = data.format.duration ?? 0;
            resolve(duration);
        });
    });
}
export async function generateSlideshow(photos, year, config, outputDir, onProgress) {
    const errors = [];
    const tempDir = path.join(os.tmpdir(), `photo-slideshow-${Date.now()}`);
    try {
        await fs.promises.mkdir(tempDir, { recursive: true });
        const yearPhotos = photos.filter((p) => p.year === year);
        if (yearPhotos.length === 0) {
            return {
                success: false,
                outputFilePath: null,
                photoCount: 0,
                duration: 0,
                errors: ['该年份没有照片'],
            };
        }
        const sortedPhotos = sortPhotosByDate(yearPhotos);
        const res = RESOLUTION_MAP[config.resolution] || RESOLUTION_MAP['1080p'];
        const photoDuration = config.secondsPerPhoto;
        const fadeDuration = config.fadeDuration;
        const effectiveDuration = photoDuration + fadeDuration;
        const totalDuration = effectiveDuration * sortedPhotos.length;
        onProgress({
            stage: 'preparing',
            current: 0,
            total: sortedPhotos.length,
            message: `正在准备 ${sortedPhotos.length} 张照片...`,
        });
        const resizedPaths = [];
        for (let i = 0; i < sortedPhotos.length; i++) {
            const photo = sortedPhotos[i];
            const resizedPath = path.join(tempDir, `frame_${String(i).padStart(5, '0')}.jpg`);
            onProgress({
                stage: 'resizing',
                current: i + 1,
                total: sortedPhotos.length,
                message: `正在缩放: ${photo.fileName}`,
            });
            try {
                await resizePhotoToFrame(photo.filePath, resizedPath, res.width, res.height);
                resizedPaths.push(resizedPath);
            }
            catch (resizeErr) {
                console.warn(`[videoService] Failed to resize ${photo.fileName}:`, resizeErr.message);
                errors.push(`缩放失败: ${photo.fileName}`);
            }
        }
        if (resizedPaths.length === 0) {
            return {
                success: false,
                outputFilePath: null,
                photoCount: 0,
                duration: 0,
                errors: ['所有照片缩放均失败'],
            };
        }
        onProgress({
            stage: 'composing',
            current: 0,
            total: resizedPaths.length,
            message: '正在合成视频...',
        });
        const outputFileName = config.outputFileName || `${year}_回忆影集.mp4`;
        const outputPath = path.join(outputDir, outputFileName);
        const concatListPath = path.join(tempDir, 'concat.txt');
        const segmentDir = path.join(tempDir, 'segments');
        await fs.promises.mkdir(segmentDir, { recursive: true });
        const segmentPaths = [];
        for (let i = 0; i < resizedPaths.length; i++) {
            const segmentPath = path.join(segmentDir, `seg_${String(i).padStart(5, '0')}.ts`);
            const imgPath = resizedPaths[i].replace(/\\/g, '/');
            const fadeOutStart = Math.max(0, photoDuration - fadeDuration);
            await new Promise((resolve, reject) => {
                const cmd = ffmpeg()
                    .input(imgPath)
                    .inputOptions([
                    '-loop', '1',
                    '-t', String(photoDuration),
                ])
                    .videoCodec('libx264')
                    .outputOptions([
                    '-pix_fmt', 'yuv420p',
                    '-vf', `scale=${res.width}:${res.height},fade=t=in:st=0:d=${fadeDuration},fade=t=out:st=${fadeOutStart}:d=${fadeDuration}`,
                    '-r', '30',
                    '-preset', 'fast',
                    '-crf', '23',
                ])
                    .noAudio()
                    .format('mpegts')
                    .save(segmentPath);
                cmd.on('end', () => {
                    segmentPaths.push(segmentPath);
                    onProgress({
                        stage: 'composing',
                        current: i + 1,
                        total: resizedPaths.length,
                        message: `正在合成片段: ${i + 1}/${resizedPaths.length}`,
                    });
                    resolve();
                });
                cmd.on('error', (err) => {
                    console.warn(`[videoService] Segment ${i} failed:`, err.message);
                    errors.push(`片段合成失败: 帧${i}`);
                    resolve();
                });
            });
        }
        const validSegments = segmentPaths.filter((p) => {
            try {
                return fs.statSync(p).size > 0;
            }
            catch {
                return false;
            }
        });
        if (validSegments.length === 0) {
            return {
                success: false,
                outputFilePath: null,
                photoCount: sortedPhotos.length,
                duration: 0,
                errors: ['视频片段合成全部失败', ...errors],
            };
        }
        const concatContent = validSegments.map((p) => `'${p.replace(/\\/g, '/')}'`).join('|');
        const concatOutputPath = path.join(tempDir, 'concat_output.mp4');
        await new Promise((resolve, reject) => {
            ffmpeg()
                .input(`concat:${concatContent}`)
                .inputFormat('mpegts')
                .videoCodec('libx264')
                .outputOptions([
                '-pix_fmt', 'yuv420p',
                '-preset', 'fast',
                '-crf', '23',
            ])
                .noAudio()
                .save(concatOutputPath)
                .on('end', () => resolve())
                .on('error', (err) => reject(err));
        });
        onProgress({
            stage: 'finalizing',
            current: resizedPaths.length,
            total: resizedPaths.length,
            message: '正在添加背景音乐...',
        });
        let finalDuration = totalDuration;
        if (config.musicFilePath) {
            try {
                finalDuration = await getAudioDuration(concatOutputPath);
                const musicPath = config.musicFilePath;
                await new Promise((resolve, reject) => {
                    const cmd = ffmpeg()
                        .input(concatOutputPath)
                        .input(musicPath)
                        .outputOptions([
                        '-c:v', 'copy',
                        '-c:a', 'aac',
                        '-b:a', '192k',
                        '-shortest',
                        '-map', '0:v:0',
                        '-map', '1:a:0',
                    ])
                        .save(outputPath)
                        .on('end', () => resolve())
                        .on('error', (err) => reject(err));
                });
            }
            catch (audioErr) {
                console.warn('[videoService] Audio merge failed, saving without audio:', audioErr.message);
                errors.push(`背景音乐添加失败: ${audioErr.message}`);
                await fs.promises.copyFile(concatOutputPath, outputPath);
            }
        }
        else {
            const silentAudioPath = path.join(tempDir, 'silent.aac');
            await generateSilentAudio(silentAudioPath, finalDuration);
            await new Promise((resolve, reject) => {
                ffmpeg()
                    .input(concatOutputPath)
                    .input(silentAudioPath)
                    .outputOptions([
                    '-c:v', 'copy',
                    '-c:a', 'aac',
                    '-b:a', '128k',
                    '-shortest',
                    '-map', '0:v:0',
                    '-map', '1:a:0',
                ])
                    .save(outputPath)
                    .on('end', () => resolve())
                    .on('error', (err) => reject(err));
            });
        }
        try {
            await fs.promises.rm(tempDir, { recursive: true, force: true });
        }
        catch {
            console.warn('[videoService] Failed to cleanup temp dir:', tempDir);
        }
        return {
            success: true,
            outputFilePath: outputPath,
            photoCount: sortedPhotos.length,
            duration: finalDuration,
            errors,
        };
    }
    catch (error) {
        console.error('[videoService] Fatal error:', error);
        try {
            await fs.promises.rm(tempDir, { recursive: true, force: true });
        }
        catch { }
        return {
            success: false,
            outputFilePath: null,
            photoCount: 0,
            duration: 0,
            errors: [error.message, ...errors],
        };
    }
}
export function getFfmpegPath() {
    return ffmpegPath;
}
