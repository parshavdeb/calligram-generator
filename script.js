const imageInput = document.getElementById("imageInput");
const textInput = document.getElementById("textInput");
const colsInput = document.getElementById("colsInput");
const contrastInput = document.getElementById("contrastInput");
const thresholdInput = document.getElementById("thresholdInput");
const invertInput = document.getElementById("invertInput");
const generateBtn = document.getElementById("generateBtn");
const downloadBtn = document.getElementById("downloadBtn");
const outputEl = document.getElementById("output");
const canvas = document.getElementById("workCanvas");
const ctx = canvas.getContext("2d", { willReadFrequently: true });

let loadedImage = null;
let generatedText = "";

function normalizeText(input) {
  const compact = input.replace(/\s+/g, " ").trim();
  return compact || "CALLIGRAM ";
}

function buildCalligram(img, text, cols, threshold, contrast, invert) {
  const ratio = img.height / img.width;
  const rows = Math.max(10, Math.round(cols * ratio * 0.55));

  canvas.width = cols;
  canvas.height = rows;

  ctx.filter = `contrast(${contrast})`;
  ctx.drawImage(img, 0, 0, cols, rows);
  ctx.filter = "none";

  const pixels = ctx.getImageData(0, 0, cols, rows).data;
  const chars = normalizeText(text);
  let index = 0;
  const lines = [];

  for (let y = 0; y < rows; y += 1) {
    let line = "";

    for (let x = 0; x < cols; x += 1) {
      const i = (y * cols + x) * 4;
      const gray = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
      const inside = invert ? gray > threshold : gray < threshold;

      if (!inside) {
        line += " ";
        continue;
      }

      const ch = chars[index % chars.length];
      line += ch;
      index += 1;
    }

    lines.push(line.replace(/\s+$/g, ""));
  }

  return lines.join("\n");
}

function readImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Unable to load image."));
    };
    img.src = url;
  });
}

imageInput.addEventListener("change", async (event) => {
  const [file] = event.target.files || [];
  if (!file) {
    loadedImage = null;
    return;
  }

  try {
    loadedImage = await readImageFile(file);
    outputEl.textContent = "Image loaded. Click Generate Calligram.";
  } catch (error) {
    loadedImage = null;
    outputEl.textContent = error.message;
  }
});

generateBtn.addEventListener("click", () => {
  if (!loadedImage) {
    outputEl.textContent = "Please upload an image first.";
    return;
  }

  const text = textInput.value;
  const cols = Number(colsInput.value) || 120;
  const threshold = Number(thresholdInput.value);
  const contrast = Number(contrastInput.value);
  const invert = invertInput.checked;

  generatedText = buildCalligram(loadedImage, text, cols, threshold, contrast, invert);
  outputEl.textContent = generatedText || "No visible shape at current settings.";
  downloadBtn.disabled = !generatedText;
});

downloadBtn.addEventListener("click", () => {
  if (!generatedText) {
    return;
  }

  const blob = new Blob([generatedText], { type: "text/plain;charset=utf-8" });
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = "calligram.txt";
  a.click();
  URL.revokeObjectURL(href);
});
