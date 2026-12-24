# OzoneCast

**OzoneCast** adalah aplikasi web untuk memantau dan memprediksi konsentrasi ozon permukaan (O3) satu jam ke depan di 10 wilayah Jabodetabek.

Aplikasi ini menggunakan:
- **Backend (`backend/`)**: REST API berbasis Flask yang mengambil data ozon dan meteorologi secara real-time dari **Open-Meteo API**, menyimpannya ke database **PostgreSQL (Supabase)**, serta memuat model Machine Learning (`.pkl`) yang sudah tersedia di **Hugging Face** (`Claresta123/ozonecast-models`) untuk melakukan prediksi.
- **Frontend (`frontend/`)**: Antarmuka web berbasis **Next.js** dengan peta interaktif (**Leaflet**) dan grafik tren 24 jam (**Plotly**).

---

## Daftar Isi

1. [Struktur Proyek](#struktur-proyek)
2. [Prasyarat & Versi Library](#prasyarat--versi-library)
3. [Tata Cara Instalasi](#tata-cara-instalasi)
4. [Konfigurasi Environment (`.env`)](#konfigurasi-environment-env)
5. [Menjalankan Aplikasi Secara Lokal (2 Terminal)](#menjalankan-aplikasi-secara-lokal-2-terminal)
6. [Referensi Endpoint & Pemetaan Area](#referensi-endpoint--pemetaan-area)

---

## Struktur Proyek

```text
OzoneCast/
├── backend/
│   ├── app.py                   # Server Flask, pemuatan model, & endpoint API
│   ├── database.py              # Koneksi PostgreSQL/Supabase & akses data
│   ├── requirements.txt         # Daftar library Python backend
│   ├── vercel.json              # Konfigurasi deployment Vercel (opsional)
│   ├── services/
│   │   └── open_meteo.py        # Client API Open-Meteo (ozon & meteorologi)
│   └── model/                   # Dataset, skrip training/evaluasi, & file model .pkl
├── data/
│   └── raw/                     # Data mentah Open-Meteo
├── frontend/
│   ├── package.json             # Daftar dependensi Node.js frontend
│   ├── next.config.mjs
│   └── src/
│       ├── app/                 # Halaman utama & halaman detail area (/area/[id])
│       ├── components/          # Komponen peta interaktif (InteractiveMap.js)
│       └── utils/ispu.js        # Perhitungan & kategori ISPU
└── README.md
```

---

## Prasyarat & Versi Library

Pastikan perangkat lunak dan library berikut sudah terpasang di komputer lokal Anda sebelum menjalankan aplikasi.

### 1. Runtime

| Perangkat Lunak | Versi Referensi | Keterangan |
| --- | --- | --- |
| **Python** | `3.13.0` | Disarankan Python 3.10+ (menggunakan modul `zoneinfo`) |
| **Node.js** | `v24.21.0` | Sudah termasuk `npm` (referensi: `11.19.0`) |
| **Git** | Terbaru | Untuk melakukan clone repository |

Cek versi yang terpasang di komputer Anda:

```bash
python --version
node --version
npm --version
```

### 2. Library Backend Python (`backend/requirements.txt`)

| Library | Versi | Fungsi |
| --- | --- | --- |
| `Flask` | `3.1.3` | Framework REST API backend |
| `flask-cors` | `6.0.5` | Mengizinkan permintaan CORS dari frontend |
| `psycopg2-binary` | `2.9.12` | Driver koneksi PostgreSQL / Supabase |
| `python-dotenv` | `1.2.3` | Membaca variabel environment dari file `.env` |
| `apscheduler` | `3.11.3` | Dependensi penjadwalan tugas |
| `requests` | `2.34.2` | HTTP client untuk Open-Meteo API & Hugging Face |
| `pandas` | `2.2.3` | Pemrosesan DataFrame untuk fitur prediksi |
| `scikit-learn` | **`1.9.0`** *(wajib sama)* | Memuat & menjalankan model Random Forest (`.pkl`) |
| `huggingface_hub` | `2.1.1` | Utilitas interaksi dengan Hugging Face Hub |

> **Penting:** Pastikan `scikit-learn` terinstal tepat di versi **`1.9.0`** (sudah dikunci di `backend/requirements.txt`) agar file model `.pkl` yang sudah tersedia dapat dimuat tanpa error kompatibilitas.

### 3. Library Frontend (`frontend/package.json`)

| Library | Versi | Fungsi |
| --- | --- | --- |
| `next` | `16.3.2` | Framework React |
| `react` | `19.2.8` | Pustaka UI |
| `react-dom` | `19.2.8` | Renderer DOM untuk React |
| `leaflet` | `^1.9.4` | Peta interaktif |
| `react-leaflet` | `^5.0.0` | Integrasi Leaflet di React |
| `plotly.js-dist` | `^4.0.0` | Grafik batang tren ISPU 24 jam |
| `react-plotly.js` | `^4.1.0` | Wrapper React untuk Plotly |
| `lucide-react` | `^1.53.0` | Ikon UI |
| `tailwindcss` *(dev)* | `^4` | Utilitas styling CSS |
| `@tailwindcss/postcss` *(dev)* | `^4` | Plugin PostCSS Tailwind |
| `eslint` *(dev)* | `^9` | Linter kode |
| `eslint-config-next` *(dev)* | `16.3.2` | Konfigurasi ESLint Next.js |

Seluruh dependensi backend dan frontend akan terinstal otomatis pada langkah instalasi di bawah.

---

## Tata Cara Instalasi

### 1. Clone Repository

```bash
git clone https://github.com/your_username/OzoneCast.git
cd OzoneCast
```

### 2. Instalasi Dependensi Backend

Masuk ke folder `backend/`, buat virtual environment Python (`venv`), aktifkan, lalu instal seluruh library dari `requirements.txt`:

**Windows (PowerShell):**
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

**Windows (Command Prompt / CMD):**
```cmd
cd backend
python -m venv venv
venv\Scripts\activate.bat
pip install -r requirements.txt
```

**macOS / Linux:**
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 3. Instalasi Dependensi Frontend

Dari root proyek `OzoneCast/`, masuk ke folder `frontend/` lalu instal seluruh package Node.js:

```bash
cd frontend
npm install
```

---

## Konfigurasi Environment (`.env`)

### 1. Backend (`backend/.env`)

Buat file bernama `.env` di dalam folder **`backend/`** (`backend/.env`), lalu isi dengan kredensial proyek:

```env
DATABASE_URL=your_supabase_database_url
HF_TOKEN=your_huggingface_token
```

- `DATABASE_URL`: URI koneksi PostgreSQL Supabase yang digunakan aplikasi.
- `HF_TOKEN`: Token akses **Read** dari Hugging Face

```bash
# Jalankan dari dalam folder backend/ dengan venv aktif
python database.py
```

### 2. Frontend (`frontend/.env.local`)

Buat file bernama `.env.local` di dalam folder **`frontend/`** (`frontend/.env.local`), lalu isi dengan:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

> Jika variabel ini tidak dibuat, frontend secara default tetap mengarah ke `http://localhost:5000`.

---

## Menjalankan Aplikasi Secara Lokal (2 Terminal)

Jalankan backend dan frontend secara bersamaan menggunakan **2 terminal** terpisah.

### Terminal 1 — Backend (Flask API)

1. Buka terminal pertama di root folder proyek `OzoneCast/`.
2. Masuk ke folder `backend/`:
   ```bash
   cd backend
   ```
3. Aktifkan virtual environment:
   - **Windows (PowerShell):**
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
   - **Windows (CMD):**
     ```cmd
     venv\Scripts\activate.bat
     ```
   - **macOS / Linux:**
     ```bash
     source venv/bin/activate
     ```
4. Jalankan server backend:
   ```bash
   python app.py
   ```
5. Backend berjalan di **`http://localhost:5000`**. Biarkan terminal ini tetap terbuka.

### Terminal 2 — Frontend (Next.js)

1. Buka terminal kedua di root folder proyek `OzoneCast/`.
2. Masuk ke folder `frontend/`:
   ```bash
   cd frontend
   ```
3. Jalankan server development Next.js:
   ```bash
   npm run dev
   ```
4. Frontend berjalan di **`http://localhost:3000`**. Biarkan terminal ini tetap terbuka.

### Membuka Aplikasi

Buka browser dan akses **`http://localhost:3000`**.

- Izinkan akses lokasi (*Geolocation*) di browser agar aplikasi otomatis mendeteksi area terdekat Anda. Jika ditolak, aplikasi otomatis menampilkan **AREA 1 (Jakarta Pusat)**.
- Pada akses pertama kali, pemuatan data bisa memerlukan beberapa detik karena backend mengambil data terbaru dari **Open-Meteo API** dan mengunduh file model `.pkl` dari Hugging Face ke memori.

---

## Referensi Endpoint & Pemetaan Area

### Endpoint Backend (`http://localhost:5000`)

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| `GET` | `/` | Cek status backend (`OzoneCast Backend is running!`) |
| `GET` | `/api/ozone` | Mengambil data ozon 24 jam terakhir untuk seluruh 10 lokasi |
| `GET` | `/api/ozone/<location_id>` | Mengambil data terkini, riwayat 24 jam, dan prediksi 1 jam ke depan (`location_id`: `0`–`9`) |
| `GET` | `/api/cron` | Trigger pembaruan data Open-Meteo ke database |

### Pemetaan `location_id` & Area

| `location_id` | Nama Area | Cakupan Wilayah | Koordinat (`lat, lon`) | File Model |
| :---: | --- | --- | --- | --- |
| `0` | AREA 1 | Jakarta Pusat dan Sekitarnya | `-6.0, 106.80002` | `ozone_model_loc_1.pkl` |
| `1` | AREA 2 | Depok dan Sekitarnya | `-6.4000015, 106.80002` | `ozone_model_loc_2.pkl` |
| `2` | AREA 3 | Bekasi dan Sekitarnya | `-6.0, 107.20001` | `ozone_model_loc_3.pkl` |
| `3` | AREA 4 | Kab. Tangerang dan Sekitarnya | `-6.0, 106.399994` | `ozone_model_loc_4.pkl` |
| `4` | AREA 5 | Cikarang dan Sekitarnya | `-6.4000015, 107.20001` | `ozone_model_loc_5.pkl` |
| `5` | AREA 6 | Tangerang Selatan dan Sekitarnya | `-6.4000015, 106.399994` | `ozone_model_loc_6.pkl` |
| `6` | AREA 7 | Kep. Seribu Barat dan Sekitarnya | `-5.5999985, 106.399994` | `ozone_model_loc_7.pkl` |
| `7` | AREA 8 | Kep. Seribu Selatan dan Sekitarnya | `-5.5999985, 106.80002` | `ozone_model_loc_8.pkl` |
| `8` | AREA 9 | Kab. Bogor Barat dan Sekitarnya | `-6.7999954, 106.399994` | `ozone_model_loc_9.pkl` |
| `9` | AREA 10 | Kota Bogor dan Sekitarnya | `-6.7999954, 106.80002` | `ozone_model_loc_10.pkl` |
