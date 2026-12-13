const CLASSES = {
  airplane: '✈️ Airplane', automobile: '🚗 Automobile', bird: '🐦 Bird',
  cat: '🐱 Cat', deer: '🦌 Deer', dog: '🐶 Dog', frog: '🐸 Frog',
  horse: '🐴 Horse', ship: '🚢 Ship', truck: '🚚 Truck'
};

const $ = (s) => document.querySelector(s);
const input = $('#input_gambar');
const dropzone = $('#dropzone');
const empty = $('#dropzone_empty');
const preview = $('#preview');
const fileName = $('#file_name');
const clearBtn = $('#clear_btn');
const submitBtn = $('#prediksi_submit');
const result = $('#hasil_prediksi');

let selectedFile = null;

function setFile(file) {
  if (!file) return;
  if (!/\.(jpe?g|png)$/i.test(file.name)) return showError('Please use a JPG or PNG image.');
  if (file.size > 5 * 1024 * 1024) return showError('File is too large (max 5 MB).');

  selectedFile = file;
  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
  empty.hidden = true;
  fileName.textContent = `${file.name} (${Math.round(file.size / 1024)} KB)`;
  clearBtn.hidden = false;
  submitBtn.disabled = false;
}

function clearFile() {
  selectedFile = null;
  input.value = '';
  preview.hidden = true;
  empty.hidden = false;
  fileName.textContent = 'No file selected';
  clearBtn.hidden = true;
  submitBtn.disabled = true;
  document.querySelectorAll('.sample').forEach(s => s.classList.remove('is-active'));
  result.innerHTML = '<p class="muted">No prediction yet. Select an image and click <strong>Classify Image</strong>.</p>';
}

function showError(msg) {
  result.innerHTML = `<div class="alert">${msg}</div>`;
}

// Event Upload & Drag-Drop
input.addEventListener('change', () => {
  document.querySelectorAll('.sample').forEach(s => s.classList.remove('is-active'));
  setFile(input.files[0]);
});
clearBtn.addEventListener('click', clearFile);

dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('is-dragover'); });
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('is-dragover');
  document.querySelectorAll('.sample').forEach(s => s.classList.remove('is-active'));
  if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]);
});

// Event Sample Gambar
document.querySelectorAll('.sample').forEach(btn => {
  btn.addEventListener('click', async () => {
    try {
      const res = await fetch(btn.dataset.src);
      const blob = await res.blob();
      document.querySelectorAll('.sample').forEach(s => s.classList.remove('is-active'));
      btn.classList.add('is-active');
      setFile(new File([blob], btn.dataset.name, { type: blob.type || 'image/jpeg' }));
    } catch {
      showError('Could not load the sample image.');
    }
  });
});

// Kirim ke Backend (/api/deteksi)
submitBtn.addEventListener('click', async () => {
  if (!selectedFile) return;

  const formData = new FormData();
  formData.append('file', selectedFile);

  submitBtn.disabled = true;
  submitBtn.textContent = 'Analyzing...';
  result.innerHTML = '<p class="muted">Analyzing image...</p>';

  try {
    const res = await fetch('/api/deteksi', { method: 'POST', body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Server error.');

    const top3List = data.top3 || [];
    const maxScore = Math.max(...top3List.map(i => Number(i.confidence)));

    const top3HTML = top3List.map(item => {
      const score = Number(item.confidence);
      const isTop = score === maxScore && score > 0;
      return `
        <div class="top3-row ${isTop ? 'is-top' : ''}">
          <span>${CLASSES[item.kelas] || item.kelas}</span>
          <div class="bar"><div class="bar-fill" style="width: ${score}%"></div></div>
          <span class="pct">${Math.round(score)}%</span>
        </div>
      `;
    }).join('');

    const conf = Math.round(Number(data.confidence));
    const label = CLASSES[data.prediksi] || data.prediksi;

    result.innerHTML = `
      <div class="result-header">
        <img src="${data.gambar_prediksi}" alt="Result">
        <div>
          <small style="color: #64748b;">Detected as</small>
          <div class="result-title">${label}</div>
          <span class="certainty-badge">Match score: ${conf}%</span>
        </div>
      </div>
      <div>${top3HTML}</div>
      ${conf < 50 ? '<div class="alert alert-warn">Not quite sure about this one. Try a clearer photo.</div>' : ''}
    `;
  } catch (err) {
    showError(err.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Classify Image';
  }
});