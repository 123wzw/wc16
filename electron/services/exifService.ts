import ExifReader from 'exifreader';
import type { ExifData } from '../../shared/types.js';

export async function readExif(filePath: string): Promise<ExifData> {
  try {
    const tags = await ExifReader.load(filePath, { expanded: true });
    const tagsAny = tags as any;

    let dateTime: string | null = null;
    let year: number | null = null;

    if (tagsAny.exif?.DateTimeOriginal) {
      dateTime = tagsAny.exif.DateTimeOriginal.description as string;
    } else if (tagsAny.exif?.DateTime) {
      dateTime = tagsAny.exif.DateTime.description as string;
    } else if (tagsAny.ifd0?.DateTime) {
      dateTime = tagsAny.ifd0.DateTime.description as string;
    }

    if (dateTime) {
      const match = dateTime.match(/^(\d{4}):/);
      if (match) {
        year = parseInt(match[1], 10);
      }
    }

    let cameraModel: string | null = null;
    if (tagsAny.ifd0?.Model) {
      cameraModel = tagsAny.ifd0.Model.description as string;
    } else if (tagsAny.ifd0?.Make) {
      cameraModel = tagsAny.ifd0.Make.description as string;
    }

    let iso: number | null = null;
    if (tagsAny.exif?.ISOSpeedRatings) {
      iso = tagsAny.exif.ISOSpeedRatings.value as number;
    }

    let aperture: string | null = null;
    if (tagsAny.exif?.FNumber) {
      aperture = `f/${tagsAny.exif.FNumber.description}`;
    }

    let shutterSpeed: string | null = null;
    if (tagsAny.exif?.ExposureTime) {
      shutterSpeed = tagsAny.exif.ExposureTime.description as string;
    }

    let focalLength: string | null = null;
    if (tagsAny.exif?.FocalLength) {
      focalLength = tagsAny.exif.FocalLength.description as string;
    }

    return {
      year,
      dateTime,
      cameraModel,
      iso,
      aperture,
      shutterSpeed,
      focalLength,
    };
  } catch {
    return {
      year: null,
      dateTime: null,
      cameraModel: null,
      iso: null,
      aperture: null,
      shutterSpeed: null,
      focalLength: null,
    };
  }
}
