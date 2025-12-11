console.log("Worker loaded");

self.onmessage = async (e) => {
  const { action, file, settings } = e.data;

  if (action === "COMPRESS") {
    try {
      console.log("Worker: Receive compression request");

      const resultBlob = await compressImage(file, settings);

      postMessage({
        status: "DONE",
        data: resultBlob,
      });
    } catch (err) {
      console.error("Worker compression error:", err);

      postMessage({
        status: "ERROR",
        message: err.message,
      });
    }
  }
};

async function compressImage(file, settings) {
  return new Promise(async (resolve, reject) => {
    try {
      // contoh proses progress palsu (isi sesuai kebutuhan real)
      for (let i = 1; i <= 100; i++) {
        await new Promise(r => setTimeout(r, 10));

        // KIRIM PROGRESS KE MAIN THREAD
        postMessage({
          status: "PROGRESS",
          progress: i
        });
      }

      const blob = await actuallyCompress(file, settings);
      resolve(blob);

    } catch (err) {
      reject(err);
    }
  });
}

async function actuallyCompress(file, settings) {
  const { quality, size, format } = settings;

  const imageBitmap = await createImageBitmap(file);

  // Hitung ukuran
  const { width, height } = calculateSize(imageBitmap, size);

  // Buat canvas
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d");

  ctx.drawImage(imageBitmap, 0, 0, width, height);

  // Tentukan MIME Type
  const mimeType = getMimeType(format);

  // Sesuaikan quality untuk PNG
  const useQuality = mimeType === "image/png" ? undefined : quality / 100;

  imageBitmap.close();

  // Convert ke Blob
  return await canvas.convertToBlob({
    type: mimeType,
    quality: useQuality,
  });
}

// Resize berdasarkan target height
function calculateSize(imageBitmap, size) {
  if (size === "original") {
    return { width: imageBitmap.width, height: imageBitmap.height };
  }

  const targetHeight = Number(size);
  const ratio = imageBitmap.width / imageBitmap.height;
  const targetWidth = Math.round(targetHeight * ratio);

  return { width: targetWidth, height: targetHeight };
}

// Mapping format → MIME type
function getMimeType(format) {
  switch (format) {
    case "jpeg":
    case "jpg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "avif":
      return "image/avif";
    default:
      return "image/jpeg";
  }
}
