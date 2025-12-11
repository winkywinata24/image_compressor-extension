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

let selectedFile = null;
let worker = null;
let compressedBlob = null;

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

  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith("image/")) {
    imageName.textContent = file.name;
    handleFileSelect(file);
  }
});

// Select file
selectBtn.addEventListener("click", () => {
  fileInput.click();
});

fileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) {
    imageName.textContent = file.name;
    handleFileSelect(file);
  }
});

// Save selected file
function handleFileSelect(file) {
  console.log("File selected:", file.name);
  selectedFile = file;
  compressedBlob = null;
  downloadBtn.disabled = true;
}

// Initialize worker
function initWorker() {
  worker = new Worker("/scripts/worker.js");

  worker.onmessage = (e) => {
    const { status, progress, data, message } = e.data;

    if (status === "PROGRESS") {
      updateDownloadButton(progress);
    }

    if (status === "DONE") {
      compressedBlob = data;
      updateDownloadButton(100);

      downloadBtn.disabled = false;
      processBtn.disabled = false;
    }

    if (status === "ERROR") {
      console.error(message);
    }
  };
}

initWorker();

// Process button
processBtn.addEventListener("click", () => {
  if (!selectedFile) {
    alert("Please select an image first!");
    return;
  }

  processBtn.disabled = true;
  downloadBtn.disabled = true;

  const settings = {
    quality: Number(qualityRange.value),
    size: sizeSelect.value,
    format: formatSelect.value,
  };

  console.log("Send to worker:", settings);

  worker.postMessage({
    action: "COMPRESS",
    file: selectedFile,
    settings,
  });
});

function updateDownloadButton(progress) {
  bar.style.width = progress + "%";

  const label = document.querySelector("#download-btn .text");

  if (!label) return; // biar aman

  if (progress < 100) {
    label.innerText = `Processing ${progress}%...`;
  } else {
    label.innerText = "Download Ready";
  }
}

// Download button
downloadBtn.addEventListener("click", () => {
  if (!compressedBlob) return;

  const url = URL.createObjectURL(compressedBlob);
  const a = document.createElement("a");

  a.href = url;
  a.download = `compressed-image.${formatSelect.value}`;
  a.click();

  URL.revokeObjectURL(url);
});
