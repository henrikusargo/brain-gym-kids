# BrainFit Studio v2.4 — Kids to Adults (PWA Edition)

Versi gabungan **BrainFit Studio v1.0** + **Silabus Terstruktur 3–5 Tahun (MM/BB/M)** + **Kanvas Motorik & Labirin Interaktif** + **PWA (Mode Offline & Installable)** — 100% statis (HTML/CSS/JS) tanpa backend, database, atau API key.

## Pembaruan Utama v2.4
1. **Bank Soal Diperluas (12 → 18 Jenis Latihan & 6 → 8 Tema):**
   - Tambahan 6 latihan acak baru: *Cocokkan Bayangan*, *Besar & Kecil*, *Kelompokkan Benda*, *Rotasi Arah*, *Kode Rahasia*, dan *Tantangan Stroop*.
   - Tambahan 2 tema baru: *Luar Angkasa* dan *Alam & Taman*.
2. **Silabus Terstruktur Usia 3–5 Tahun (30 Sesi / 5 Minggu):**
   - Dilengkapi *Timer Pemanasan Gerak 2 Menit*, tombol langsung **Buka Latihan**, pencatatan observasi kualitatif **MM / BB / M** otomatis (`localStorage`), dan tombol **Cetak Laporan MM/BB/M**.
3. **Kanvas Motorik, Bilateral & Labirin Interaktif:**
   - Menjawab keterbatasan v1.0: kini mendukung menggambar garis bebas (lurus, lengkung, zigzag, gelombang), koordinasi dua tangan (cermin & *Lazy 8*), labirin acak terverifikasi (4×4, 5×5, 7×7, 9×9), hubungkan titik 1–10, dan papan simetri interaktif.
4. **Dukungan PWA Penuh (Offline & Layar Penuh):**
   - Lengkap dengan `manifest.json`, `sw.js`, dan ikon `icon-192.png` / `icon-512.png` yang siap langsung diunggah ke GitHub Pages atau Hostinger.

## Cara Deploy ke GitHub Pages
1. Ekstrak seluruh isi file ZIP ini.
2. Unggah **semua file** (`index.html`, `style.css`, `engine.js`, `app.js`, `manifest.json`, `sw.js`, `icon-192.png`, `icon-512.png`) ke folder root repository GitHub Anda (`Add file → Upload files → Commit changes`).
3. Tunggu 1–2 menit, lalu buka alamat GitHub Pages Anda.

## Pembaruan v2.4 (Kontrol Mulai Ulang, Batal & Undo)
- **Worksheet Studio (Interaktif):** Klik ulang jawaban yang dipilih atau klik tombol `× Batal` per soal untuk membatalkan pilihan; tersedia tombol `↺ Mulai ulang` (mengosongkan halaman saat ini) dan `⟳ Soal baru` di bagian bawah lembar.
- **Silabus 3–5 Tahun:** Klik ulang status `MM`/`BB`/`M` atau klik `×` untuk membatalkan status observasi, tombol `↺ Reset Observasi` per usia, serta tombol `↺ Reset` pada timer pemanasan 2 menit.
- **Kanvas & Labirin:** Tombol `↩ Batalkan (Undo)` untuk menghapus goresan terakhir tanpa menghapus seluruh gambar, `↺ Mulai Ulang Coretan`, dan tombol `↺ Mulai Ulang Papan` pada papan simetri.

## Pembaruan v2.4 (Perayaan Misi Berhasil, Confetti & Suara Ceria)
- **Pop-up Apresiasi & Bintang:** Muncul otomatis saat menyelesaikan halaman di Worksheet Studio, menyelesaikan Papan Simetri, menandai status `M` (Mandiri) di Silabus 3–5 Tahun, atau menekan tombol `⭐ Misi Selesai!` di Kanvas Motorik & Labirin.
- **Efek Confetti & Suara Ceria:** Dilengkapi animasi confetti warna-warni dan nada perayaan lembut (Web Audio API tanpa file audio tambahan) beserta tombol `🔊 Suara: ON/OFF` di bar atas.

## Pembaruan v2.4 (Audio Seimbang & Tombol Lanjut Otomatis ke Level/Sesi Berikutnya)
- **Audio Jelas & Merata di Semua Nada:** Menunggu `AudioContext.resume()` sebelum memutar nada, menambahkan `DynamicsCompressorNode`, kompensasi volume antar frekuensi, serta harmonik oktaf lembut agar semua nada terdengar jelas dan seimbang di speaker HP maupun laptop.
- **Tombol Lanjut Aktif ke Level/Sesi Berikutnya:** Tombol utama pada pop-up perayaan kini benar-benar membawa peserta ke halaman berikutnya, **naik otomatis ke Level berikutnya (Level 1 → 5)** di Worksheet Studio, pindah ke template berikutnya di Kanvas & Labirin, atau langsung membuka **Sesi berikutnya** pada Silabus 3–5 Tahun.
