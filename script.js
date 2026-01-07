const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const bpmDisplay = document.getElementById("bpm");

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

// ---- Drag & Drop ----
dropZone.addEventListener("click", () => fileInput.click());

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", () =>
  dropZone.classList.remove("dragover")
);

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("dragover");
  handleFile(e.dataTransfer.files[0]);
});

fileInput.addEventListener("change", (e) => handleFile(e.target.files[0]));

// ---- Audio Processing ----
function handleFile(file) {
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async () => {
    const buffer = await audioCtx.decodeAudioData(reader.result);
    analyzeBPM(buffer);
  };
  reader.readAsArrayBuffer(file);
}

function analyzeBPM(buffer) {
  const channelData = buffer.getChannelData(0);
  const sampleRate = buffer.sampleRate;

  const blockSize = 1024;
  const energies = [];

  // 1️⃣ Energy calculation
  for (let i = 0; i < channelData.length; i += blockSize) {
    let sum = 0;
    for (let j = 0; j < blockSize; j++) {
      sum += channelData[i + j] ** 2 || 0;
    }
    energies.push(sum);
  }

  // 2️⃣ Beat detection (adaptive threshold)
  const threshold =
    (energies.reduce((a, b) => a + b, 0) / energies.length) * 1.5;

  const beats = [];
  energies.forEach((energy, i) => {
    if (energy > threshold) beats.push(i);
  });

  // 3️⃣ Interval analysis
  const intervals = [];
  for (let i = 1; i < beats.length; i++) {
    const timeDiff = ((beats[i] - beats[i - 1]) * blockSize) / sampleRate;
    intervals.push(timeDiff);
  }

  // 4️⃣ BPM averaging
  const bpms = intervals
    .map((interval) => 60 / interval)
    .filter((bpm) => bpm > 60 && bpm < 200);

  const avgBPM = bpms.reduce((a, b) => a + b, 0) / bpms.length;

  bpmDisplay.textContent = Math.round(avgBPM);
}
