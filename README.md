# FaceShape — Smart Eyewear Recommendation & Virtual Try-On

Aplikasi web **Flask (Python)** + **React, Vite & Tailwind CSS** untuk mengenali **5 bentuk wajah** (`Heart`, `Oblong`, `Oval`, `Round`, `Square`) secara real-time melalui kamera, memberikan rekomendasi model frame kacamata personal, dan mencoba kacamata secara virtual (*Virtual Try-On*).

Di balik antarmuka optik yang ramah pengguna, backend menggunakan **MediaPipe FaceLandmarker (468 titik)** dan model produksi **SVM RBF (`E17`, 13 fitur geometris hibrida)** dengan paritas ekstraksi 100% terhadap pipeline training.

---

## Tech Stack

| Layer | Teknologi |
| :--- | :--- |
| **Frontend (SPA)** | React 19, Vite 6, Tailwind CSS 4, React Router 7, Lucide Icons |
| **Backend & API** | Python 3.10, Flask 3, Jinja2 *(fallback legacy)* |
| **Computer Vision & ML** | MediaPipe FaceLandmarker (`0.10.35`), OpenCV, scikit-learn (`1.6.1`), NumPy, Pandas, Joblib |

---

## Fitur Utama

1. **Panduan Kualitas Wajah Real-Time (`/api/quality`)**
   - Memeriksa kondisi foto secara langsung sebelum pengambilan gambar agar hasil analisis stabil dan akurat:
     - Ukuran wajah (`FaceLength >= 90 px`)
     - Arah wajah / pose frontal (`Yaw Asymmetry <= 1.45`)
     - Posisi wajah di tengah bingkai oval (horizontal & vertikal)
     - Jarak kamera (`face_height_ratio <= 0.82`)
     - Pencahayaan area wajah (`brightness >= 65`)
     - Indikator kemiringan kepala (`|Roll| <= 12°`)
2. **Auto Capture Cerdas (`Tahan, jangan bergerak...`)**
   - Saat seluruh syarat kualitas terpenuhi (`ready = true`), bingkai oval berubah hijau dan indikator **`Tahan, jangan bergerak...`** aktif selama `2.5` detik stabil (dapat dimatikan lewat toggle **Auto Capture** untuk mode manual).
   - Otomatis batal/reset jika posisi wajah bergerak keluar syarat.
   - Begitu foto bersih terambil, sistem **otomatis menjalankan analisis `E17`** dan langsung membuka **Virtual Try-On Studio** dengan frame rekomendasi pertama terpasang.
3. **Analisis Bentuk Wajah `E17 SVM` (`/api/analyze`)**
   - Menggunakan `models/E17_SVM_model.joblib` (`StandardScaler` + `SVC(kernel='rbf', C=50, gamma=0.02, class_weight='balanced')`).
   - Mengekstrak **13 fitur geometris hibrida `E17`** (bebas *train-test skew*) dan menampilkan tingkat kecocokan 5 bentuk wajah.
4. **Virtual Try-On Kacamata (3 Mode)**
   - **Live Try-On Halus (`/deteksi`):** Mencoba 9 model frame secara langsung saat kamera menyala dengan interpolasi `requestAnimationFrame` (`lerpAnchors`). Overlay hanya digambar pada `<canvas>` visual (cermin `scaleX(-1)`) dan **tidak pernah ikut ter-capture** ke foto yang dikirim ke backend.
   - **Post-Capture Try-On Studio (`/deteksi`):** Otomatis memasang frame rekomendasi #1 setelah analisis selesai, dilengkapi pemilih 9 frame (badge **Rekomendasi**), tombol **Bandingkan Asli** (tanpa vs dengan frame), slider **Ukuran Frame (`80%–130%`)** dan **Posisi Atas/Bawah (`-20px` s/d `+20px`)**, **Reset Posisi**, serta **Simpan Try-On**.
   - **Try-On Halaman Rekomendasi (`/rekomendasi`):** Foto dan titik anchor tersimpan di React Context & `sessionStorage` sehingga pengguna dapat menekan **"Coba di Wajahmu"** pada setiap kartu rekomendasi atau menjelajahi tab **Semua Koleksi (9)**.
5. **Rekomendasi Kacamata Personalisasi**
   - Menampilkan 3 model frame rekomendasi beserta deskripsi dan alasan kesesuaiannya untuk setiap bentuk wajah dari koleksi 9 frame (`Aviator`, `Round Frame`, `Oval Frame`, `Oversized`, `Wayfarer`, `Square Frame`, `Cat Eye`, `Rectangle`, `Geometric`).

---

## Ringkasan 13 Fitur Model `E17`

Seluruh koordinat landmark dinormalisasi melalui *roll alignment* berbasis garis mata (`33–263`) dan dibagi dengan jarak antarmata (*inter-eye distance*):

| No | Nama Fitur | Deskripsi Singkat |
| :-: | :--- | :--- |
| 1 | `Jawline_Ratio` | Rasio lebar rahang (`234–454`) terhadap panjang wajah (`10–152`) |
| 2 | `Upper_to_Lower_Area_Ratio` | Rasio luas kontur wajah atas vs bawah (dipotong pada garis pipi `93–323`) |
| 3 | `Forehead_Ratio` | Rasio lebar dahi (`71–301`) terhadap lebar tulang pipi (`93–323`) |
| 4 | `Lower_Cheek_Width_Ratio` | Rasio lebar pipi bawah (`172–397`) terhadap panjang wajah |
| 5 | `Upper_Cheek_Width_Ratio` | Rasio lebar pipi atas (`50–280`) terhadap panjang wajah |
| 6 | `Jaw_Angle_Deg` | Rata-rata sudut rahang kiri (`58–172–136`) dan kanan (`288–397–365`) |
| 7 | `Lower_Jaw_V_Angle_Deg` | Sudut V rahang bawah (`150–152–379`) untuk menangkap peruncingan `Heart` |
| 8 | `Chin_Taper_Ratio` | Rasio lebar dagu (`176–400`) terhadap rahang bawah (`150–379`) |
| 9 | `Jaw_to_Chin_Ratio` | Rasio lebar rahang (`234–454`) terhadap lebar dagu (`176–400`) |
| 10 | `Nose_to_Mouth_Ratio` | Proporsi vertikal hidung ke mulut (`2–13`) terhadap panjang wajah |
| 11 | `Mouth_to_Chin_Ratio` | Proporsi vertikal mulut ke dagu (`13–152`) terhadap panjang wajah |
| 12 | `Circularity` | Kebulatan kontur 32 titik wajah ($4\pi \cdot \text{Area} / \text{Perimeter}^2$) |
| 13 | `Contour_Perimeter` | Keliling kontur 32 titik wajah ternormalisasi |

---

## Struktur Proyek

```text
FaceShape_web/
├── app.py                              # Aplikasi utama Flask, REST API & serving React SPA
├── config.py                           # Konfigurasi path model, Flask & frontend/dist
├── feature_extractor.py                # Quality check, ekstraksi 13 fitur E17 & anchor Try-On
├── cek_model.py                        # Utilitas verifikasi file model .joblib
├── requirements.txt                    # Daftar dependensi Python
├── data/
│   └── recommendations.py              # Pemetaan 5 bentuk wajah ke rekomendasi & katalog frame
├── models/
│   ├── E17_SVM_model.joblib            # Model klasifikasi produksi (E17 SVM)
│   ├── E17_DecisionTree_model.joblib   # Model pembanding (E17 Decision Tree)
│   └── face_landmarker.task            # Model MediaPipe FaceLandmarker (468 landmark)
├── services/
│   ├── analysis_service.py             # Persiapan DataFrame 13 fitur E17 untuk inferensi
│   ├── image_service.py                # Decode gambar Base64 dari kamera
│   ├── mediapipe_service.py            # Inisialisasi & deteksi landmark MediaPipe
│   └── model_service.py                # Loader & validasi model SVM + skor softmax
├── frontend/                           # Frontend SPA (React + Vite + Tailwind CSS)
│   ├── index.html                      # Entry HTML & font editorial
│   ├── package.json                    # Dependensi & script npm (dev / build / preview)
│   ├── vite.config.js                  # Konfigurasi Vite, Tailwind v4 & proxy ke Flask
│   └── src/
│       ├── main.jsx                    # Mount React root
│       ├── App.jsx                     # Router SPA (/, /deteksi, /rekomendasi)
│       ├── index.css                   # Konfigurasi tema Tailwind & animasi
│       ├── context/
│       │   └── FaceShapeContext.jsx    # State global katalog frame, hasil deteksi & Try-On
│       ├── lib/
│       │   └── tryonEngine.js          # Engine canvas Try-On + interpolasi lerp 60fps
│       ├── components/
│       │   ├── Layout.jsx              # Navbar sticky & footer
│       │   └── TryOnStudio.jsx         # Studio Try-On reusable (slider, bandingkan, unduh)
│       └── pages/
│           ├── HomePage.jsx            # Halaman utama & showcase 5 bentuk wajah interaktif
│           ├── DetectPage.jsx          # Kamera, Auto Capture, Live Try-On & hasil analisis
│           └── RecommendationPage.jsx  # Rekomendasi personal, tab 9 koleksi & Try-On
├── static/
│   ├── images/                         # 9 gambar kartu produk kacamata
│   │   └── overlays/                   # 9 aset kacamata RGBA transparan untuk Virtual Try-On
│   ├── css/style.css                   # Styling fallback template Jinja2
│   └── js/                             # Script fallback template Jinja2
└── templates/                          # Template Jinja2 (fallback otomatis jika frontend/dist belum di-build)
```

---

## Cara Instalasi & Menjalankan Secara Lokal

### Prasyarat
- **Python 3.10** (kompatibel penuh dengan `scikit-learn==1.6.1` dan `mediapipe==0.10.35`)
- **Node.js >= 20** & **npm** (untuk build/dev frontend React + Vite + Tailwind CSS)
- Webcam aktif & browser modern (Chrome / Edge / Firefox)

### 1. Setup Backend Python (`.venv`)

**Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

**macOS / Linux:**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 2. Build Frontend React + Vite + Tailwind CSS
```bash
cd frontend
npm install
npm run build
cd ..
```

### 3. Jalankan Server Flask (Mode Produksi Lokal — 1 Server)
```bash
python app.py
```
Buka browser dan akses: **`http://127.0.0.1:5000`** *(Flask otomatis menyajikan hasil build `frontend/dist`)*.

### Mode Development (Hot Module Reload)
Jalankan 2 terminal secara bersamaan:
- **Terminal 1 (Backend Flask):** `python app.py`
- **Terminal 2 (Frontend Vite):** `cd frontend && npm run dev`
- Akses **`http://localhost:5173`** *(proxy `/api` dan `/static` ke `http://127.0.0.1:5000` sudah aktif otomatis)*.

---

## Daftar Route & API

| Method | Endpoint | Fungsi |
| :---: | :--- | :--- |
| `GET` | `/` | Halaman utama (*Home* & showcase 5 bentuk wajah) |
| `GET` | `/deteksi` | Halaman kamera, Auto Capture, Live Try-On, hasil analisis & Try-On Studio |
| `GET` | `/rekomendasi` | Halaman rekomendasi frame personal, koleksi 9 frame & Try-On |
| `GET` | `/api/frames` | Mengambil katalog 9 frame (`image_url`, `overlay_url`) serta deskripsi 5 bentuk wajah |
| `GET` | `/api/session` | Mengambil bentuk wajah terakhir di `session["face_shape"]` beserta rekomendasinya |
| `POST` | `/api/quality` | Memeriksa kualitas frame kamera real-time dan mengembalikan `eyewear_anchors` |
| `POST` | `/api/analyze` | Mengekstrak 13 fitur `E17`, memprediksi bentuk wajah, dan mengembalikan skor, `eyewear_anchors`, `recommendations`, serta `all_frames` |

---

## Catatan & Batasan
- **Pose & Pencahayaan:** Hasil terbaik diperoleh pada pose wajah frontal (`Yaw <= 1.45`), pencahayaan merata, dan melepas kacamata asli saat proses deteksi.
- **Interpretasi Skor:** Persentase pada grafik tingkat kecocokan merupakan skor relatif hasil *softmax* dari `decision_function` SVM (untuk perbandingan antar bentuk wajah), bukan probabilitas terkalibrasi.
- **Aset Kacamata:** Gambar frame di `static/images/` dan `static/images/overlays/` bersifat ilustratif dan disusun secara modular sehingga mudah ditambah koleksi frame baru.
