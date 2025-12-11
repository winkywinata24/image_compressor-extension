importScripts("/scripts/jszip.min.js");

console.log("Worker loaded");

self.onmessage = async (e) => {
  const { action, files, settings } = e.data;

  if (action === "COMPRESS_MULTI") {
    try {
      const zipBlob = await compressMultiple(files, settings);

      postMessage({
        status: "DONE",
        data: zipBlob,
      });

    } catch (err) {
      postMessage({ status: "ERROR", message: err.message });
    }
  }
};

// MULTI COMPRESS
async function compressMultiple(files, settings) {
  const zip = new JSZip();
  let processed = 0;

  for (let file of files) {
    const blob = await actuallyCompress(file, settings);

    zip.file(
      `compressed_${file.name.replace(/\.[^/.]+$/, "")}.${settings.format}`,
      blob
    );

    processed++;
    const progress = Math.round((processed / files.length) * 100);

    postMessage({ status: "PROGRESS", progress });
  }

  return await zip.generateAsync({ type: "blob" });
}

async function actuallyCompress(file, settings) {
  const { quality, size, format } = settings;

  const imageBitmap = await createImageBitmap(file);

  const { width, height } = calculateSize(imageBitmap, size);

  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(imageBitmap, 0, 0, width, height);

  const mimeType = getMimeType(format);
  const useQuality = mimeType === "image/png" ? undefined : quality / 100;

  imageBitmap.close();

  return await canvas.convertToBlob({
    type: mimeType,
    quality: useQuality,
  });
}

function calculateSize(imageBitmap, size) {
  if (size === "original")
    return { width: imageBitmap.width, height: imageBitmap.height };

  const targetHeight = Number(size);
  const ratio = imageBitmap.width / imageBitmap.height;
  const targetWidth = Math.round(targetHeight * ratio);
  return { width: targetWidth, height: targetHeight };
}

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
