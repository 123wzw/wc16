import ExifReader from 'exifreader';
export async function readExif(filePath) {
    try {
        const tags = await ExifReader.load(filePath, { expanded: true });
        let dateTime = null;
        let year = null;
        if (tags.exif?.DateTimeOriginal) {
            dateTime = tags.exif.DateTimeOriginal.description;
        }
        else if (tags.exif?.DateTime) {
            dateTime = tags.exif.DateTime.description;
        }
        else if (tags.ifd0?.DateTime) {
            dateTime = tags.ifd0.DateTime.description;
        }
        if (dateTime) {
            const match = dateTime.match(/^(\d{4}):/);
            if (match) {
                year = parseInt(match[1], 10);
            }
        }
        let cameraModel = null;
        if (tags.ifd0?.Model) {
            cameraModel = tags.ifd0.Model.description;
        }
        else if (tags.ifd0?.Make) {
            cameraModel = tags.ifd0.Make.description;
        }
        let iso = null;
        if (tags.exif?.ISOSpeedRatings) {
            iso = tags.exif.ISOSpeedRatings.value;
        }
        let aperture = null;
        if (tags.exif?.FNumber) {
            aperture = `f/${tags.exif.FNumber.description}`;
        }
        let shutterSpeed = null;
        if (tags.exif?.ExposureTime) {
            shutterSpeed = tags.exif.ExposureTime.description;
        }
        let focalLength = null;
        if (tags.exif?.FocalLength) {
            focalLength = tags.exif.FocalLength.description;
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
