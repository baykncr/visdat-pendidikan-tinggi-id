# DRAF LAPORAN FINAL PROJECT — CAK4XBB3 VISUALISASI DATA

> **Target panjang:** 4–6 halaman saat diekspor ke PDF (gunakan font 10–11 pt, spasi 1,15, dan sisipkan screenshot dashboard asli dari URL Vercel publik).
> **Catatan penting:** Baca, pahami, dan lengkapi semua bagian bertanda `TODO:` sebelum dikumpulkan ke LMS.

---

## Halaman Judul (Ringkas / Header Halaman 1)

- **Judul Proyek:** Dashboard Interaktif Akses Pendidikan Tinggi di Indonesia (BPS 2018–2025)
- **Mata Kuliah:** CAK4XBB3 Visualisasi Data — Fakultas Informatika, Telkom University
- **URL Dashboard Publik (Vercel):** `TODO: https://visdat-pendidikan-tinggi-id.vercel.app`
- **Repositori GitHub Publik:** https://github.com/baykncr/visdat-pendidikan-tinggi-id
- **Anggota Kelompok:**
  1. Imelda Fajar Awalina Crisyanti — `2311102004`
  2. Bayu Kuncoro Adi — `2311102031`
  3. Muhammad Aulia Muzzaki Nugraha — `2311102051`
  4. Caroline Carren Aurelia Riyanto — `2311102174`

---

## 1. Pendahuluan

Pendidikan tinggi merupakan pilar strategis pembangunan sumber daya manusia menuju visi Indonesia Emas 2045. Namun, sebagai negara kepulauan dengan 38 provinsi, akses terhadap perguruan tinggi, tenaga pendidik (dosen), dan kapasitas tampung mahasiswa di Indonesia tidak merata antar wilayah maupun antara Perguruan Tinggi Negeri (PTN) dan Perguruan Tinggi Swasta (PTS). Memahami pola distribusi dan tren perubahan dari tahun ke tahun sangat penting bagi pembuat kebijakan, institusi pendidikan, maupun calon mahasiswa.

Dashboard ini dibangun untuk menjawab empat pertanyaan analitis utama:
1. **Ketimpangan Spasial:** Provinsi mana yang memiliki konsentrasi mahasiswa, dosen, dan perguruan tinggi tertinggi maupun terendah pada tahun tertentu?
2. **Dinamika Pertumbuhan (2018–2025):** Bagaimana tren jumlah mahasiswa, dosen, dan perguruan tinggi secara nasional maupun per pulau, serta bagaimana perbedaan laju pertumbuhan PTN dan PTS?
3. **Peran PTN vs PTS:** Bagaimana kontribusi komposisi PTN dibandingkan PTS dari sisi jumlah institusi, jumlah dosen, dan jumlah mahasiswa?
4. **Keseimbangan Beban Ajar:** Bagaimana hubungan jumlah dosen terhadap jumlah mahasiswa di tiap provinsi, dan provinsi mana yang memiliki rasio mahasiswa per dosen tertinggi maupun terendah?

---

## 2. Dataset dan Metodologi Akuisisi Data

### 2.1 Identitas Dataset
- **Nama Dataset:** *Jumlah Perguruan Tinggi, Dosen, dan Mahasiswa (Negeri dan Swasta) di Bawah Kementerian Pendidikan Tinggi, Sains, dan Teknologi Menurut Provinsi*
- **Sumber Resmi:** Badan Pusat Statistik (BPS), bersumber primer dari Pangkalan Data Pendidikan Tinggi (PDDikti) Kemendiktisaintek.
- **Tautan Resmi:** https://www.bps.go.id/id/statistics-table/3/Y21kVGRHNXZVMEl3S3pCRlIyMHJRbnB1WkVZemR6MDkjMyMwMDAw/jumlah-perguruan-tinggi-sup-1-sup-dosen-dan-mahasiswa-negeri-dan-swasta-di-bawah-kementerian-riset-teknologi-dan-pendidikan-tinggi-kementerian-pendidikan-dan-kebudayaan-menurut-provinsi.html?year=2025
- **Rentang Waktu & Volume:** 8 tahun (**2018–2025**) dengan total **292 baris data nyata** (284 baris tingkat provinsi + 8 baris agregat nasional Indonesia).

### 2.2 Variabel Data
Setiap baris memuat identitas wilayah (`kode_wilayah`, `province`, `region`/pulau, `year`) dan 9 variabel numerik resmi BPS ditambah 1 metrik turunan:
- Perguruan Tinggi: `pt_negeri`, `pt_swasta`, `pt_total` (unit)
- Tenaga Pendidik (Dosen): `dosen_negeri`, `dosen_swasta`, `dosen_total` (orang)
- Mahasiswa: `mhs_negeri`, `mhs_swasta`, `mhs_total` (orang)
- Turunan: `rasio_mhs_dosen` (`mhs_total / dosen_total`, mahasiswa per 1 dosen)

### 2.3 Akuisisi Otomatis dan Catatan Data Kosong
Karena halaman web `www.bps.go.id` tidak mengirim header CORS untuk permintaan lintas domain dari browser, kami membuat script otomatis `scripts/fetch-bps.mjs` (Node.js) yang mengunduh langsung data tabel resmi BPS untuk seluruh tahun 2018–2025 dan menyimpannya ke `data/bps-data.js` dan `data/bps-data.json` tanpa input manual.

Terdapat dua catatan penting kualitas data BPS yang kami tangani secara transparan:
1. **Pemekaran Provinsi Papua:** Tahun 2018–2022 mencakup 34 provinsi, sedangkan mulai 2023–2025 mencakup 38 provinsi (penambahan Papua Selatan, Papua Tengah, Papua Pegunungan, dan Papua Barat Daya).
2. **Nilai Kosong (`null`):** Ditemukan **9 baris (27 sel)** bernilai kosong (`–` pada tabel BPS), seluruhnya berasal dari kolom PTN (`pt_negeri`, `dosen_negeri`, `mhs_negeri`) pada **Papua Barat Daya, Papua Tengah, dan Papua Pegunungan** tahun 2023–2025. Hal ini mencerminkan fakta di lapangan bahwa ketiga provinsi pemekaran baru tersebut belum memiliki PTN di bawah Kemendiktisaintek sehingga akses pendidikan tinggi sementara bertumpu pada PTS. Sel kosong dipertahankan sebagai `null` tanpa imputasi.

---

## 3. Visualisasi dan Temuan Utama (Insight Berbasis Data Aktual)

> `TODO: Sisipkan screenshot utuh dashboard dari URL Vercel publik di sini (Gambar 1).`

Dashboard mengusung gaya antarmuka admin analitik modern (*Laravel Filament / Pulse* — basis netral *zinc* dengan dukungan **Mode Terang & Gelap**) serta palet warna grafik yang konsisten dan ramah buta warna: **Biru (`#2563eb`)** untuk PTN, **Amber (`#d97706`)** untuk PTS, **Zinc (`#52525b`)** untuk Total, dan **Merah-Oranye (`#f53003`)** untuk provinsi sorotan (default: Jawa Barat). Selain 4 grafik utama, dashboard juga menyediakan **Tabel Data Provinsi interaktif** (pencarian, pengurutan kolom, klik baris sorot provinsi, dan ekspor CSV).

### 3.1 Chart 1 — Bar Chart Horizontal (Peringkat Antar Provinsi)
> `TODO: Sisipkan screenshot Chart 1 (Bar Chart 2025) di sini.`

- **Temuan Utama (2025):** **Banten** berada di peringkat #1 jumlah mahasiswa (**1.884.833 orang**, atau 20,4% nasional), disusul **Jawa Timur** (**1.029.171**), **Jawa Barat** (**915.921**), **DKI Jakarta** (**799.378**), dan **Jawa Tengah** (**763.536**). Tingginya angka Banten disebabkan domisili kantor pusat **Universitas Terbuka (UT)** di Tangerang Selatan yang mencatat 1.657.906 mahasiswa PTN secara terpusat.
- **Konsentrasi Pulau Jawa:** Enam provinsi di Pulau Jawa menampung **5.832.075 mahasiswa (63,1% nasional)**, **140.216 dosen (52,4%)**, dan **1.375 perguruan tinggi (48,4%)**. Sebaliknya, provinsi dengan jumlah mahasiswa terkecil di 2025 adalah **Papua Tengah (6.185)** dan **Papua Pegunungan (8.302)**.
- **Posisi Jawa Barat (Provinsi Sorotan):** Jawa Barat memiliki jumlah perguruan tinggi terbanyak di Indonesia (**360 unit**; 12 PTN dan 348 PTS), menempati peringkat #3 jumlah mahasiswa (915.921) dan #2 jumlah dosen (31.416) dengan rasio **29,15 mahasiswa per dosen**.

### 3.2 Chart 2 — Line Chart (Tren Nasional 2018–2025)
> `TODO: Sisipkan screenshot Chart 2 (Line Chart 2018–2025) di sini.`

- **Ekspansi Mahasiswa (+32,96%):** Total mahasiswa Indonesia meningkat konsisten dari **6.951.124 (2018)** menjadi **9.241.945 (2025)**. Pendorong utamanya adalah lonjakan mahasiswa **PTN sebesar +76,90%** (2.492.103 → 4.408.472), jauh melampaui pertumbuhan mahasiswa **PTS sebesar +8,40%** (4.459.021 → 4.833.473).
- **Konsolidasi Institusi PTS (-14,44%):** Menariknya, jumlah perguruan tinggi nasional justru menurun **-13,76%** dari **3.293 unit (2018)** menjadi **2.840 unit (2025)** akibat penyusutan/merger PTS (3.171 → 2.713), sementara PTN bertambah tipis dari 122 menjadi 127 unit (+4,10%).
- **Pertumbuhan Dosen (+5,83%):** Jumlah dosen nasional tumbuh jauh lebih lambat dibanding mahasiswa (253.032 → 267.775), bahkan dosen PTS tercatat turun -4,24% (177.140 → 169.638) sementara dosen PTN naik +29,31% (75.892 → 98.137).

### 3.3 Chart 3 — Doughnut Chart (Proporsi PTN vs PTS)
> `TODO: Sisipkan screenshot Chart 3 (Doughnut Chart 2025) di sini.`

Visualisasi proporsi menyingkap kontras struktural yang tajam pada tahun 2025:
- **Jumlah Institusi:** PTS mendominasi **95,5%** (2.713 unit) dibandingkan PTN yang hanya **4,5%** (127 unit).
- **Jumlah Dosen:** PTS mempekerjakan **63,4%** dosen (169.638 orang) dibanding PTN **36,6%** (98.137 orang).
- **Jumlah Mahasiswa:** Meski jumlah kampusnya kurang dari 5%, PTN kini menampung hampir separuh mahasiswa Indonesia yaitu **47,7%** (4.408.472 orang), mendekati PTS sebesar **52,3%** (4.833.473 orang).

### 3.4 Chart 4 — Scatter Plot (Rasio Dosen vs Mahasiswa per Provinsi)
> `TODO: Sisipkan screenshot Chart 4 (Scatter Plot dengan dan tanpa outlier Banten) di sini.`

- **Korelasi dan Outlier:** Sebagian besar provinsi mengikuti tren linear yang rapat antara jumlah dosen dan mahasiswa dengan rata-rata rasio **28,47 mahasiswa/dosen** (jika Banten dikeluarkan).
- **Outlier Ekstrem:** **Banten** menjadi outlier tunggal dengan rasio **201,50 mahasiswa/dosen** (9.354 dosen untuk 1.884.833 mahasiswa) akibat skema pendidikan jarak jauh Universitas Terbuka, yang ikut menarik rata-rata nasional menjadi **34,51 mahasiswa/dosen** (PTN 44,92 vs PTS 28,49).
- **Beban Rasio Tertinggi di Luar Banten (2025):** **Papua Selatan (40,89)**, **Papua Pegunungan (39,53)**, **Papua (38,83)**, dan **Nusa Tenggara Timur (34,72)** menunjukkan keterbatasan jumlah dosen di kawasan timur. Sebaliknya, rasio teringan berada di **Kepulauan Bangka Belitung (18,41)** dan **Sumatera Selatan (21,55)**.

---

## 4. Fitur Interaktif dan Animasi

> `TODO: Sisipkan screenshot interaksi (misal perubahan dropdown Tahun/Indikator, toggle legend, dan toggle outlier Banten).`

1. **Kontrol Filter & Direct Manipulation:** Bar tombol **Tahun (2018–2025)** dan 4 dropdown (*Indikator*, *Status PTN/PTS/Total*, *Wilayah/Pulau*, *Provinsi Sorotan*) memperbarui keempat chart melalui `chart.update()` (tanpa membuat ulang instance canvas). Pengguna juga dapat **mengklik langsung batang provinsi pada Bar Chart atau titik pada Scatter Plot** untuk menyorot provinsi tersebut di seluruh dashboard.
2. **Kontrol Eksplorasi Khusus:** Tombol segmen **Top 12 / Semua Provinsi** pada Bar Chart (tinggi canvas otomatis meluas untuk 38 provinsi) dan checkbox **Sertakan Banten (outlier UT)** pada Scatter Plot untuk memudahkan analisis korelasi tanpa distorsi skala.
3. **Tooltip & Toggle Legend Persisten:** Seluruh tooltip diformat memakai `Intl.NumberFormat('id-ID')` lengkap dengan satuan, persentase, dan rasio. Klik legend pada Line Chart menyembunyikan/menampilkan seri dan status visibilitasnya dipertahankan (`isDatasetVisible`) saat pengguna mengganti filter.
4. **Animasi:** Entrance chart (`easeOutQuart`, 850 ms), tombol **Putar 2018–2025** untuk memutar animasi perubahan data antar tahun secara otomatis, animasi count-up KPI berbasis `requestAnimationFrame` (`easeOutCubic`, 1200 ms, menghormati `prefers-reduced-motion`), serta CSS `@keyframes fadeUp` bertahap per elemen.

---

## 5. Deployment

Dashboard di-deploy sebagai static site pada platform **Vercel** tanpa konfigurasi build tambahan:
1. Seluruh kode sumber (`index.html`, `style.css`, `app.js`, `data/bps-data.js`, `scripts/fetch-bps.mjs`) di-push ke repositori GitHub publik `https://github.com/baykncr/visdat-pendidikan-tinggi-id`.
2. Di dashboard Vercel, pilih **Add New Project** → import repositori GitHub tersebut → pilih **Framework Preset: Other** → kosongkan Build Command & Output Directory (root) → klik **Deploy**.
3. Dashboard diuji melalui browser desktop maupun smartphone pada URL publik Vercel untuk memastikan layout responsif (1 kolom pada lebar < 640px, 2 kolom di desktop) dan bebas error konsol.

> `TODO: Sisipkan screenshot URL dashboard publik Vercel yang terbuka di browser laptop dan HP (bukan localhost).`

---

## 6. Kesimpulan dan Pengembangan Lanjutan

### 6.1 Kesimpulan
Dashboard berhasil memvisualisasikan 292 baris data nyata BPS (2018–2025) secara interaktif, responsif, dan publik. Temuan utama memperlihatkan pertumbuhan mahasiswa Indonesia sebesar +32,96% dalam tujuh tahun yang didorong ekspansi PTN (+76,90%), namun masih disertai ketimpangan spasial di mana 63,1% mahasiswa terkonsentrasi di Pulau Jawa serta tingginya rasio beban mahasiswa per dosen di beberapa provinsi Papua dan NTT.

### 6.2 Kendala yang Dihadapi
- Situs BPS tidak mengizinkan fetch lintas domain (CORS) langsung dari browser, sehingga diatasi dengan script otomatis `scripts/fetch-bps.mjs` untuk menghasilkan snapshot data resmi yang dapat diaudit dan diperbarui kapan saja.
- Perubahan jumlah provinsi (34 → 38 pada 2023) serta nilai ekstrem Banten (Universitas Terbuka) memerlukan penanganan khusus berupa catatan metodologi dan toggle outlier pada Scatter Plot.

### 6.3 Rencana Pengembangan
Integrasi peta koroplet (Choropleth Map) 38 provinsi Indonesia serta penggabungan data penduduk usia kuliah (19–23 tahun) dari BPS agar dashboard dapat menghitung Angka Partisipasi Kasar (APK) Pendidikan Tinggi per provinsi.

---

## Lampiran Wajib: Deklarasi Penggunaan AI

> Sisipkan isi [docs/DEKLARASI_AI.md](DEKLARASI_AI.md) beserta lampiran screenshot prompting di bagian akhir laporan ini sebelum daftar pustaka (atau sebagai file terpisah `Screenshot_AI_[NIM].pdf` sesuai arahan dosen).
