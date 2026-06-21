import ExifReader from 'exifreader';
export async function readExif(filePath) {
    try {
        const tags = await ExifReader.load(filePath, { expanded: true });
        const tagsAny = tags;
        let dateTime = null;
        let year = null;
        if (tagsAny.exif?.DateTimeOriginal) {
            dateTime = tagsAny.exif.DateTimeOriginal.description;
        }
        else if (tagsAny.exif?.DateTime) {
            dateTime = tagsAny.exif.DateTime.description;
        }
        else if (tagsAny.ifd0?.DateTime) {
            dateTime = tagsAny.ifd0.DateTime.description;
        }
        if (dateTime) {
            const match = dateTime.match(/^(\d{4}):/);
            if (match) {
                year = parseInt(match[1], 10);
            }
        }
        let cameraModel = null;
        if (tagsAny.ifd0?.Model) {
            cameraModel = tagsAny.ifd0.Model.description;
        }
        else if (tagsAny.ifd0?.Make) {
            cameraModel = tagsAny.ifd0.Make.description;
        }
        let iso = null;
        if (tagsAny.exif?.ISOSpeedRatings) {
            iso = tagsAny.exif.ISOSpeedRatings.value;
        }
        let aperture = null;
        if (tagsAny.exif?.FNumber) {
            aperture = `f/${tagsAny.exif.FNumber.description}`;
        }
        let shutterSpeed = null;
        if (tagsAny.exif?.ExposureTime) {
            shutterSpeed = tagsAny.exif.ExposureTime.description;
        }
        let focalLength = null;
        if (tagsAny.exif?.FocalLength) {
            focalLength = tagsAny.exif.FocalLength.description;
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
    }
    catch {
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
