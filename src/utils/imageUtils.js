/**
 * compressImageToBase64
 * 
 * Compresses an image File/Blob using Canvas API and returns a base64 data URL.
 * - Resizes to max 800px on the longer side (keeps aspect ratio)
 * - JPEG quality 0.75 → typically 30–120 KB, well within Firestore's 1MB limit
 * - No external services, no API keys, completely free
 *
 * @param {File} file - The image file from <input type="file">
 * @param {number} maxDim - Maximum width/height in pixels (default 800)
 * @param {number} quality - JPEG quality 0-1 (default 0.75)
 * @returns {Promise<string>} base64 data URL string e.g. "data:image/jpeg;base64,..."
 */
export function compressImageToBase64(file, maxDim = 800, quality = 0.75) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const objectUrl = URL.createObjectURL(file);

        img.onload = () => {
            URL.revokeObjectURL(objectUrl);

            // Calculate new dimensions, maintaining aspect ratio
            let { width, height } = img;
            if (width > height && width > maxDim) {
                height = Math.round((height / width) * maxDim);
                width = maxDim;
            } else if (height > width && height > maxDim) {
                width = Math.round((width / height) * maxDim);
                height = maxDim;
            } else if (width > maxDim) {
                height = Math.round((height / width) * maxDim);
                width = maxDim;
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            const base64 = canvas.toDataURL('image/jpeg', quality);
            resolve(base64);
        };

        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('Failed to load image for compression.'));
        };

        img.src = objectUrl;
    });
}
