===================================================
CIC - Cifar-10 Image Classification (Flask)
===================================================

[Struktur Folder]
deploy-cv/
  app/
    app.py                      <- server Flask (memuat model .keras)
    model_cifar10_cnn_tf.keras  <- HASIL TRAINING (salin ke sini, lihat langkah di bawah)
    templates/index.html        <- halaman web
    static/css/style.css        <- tampilan (tanpa Bootstrap)
    static/js/app.js            <- logika upload & prediksi (tanpa jQuery)
    static/images/samples/      <- gambar contoh untuk tombol "coba contoh"
    static/images/uploads/      <- tempat gambar yang diupload pengguna
  train/
    Klasifikasi_Dataset_CIFAR_10_CNN_Final.ipynb   <- notebook training
  test images/                  <- foto uji untuk dicoba manual
  requirements.txt

[Langkah Menjalankan]
1. Install library (pakai environment yang SAMA untuk training dan Flask):
       pip install -r requirements.txt

2. Training: jalankan notebook di folder train/ sampai sel terakhir.
   Hasilnya file  model_cifar10_cnn_tf.keras  (arsitektur + weights + normalisasi dalam satu file).

3. Salin model_cifar10_cnn_tf.keras ke folder app/

4. Jalankan aplikasi:
       cd app
       python app.py
   lalu buka  http://localhost:5000

[Catatan]
- Normalisasi piksel dilakukan oleh layer Rescaling di dalam model, jadi app.py mengirim piksel 0-255 apa adanya.
- Jika file model belum ada, app.py menampilkan pesan error yang menjelaskan langkahnya.
- Gambar yang diupload tersimpan di app/static/images/uploads/ (hapus berkala jika sudah menumpuk).
- Tampilan mengikuti mode terang/gelap pada sistem operasi pengguna.
