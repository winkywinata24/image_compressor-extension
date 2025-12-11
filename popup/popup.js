const dropZone = document.getElementById("drop-zone");
const selectBtn = document.getElementById("select-btn");
const fileInput = document.getElementById("file-input");
const processBtn = document.getElementById("process-btn");
const downloadBtn = document.getElementById("download-btn");
const qualityRange = document.getElementById("quality");
const sizeSelect = document.getElementById("size");
const formatSelect = document.getElementById("format");
const bar = document.getElementById("progressBar");
const imageName = document.querySelector(".max-info");

let selectedFiles = [];
let worker = null;
let zipBlob = null;

downloadBtn.disabled = true;

// Drag & Drop
dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("drag-over");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("drag-over");
});

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("drag-over");

  const files = [...e.dataTransfer.files].filter((f) =>
    f.type.startsWith("image/")
  );

  if (files.length > 0) {
    selectedFiles = files;
    imageName.textContent = `${files.length} images selected`;
    zipBlob = null;
    downloadBtn.disabled = true;
  }
});

// Select file
selectBtn.addEventListener("click", () => {
  fileInput.click();
});

fileInput.addEventListener("change", (e) => {
  const files = [...e.target.files].filter((f) => f.type.startsWith("image/"));

  if (files.length > 0) {
    selectedFiles = files;
    imageName.textContent = `${files.length} images selected`;
    zipBlob = null;
    downloadBtn.disabled = true;
  }
});

// Init Worker
function initWorker() {
  worker = new Worker("/scripts/worker.js");

  worker.onmessage = (e) => {
    const { status, progress, data } = e.data;

    if (status === "PROGRESS") {
      updateDownloadButton(progress);
    }

    if (status === "DONE") {
      zipBlob = data;
      updateDownloadButton(100);
      downloadBtn.disabled = false;
      processBtn.disabled = false;
    }
  };
}

initWorker();

// Process button
processBtn.addEventListener("click", () => {
  if (selectedFiles.length === 0) {
    alert("Please select images first!");
    return;
  }

  processBtn.disabled = true;
  downloadBtn.disabled = true;

  const settings = {
    quality: Number(qualityRange.value),
    size: sizeSelect.value,
    format: formatSelect.value,
  };

  worker.postMessage({
    action: "COMPRESS_MULTI",
    files: selectedFiles,
    settings,
  });
});

function updateDownloadButton(progress) {
  bar.style.width = progress + "%";

  const label = document.querySelector("#download-btn .text");
  if (!label) return;

  if (progress < 100) {
    label.innerText = `Processing ${progress}%...`;
  } else {
    label.innerText = "Download ZIP";
  }
}

// Download button
downloadBtn.addEventListener("click", () => {
  if (!zipBlob) return;

  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement("a");

  a.href = url;
  a.download = `compressed-images.zip`;
  a.click();

  URL.revokeObjectURL(url);
});
