# OUTLINE SLIDE PRESENTASI (8 SLIDE · DURASI 10 MENIT)

> **Alokasi waktu ideal:** Slide 1–4 (3,5 menit) → Slide 5–6 + Demo Live (4 menit) → Slide 7–8 + Penutup (2,5 menit).
> **Tips:** Siapkan cadangan screenshot pada Slide 4–6 untuk berjaga-jaga apabila koneksi internet ruang kelas bermasalah saat demo live.

---

## Slide 1 — Sampul & Identitas Tim (0,5 menit)
- **Judul:** Akses Pendidikan Tinggi di Indonesia (2018–2025)
- **Subjudul:** Visualisasi Interaktif Data Resmi BPS & PDDikti Berbasis Web
- **Identitas:** CAK4XBB3 Visualisasi Data · Fakultas Informatika, Telkom University
- **Anggota:**
  1. Imelda Fajar Awalina Crisyanti (2311102004)
  2. Bayu Kuncoro Adi (2311102031)
  3. Muhammad Aulia Muzzaki Nugraha (2311102051)
  4. Caroline Carren Aurelia Riyanto (2311102174)
- **Tautan:** https://visdat-pendidikan-tinggi-id.vercel.app/ | https://github.com/baykncr/visdat-pendidikan-tinggi-id

---

## Slide 2 — Latar Belakang & 4 Pertanyaan Analitis (1 menit)
- Mengapa topik ini penting? Indonesia memiliki 9,24 juta mahasiswa di 38 provinsi, namun pemerataan akses kampus, dosen, dan keseimbangan PTN vs PTS masih menjadi tantangan besar.
- **4 Pertanyaan yang Dijawab Dashboard:**
  1. Provinsi mana dengan konsentrasi mahasiswa, dosen, dan kampus tertinggi & terendah?
  2. Bagaimana tren pertumbuhan 2018–2025 antara PTN dan PTS?
  3. Seberapa besar proporsi kontribusi PTN vs PTS pada kampus, dosen, dan mahasiswa?
  4. Apakah sebaran dosen sudah seimbang dengan jumlah mahasiswa antar provinsi?

---

## Slide 3 — Data Resmi BPS & Integritas Dataset (1 menit)
- **Sumber:** Badan Pusat Statistik (BPS) — PDDikti Kemendiktisaintek (`bps.go.id`).
- **Volume:** **292 baris data nyata** (284 baris provinsi + 8 baris nasional, 2018–2025).
- **Variabel:** 9 kolom numerik (PTN, PTS, Total untuk Perguruan Tinggi, Dosen, dan Mahasiswa) + rasio mahasiswa/dosen.
- **Kualitas Data Transparan:**
  - 34 provinsi (2018–2022) → 38 provinsi (2023–2025, pemekaran Papua).
  - 3 provinsi baru Papua belum memiliki PTN (dipertahankan sebagai `null`, tidak dikarang).
  - Data diekstrak otomatis via `scripts/fetch-bps.mjs` (0% data dummy).

---

## Slide 4 — Desain Dashboard & Palet Warna (1 menit)
- *[Sisipkan screenshot penuh dashboard dari URL Vercel]*
- **Arsitektur 1 Halaman Mobile-First:** Header + Badge BPS → 5 Filter Dropdown → 4 KPI Count-Up → 4 Chart Chart.js (Bar, Line, Doughnut, Scatter) → Kartu Insight Otomatis → Footer Sumber Data.
- **Palet Warna Konsisten & Ramah Buta Warna (Gaya Editorial):** Biru Prusia (`#1b4965`) = PTN, Terracotta (`#c86d2d`) = PTS, Vermilion (`#c81e3a`) = Provinsi Sorotan (default: Jawa Barat).

---

## Slide 5 — 3 Temuan Utama Berbasis Angka Nyata (2 menit)
1. **Ketimpangan Jawa vs Luar Jawa (2025):** **63,1%** mahasiswa Indonesia (5,83 juta dari 9,24 juta) berada di 6 provinsi Pulau Jawa. Jawa Barat memiliki kampus terbanyak (**360 unit**).
2. **Paradoks PTN vs PTS (2018–2025):** Jumlah PTN hanya **4,5%** (127 vs 2.713 PTS), tetapi menampung **47,7%** mahasiswa (4,41 juta) setelah melonjak **+76,9%** sejak 2018, sementara jumlah PTS menyusut **-14,4%**.
3. **Anomali Rasio Dosen:Mahasiswa:** Rata-rata nasional **34,5 mhs/dosen** tertarik oleh outlier **Banten (201,5 mhs/dosen)** karena domisili **Universitas Terbuka**. Tanpa Banten, rata-rata 37 provinsi adalah **28,5 mhs/dosen**, dengan beban terberat di **Papua Selatan (40,9)** & **Papua Pegunungan (39,5)**.

---

## Slide 6 — Demo Live: Interaktivitas & Animasi (2 menit)
- **Skenario Demo Live (buka URL Vercel publik):**
  1. Refresh halaman → tunjukkan animasi **KPI count-up** (0 → 9.241.945) & **CSS fade-in**.
  2. Ubah dropdown **Tahun (2025 → 2018)** dan **Indikator (Mahasiswa → Perguruan Tinggi)** → tunjukkan Bar, Line, Doughnut, dan Insight berubah serentak.
  3. Klik **legend Line Chart** untuk menyembunyikan garis Total, lalu ganti filter → tunjukkan state legend tetap terjaga.
  4. Pada Scatter Plot, uncheck **"Sertakan Banten (outlier Universitas Terbuka)"** → tunjukkan zoom otomatis yang memperjelas korelasi 37 provinsi lainnya.

---

## Slide 7 — Arsitektur Teknis & Deployment Vercel (1,5 menit)
- **Stack Ringan Tanpa Build Step:** HTML5 + CSS3 Grid + Vanilla JS + Chart.js v4.4.7 (CDN).
- **Pipeline Data Anti-CORS:** Karena `bps.go.id` membatasi browser CORS, `scripts/fetch-bps.mjs` mengambil payload resmi BPS ke `data/bps-data.js` lengkap dengan timestamp unduh (`fetchedAt`) → loading instan & tahan gangguan jaringan saat presentasi.
- **Deployment Publik:** Repositori publik GitHub (`baykncr/visdat-pendidikan-tinggi-id`) terhubung otomatis ke Vercel, teruji responsif di desktop (1280px), tablet (768px), dan HP (360px).

---

## Slide 8 — Kesimpulan, Kendala, & Rencana Lanjutan (1 menit)
- **Kesimpulan:** Seluruh pertanyaan analitis terjawab lewat 4 visualisasi komplementer berbasis data resmi BPS 2018–2025.
- **Kendala & Solusi:** Pembatasan CORS BPS → script akuisisi otomatis; pemekaran 34→38 provinsi & outlier UT Banten → catatan metodologi transparan + kontrol toggle outlier.
- **Pengembangan Berikutnya:** Peta Choropleth 38 provinsi dan perhitungan Angka Partisipasi Kasar (APK) berdasarkan populasi usia kuliah.
- **Terima Kasih & Tanya Jawab.**
