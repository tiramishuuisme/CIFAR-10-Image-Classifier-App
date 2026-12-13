# =[Modules dan Packages]========================

import os
import uuid

import numpy as np
from flask import Flask, render_template, request, jsonify
from werkzeug.utils import secure_filename
from PIL import Image, ImageOps, UnidentifiedImageError
from tensorflow.keras.models import load_model

# =[Variabel Global]=============================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

app = Flask(__name__, static_url_path='/static')

app.config['MAX_CONTENT_LENGTH'] = 5 * 1024 * 1024          # maks. 5 MB
app.config['UPLOAD_EXTENSIONS']  = ['.jpg', '.jpeg', '.png']
app.config['UPLOAD_PATH']        = os.path.join(BASE_DIR, 'static', 'images', 'uploads')

# Model hasil training dari notebook (arsitektur + weights + normalisasi sudah ada di dalam file)
MODEL_PATH  = os.environ.get('MODEL_PATH', os.path.join(BASE_DIR, 'model_cifar10_cnn_tf.keras'))
IMAGE_SIZE  = (32, 32)
CENTER_CROP = True      # potong bagian tengah menjadi persegi sebelum resize (gambar tidak gepeng)

NUM_CLASSES = 10
cifar10_classes = ["airplane", "automobile", "bird", "cat", "deer",
                   "dog", "frog", "horse", "ship", "truck"]

os.makedirs(app.config['UPLOAD_PATH'], exist_ok=True)

# Load model satu kali saat aplikasi dijalankan (compile=False karena hanya untuk prediksi)
if not os.path.exists(MODEL_PATH):
    raise SystemExit(
        "\n[ERROR] Model file not found: " + MODEL_PATH +
        "\nRun the notebook in the 'train/' folder up to the last cell, then copy"
        "\n'model_cifar10_cnn_tf.keras' into the 'app/' folder.\n"
    )

model = load_model(MODEL_PATH, compile=False)
print("Model dimuat dari:", MODEL_PATH)

# =[Fungsi Bantu]================================

def preprocess_image(path):
    """Gambar -> array (1, 32, 32, 3) nilai piksel 0-255.
    Normalisasi (/255) dilakukan oleh layer Rescaling di dalam model, jadi TIDAK perlu dilakukan lagi di sini."""
    img = Image.open(path)
    img = ImageOps.exif_transpose(img)      # perbaiki orientasi foto dari HP
    img = img.convert('RGB')                # hindari error pada PNG/RGBA atau grayscale

    if CENTER_CROP:
        w, h = img.size
        s = min(w, h)
        left, top = (w - s) // 2, (h - s) // 2
        img = img.crop((left, top, left + s, top + s))

    img = img.resize(IMAGE_SIZE, Image.LANCZOS)
    return np.asarray(img, dtype='float32')[np.newaxis, ...]

# =[Routing]=====================================

# [Routing untuk Halaman Utama atau Home]
@app.route("/")
def beranda():
    return render_template('index.html')

# [Routing untuk API]
@app.route("/api/deteksi", methods=['POST'])
def apiDeteksi():
    # Periksa apakah ada file pada request
    if 'file' not in request.files:
        return jsonify({"error": "No file found in the request"}), 400

    uploaded_file = request.files['file']
    filename      = secure_filename(uploaded_file.filename)

    # Tidak ada file yang dipilih / ekstensi tidak sesuai -> hasil default (none)
    file_ext = os.path.splitext(filename)[1].lower()
    if filename == '' or file_ext not in app.config['UPLOAD_EXTENSIONS']:
        return jsonify({"prediksi": "(none)", "gambar_prediksi": "(none)"})

    # Simpan dengan nama unik agar tidak saling menimpa
    saved_name = uuid.uuid4().hex + file_ext
    saved_path = os.path.join(app.config['UPLOAD_PATH'], saved_name)
    uploaded_file.save(saved_path)

    # Pra-pemrosesan dan prediksi
    try:
        x = preprocess_image(saved_path)
    except (UnidentifiedImageError, OSError):
        os.remove(saved_path)
        return jsonify({"error": "The file is not a valid image"}), 400

    probas = model(x, training=False).numpy()[0]
    top3   = np.argsort(probas)[::-1][:3]

    return jsonify({
        "prediksi"        : cifar10_classes[int(top3[0])],
        "confidence"      : round(float(probas[top3[0]]) * 100, 1),
        "top3"            : [{"kelas": cifar10_classes[int(i)], "confidence": round(float(probas[i]) * 100, 1)} for i in top3],
        "gambar_prediksi" : '/static/images/uploads/' + saved_name
    })

@app.errorhandler(413)
def file_terlalu_besar(e):
    return jsonify({"error": "The file is too large (max. 5 MB)"}), 413

# =[Main]========================================

if __name__ == '__main__':
    # use_reloader=False agar model TensorFlow tidak dimuat dua kali
    app.run(host="localhost", port=5000, debug=True, use_reloader=False)
