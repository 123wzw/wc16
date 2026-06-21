import sharp from 'sharp';
function dct2(pixels, N) {
    const result = [];
    const pi = Math.PI;
    for (let u = 0; u < N; u++) {
        result[u] = [];
        for (let v = 0; v < N; v++) {
            let sum = 0;
            for (let x = 0; x < N; x++) {
                for (let y = 0; y < N; y++) {
                    sum += pixels[x][y] * Math.cos((2 * x + 1) * u * pi / (2 * N)) * Math.cos((2 * y + 1) * v * pi / (2 * N));
                }
            }
            let cu = u === 0 ? 1 / Math.sqrt(2) : 1;
            let cv = v === 0 ? 1 / Math.sqrt(2) : 1;
            result[u][v] = 0.25 * cu * cv * sum;
        }
    }
    return result;
}
function get8x8DCT(pixels) {
    const N = 32;
    const dct = dct2(pixels, N);
    const result = [];
    for (let u = 0; u < 8; u++) {
        for (let v = 0; v < 8; v++) {
            result.push(dct[u][v]);
        }
    }
    return result;
}
function hammingDistance(hash1, hash2) {
    let distance = 0;
    for (let i = 0; i < hash1.length; i++) {
        if (hash1[i] !== hash2[i]) {
            distance++;
        }
    }
    return distance;
}
export function calculateSimilarity(hash1, hash2) {
    const distance = hammingDistance(hash1, hash2);
    const similarity = Math.max(0, Math.min(100, ((64 - distance) / 64) * 100));
    return { distance, similarity };
}
export async function calculatePHash(filePath) {
    try {
        const { data } = await sharp(filePath)
            .resize(32, 32, { fit: 'cover', kernel: 'lanczos3' })
            .grayscale()
            .raw()
            .toBuffer({ resolveWithObject: true });
        const pixels = [];
        for (let i = 0; i < 32; i++) {
            pixels[i] = [];
            for (let j = 0; j < 32; j++) {
                pixels[i][j] = data[i * 32 + j];
            }
        }
        const dct8x8 = get8x8DCT(pixels);
        const meanWithoutFirst = dct8x8.slice(1).reduce((a, b) => a + b, 0) / 63;
        let hash = '';
        for (let i = 0; i < 64; i++) {
            hash += dct8x8[i] > meanWithoutFirst ? '1' : '0';
        }
        return hash;
    }
    catch (error) {
        console.error('PHash calculation error:', error);
        return '0'.repeat(64);
    }
}
export async function generateThumbnail(filePath, size = 150) {
    try {
        const buffer = await sharp(filePath)
            .resize(size, size, { fit: 'cover', kernel: 'lanczos3' })
            .jpeg({ quality: 80 })
            .toBuffer();
        return `data:image/jpeg;base64,${buffer.toString('base64')}`;
    }
    catch (error) {
        console.error('Thumbnail generation error:', error);
        return '';
    }
}
