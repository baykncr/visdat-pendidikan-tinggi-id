# Dashboard Akses Pendidikan Tinggi di Indonesia (BPS 2018–2025)

> Visualisasi interaktif sebaran perguruan tinggi, dosen, dan mahasiswa (PTN & PTS) di 38 provinsi Indonesia menggunakan data resmi Badan Pusat Statistik (BPS) dan PDDikti tahun 2018–2025.

- 🌐 **Demo Publik (Vercel):** `TODO: https://visdat-pendidikan-tinggi-id.vercel.app`
- 💻 **Repositori GitHub:** https://github.com/baykncr/visdat-pendidikan-tinggi-id
- 🎓 **Mata Kuliah:** CAK4XBB3 Visualisasi Data — Fakultas Informatika, Telkom University

---

## Isi Dashboard

1. **4 Kartu KPI (Animasi Count-Up):** Total Mahasiswa, Total Dosen, Total Perguruan Tinggi, dan Rasio Mahasiswa per Dosen lengkap dengan perubahan tahunan (YoY).
2. **Chart 1 — Bar Chart Horizontal:** Peringkat provinsi berdasarkan Mahasiswa, Dosen, atau Perguruan Tinggi (mode Top 12 dan Semua Provinsi, provinsi sorotan ditandai warna merah).
3. **Chart 2 — Line Chart:** Tren pertumbuhan tahunan 2018–2025 membandingkan Total, PTN (Negeri), dan PTS (Swasta).
4. **Chart 3 — Doughnut Chart:** Proporsi PTN vs PTS pada tahun, indikator, dan wilayah terpilih.
5. **Chart 4 — Scatter Plot:** Hubungan Jumlah Dosen (X) vs Jumlah Mahasiswa (Y) per provinsi, dilengkapi garis rata-rata rasio wilayah dan opsi toggle outlier Banten (Universitas Terbuka).
6. **Kartu Insight Otomatis:** Ringkasan 3–4 temuan berbasis angka nyata yang ikut diperbarui setiap filter diubah.

### Fitur Interaktif & Animasi
- **Interaktivitas:** Layout admin dashboard bergaya **Laravel Filament** (sidebar navigasi responsif, tombol **Dark / Light Mode**, dan **Tabel Data Provinsi** dengan *search*, *sorting* kolom, klik baris sorot provinsi, & **Unduh CSV**), tooltip hover format `id-ID`, tombol tahun 2018–2025, 4 filter dropdown (Indikator, Status PTN/PTS/Total, Wilayah/Pulau, Sorot Provinsi), klik langsung batang/titik provinsi di grafik, toggle outlier Banten, serta toggle legend Chart.js persisten.
- **Animasi:** Tombol **Putar 2018–2025** (animasi transisi lintas tahun otomatis), entrance Chart.js (`easeOutQuart`, 850 ms), count-up angka KPI (`requestAnimationFrame`, 1200 ms, menghormati `prefers-reduced-motion`), dan CSS fade-in bertahap (`@keyframes fadeUp`).

---

## Sumber Data

- **Nama dataset:** *Jumlah Perguruan Tinggi, Dosen, dan Mahasiswa (Negeri dan Swasta) di Bawah Kementerian Pendidikan Tinggi, Sains, dan Teknologi Menurut Provinsi* (2018–2025)
- **Instansi:** Badan Pusat Statistik (BPS) — Sumber primer: Pangkalan Data Pendidikan Tinggi (PDDikti)
- **URL resmi:** https://www.bps.go.id/id/statistics-table/3/Y21kVGRHNXZVMEl3S3pCRlIyMHJRbnB1WkVZemR6MDkjMyMwMDAw/jumlah-perguruan-tinggi-sup-1-sup-dosen-dan-mahasiswa-negeri-dan-swasta-di-bawah-kementerian-riset-teknologi-dan-pendidikan-tinggi-kementerian-pendidikan-dan-kebudayaan-menurut-provinsi.html?year=2025
- **Cakupan aktual:** **284 baris provinsi + 8 baris nasional = 292 baris data nyata** (34 provinsi pada 2018–2022; 38 provinsi pada 2023–2025 setelah pemekaran wilayah Papua).

---

## Cara Menjalankan di Lokal

1. Clone repositori ini:
   ```bash
   git clone https://github.com/baykncr/visdat-pendidikan-tinggi-id.git
   cd visdat-pendidikan-tinggi-id
   ```
2. Buka file `index.html` langsung di browser (Chrome/Edge/Firefox), atau gunakan ekstensi **Live Server** di VS Code.
3. *(Opsional)* Untuk mengunduh ulang data terbaru langsung dari situs resmi BPS (memerlukan Node.js 18+):
   ```bash
   node scripts/fetch-bps.mjs
   ```

---

## Teknologi

- **Chart.js v4.4.7** (via CDN) untuk seluruh visualisasi interaktif
- **HTML5, CSS3, & JavaScript Vanilla** (tanpa framework/build step)
- **Node.js 18+** (`scripts/fetch-bps.mjs`) untuk akuisisi data resmi BPS
- **Vercel** untuk deployment static site

---

## Dokumen Pendukung

- [Draf Laporan (4–6 halaman)](docs/DRAF_LAPORAN.md)
- [Outline Slide Presentasi (8 slide)](docs/OUTLINE_SLIDE.md)
- [Lembar Deklarasi Penggunaan AI](docs/DEKLARASI_AI.md)

---

## Anggota Kelompok

1. Imelda Fajar Awalina Crisyanti (`2311102004`)
2. Bayu Kuncoro Adi (`2311102031`)
3. Muhammad Aulia Muzzaki Nugraha (`2311102051`)
4. Caroline Carren Aurelia Riyanto (`2311102174`)
