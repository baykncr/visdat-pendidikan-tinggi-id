/**
 * Script Pengambil Data Resmi BPS — Akses Pendidikan Tinggi di Indonesia (2018–2025)
 * Sumber: Badan Pusat Statistik (BPS) / PDDikti Kemendiktisaintek
 * URL: https://www.bps.go.id/id/statistics-table/3/Y21kVGRHNXZVMEl3S3pCRlIyMHJRbnB1WkVZemR6MDkjMyMwMDAw/jumlah-perguruan-tinggi-sup-1-sup-dosen-dan-mahasiswa-negeri-dan-swasta-di-bawah-kementerian-riset-teknologi-dan-pendidikan-tinggi-kementerian-pendidikan-dan-kebudayaan-menurut-provinsi.html
 *
 * Cara jalankan:
 *   node scripts/fetch-bps.mjs
 *
 * Output:
 *   - data/bps-data.js   (format window.BPS_DATA untuk dipakai langsung oleh browser tanpa CORS)
 *   - data/bps-data.json (salinan JSON rapi untuk audit dan dokumentasi laporan)
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '..');
const DATA_DIR = resolve(ROOT_DIR, 'data');

const BASE_URL =
  'https://www.bps.go.id/id/statistics-table/3/Y21kVGRHNXZVMEl3S3pCRlIyMHJRbnB1WkVZemR6MDkjMyMwMDAw/jumlah-perguruan-tinggi-sup-1-sup-dosen-dan-mahasiswa-negeri-dan-swasta-di-bawah-kementerian-riset-teknologi-dan-pendidikan-tinggi-kementerian-pendidikan-dan-kebudayaan-menurut-provinsi.html';

const YEARS = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];

// Pemetaan kode kolom resmi BPS ke nama field yang mudah dibaca
const COL_MAP = {
  '9spjcmgj3n': 'pt_negeri',
  'knnme37gcm': 'pt_swasta',
  'ljkwjd8rnb': 'pt_total',
  'hfsbfbqk6e': 'dosen_negeri',
  'glgme0m1lg': 'dosen_swasta',
  'g4ejriwxqb': 'dosen_total',
  '0amg5awi8o': 'mhs_negeri',
  '78iuwkielx': 'mhs_swasta',
  'sb4j6gkaml': 'mhs_total',
};

/**
 * Menentukan wilayah/pulau berdasarkan 2 digit awal kode_wilayah BPS.
 */
function getRegionFromCode(kodeWilayah) {
  const str = String(kodeWilayah).padStart(7, '0');
  if (str === '0000000') return 'Nasional';
  const prefix = Number(str.slice(0, 2));
  if (prefix >= 11 && prefix <= 21) return 'Sumatera';
  if (prefix >= 31 && prefix <= 36) return 'Jawa';
  if (prefix >= 51 && prefix <= 53) return 'Bali & Nusa Tenggara';
  if (prefix >= 61 && prefix <= 65) return 'Kalimantan';
  if (prefix >= 71 && prefix <= 76) return 'Sulawesi';
  if (prefix >= 81 && prefix <= 97) return 'Maluku & Papua';
  return 'Lainnya';
}

/**
 * Mengonversi nilai angka format Indonesia dari BPS (misal "8.467.714") menjadi Number.
 * Nilai kosong / "-" / "–" / "..." / "NA" dikonversi ke null.
 */
function parseBpsNumber(raw) {
  if (raw === null || raw === undefined) return null;
  const cleaned = String(raw).trim();
  if (
    cleaned === '' ||
    cleaned === '-' ||
    cleaned === '–' ||
    cleaned === '—' ||
    cleaned === '...' ||
    cleaned.toUpperCase() === 'NA'
  ) {
    return null;
  }
  // Hapus pemisah ribuan titik, ubah koma desimal (jika ada) ke titik
  const normalized = cleaned.replace(/\./g, '').replace(',', '.');
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

/**
 * Mengekstrak objek tabel JSON dari payload Next.js RSC pada halaman HTML BPS.
 */
function extractBpsTableObject(html) {
  const pushes = [...html.matchAll(/self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)/g)];
  const full = pushes.map((m) => JSON.parse('"' + m[1] + '"')).join('');
  const start = full.indexOf('{"change_log":');
  if (start === -1) {
    throw new Error('Objek tabel BPS tidak ditemukan di payload halaman.');
  }
  let depth = 0;
  let inStr = false;
  let esc = false;
  let end = -1;
  for (let i = start; i < full.length; i++) {
    const ch = full[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
    } else {
      if (ch === '"') inStr = true;
      else if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          end = i + 1;
          break;
        }
      }
    }
  }
  if (end === -1) {
    throw new Error('Gagal mem-parsing batas akhir JSON tabel BPS.');
  }
  return JSON.parse(full.slice(start, end));
}

async function fetchYear(year) {
  const url = `${BASE_URL}?year=${year}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; VisdatTelU/1.0)' },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} saat mengambil tahun ${year}`);
  }
  const html = await res.text();
  const tableObj = extractBpsTableObject(html);

  const rows = [];
  let national = null;

  for (const item of tableObj.data) {
    const code = String(item.kode_wilayah).padStart(7, '0');
    const isNational = code === '0000000' || item.label.trim().toLowerCase() === 'indonesia';
    const record = {
      year,
      kode_wilayah: code,
      province: item.label.trim(),
      region: getRegionFromCode(code),
    };

    for (const [colId, fieldName] of Object.entries(COL_MAP)) {
      const cell = item.variables?.[colId];
      record[fieldName] = parseBpsNumber(cell?.value ?? cell?.value_raw);
    }

    // Hitung rasio mahasiswa per dosen (jika keduanya tersedia dan dosen > 0)
    record.rasio_mhs_dosen =
      record.mhs_total !== null && record.dosen_total !== null && record.dosen_total > 0
        ? Number((record.mhs_total / record.dosen_total).toFixed(2))
        : null;

    if (isNational) {
      national = record;
    } else {
      rows.push(record);
    }
  }

  return {
    year,
    title: tableObj.judul_tabel?.replace(/<[^>]+>/g, '').replace(/&lt;[^&]+&gt;/g, '') || '',
    sourceNote: (tableObj.sumber || '').replace(/<[^>]+>/g, '').replace(/&lt;[^&]+&gt;/g, '').trim(),
    provinceCount: rows.length,
    national,
    rows,
  };
}

async function main() {
  console.log('Mengambil data resmi BPS (2018–2025)...');
  const allRows = [];
  const nationalByYear = [];
  const yearSummaries = [];

  for (const year of YEARS) {
    const result = await fetchYear(year);
    allRows.push(...result.rows);
    if (result.national) {
      nationalByYear.push(result.national);
    }
    yearSummaries.push({
      year,
      provinceCount: result.provinceCount,
      mhsTotal: result.national?.mhs_total ?? null,
      dosenTotal: result.national?.dosen_total ?? null,
      ptTotal: result.national?.pt_total ?? null,
    });
    console.log(
      `  ✓ Tahun ${year}: ${result.provinceCount} provinsi | Mahasiswa: ${result.national?.mhs_total?.toLocaleString('id-ID')} | Dosen: ${result.national?.dosen_total?.toLocaleString('id-ID')} | PT: ${result.national?.pt_total?.toLocaleString('id-ID')}`
    );
  }

  // Hitung statistik nilai kosong (null) untuk transparansi dokumentasi
  let nullCells = 0;
  let rowsWithNull = 0;
  const numericFields = Object.values(COL_MAP);
  for (const row of allRows) {
    let hasNull = false;
    for (const f of numericFields) {
      if (row[f] === null) {
        nullCells++;
        hasNull = true;
      }
    }
    if (hasNull) rowsWithNull++;
  }

  const fetchedAt = new Date().toISOString();
  const payload = {
    meta: {
      datasetName:
        'Jumlah Perguruan Tinggi, Dosen, dan Mahasiswa (Negeri dan Swasta) di Bawah Kementerian Pendidikan Tinggi, Sains, dan Teknologi Menurut Provinsi',
      sourceOrg: 'Badan Pusat Statistik (BPS) — Sumber: PDDikti Kemendiktisaintek',
      sourceUrl: `${BASE_URL}?year=2025`,
      fetchedAt,
      years: YEARS,
      totalProvinceRows: allRows.length,
      totalNationalRows: nationalByYear.length,
      rowsWithNull,
      nullCells,
      note: 'Tahun 2018–2022 mencakup 34 provinsi; mulai 2023 mencakup 38 provinsi (pemekaran wilayah Papua). Data nilai "-" atau tidak tersedia dari BPS disimpan sebagai null.',
    },
    national: nationalByYear,
    rows: allRows,
  };

  mkdirSync(DATA_DIR, { recursive: true });

  const jsonPath = resolve(DATA_DIR, 'bps-data.json');
  writeFileSync(jsonPath, JSON.stringify(payload, null, 2), 'utf8');

  const jsPath = resolve(DATA_DIR, 'bps-data.js');
  const jsBanner = `// Data resmi BPS (PDDikti) — DIHASILKAN OTOMATIS oleh scripts/fetch-bps.mjs\n// Dilarang mengedit angka secara manual. Diunduh: ${fetchedAt}\n`;
  writeFileSync(jsPath, `${jsBanner}window.BPS_DATA = ${JSON.stringify(payload)};\n`, 'utf8');

  console.log('\n=== RINGKASAN VERIFIKASI DATA ===');
  console.log(`Total baris provinsi : ${allRows.length}`);
  console.log(`Total baris nasional : ${nationalByYear.length}`);
  console.log(`Baris dengan null    : ${rowsWithNull} (${nullCells} sel kosong)`);
  console.log(`Rentang tahun        : ${YEARS[0]}–${YEARS[YEARS.length - 1]}`);
  console.log(`Output JS            : ${jsPath}`);
  console.log(`Output JSON          : ${jsonPath}`);

  // Spot check 3 titik untuk verifikasi silang terhadap situs BPS
  const spot1 = allRows.find((r) => r.year === 2024 && r.province === 'Aceh');
  const spot2 = allRows.find((r) => r.year === 2024 && r.province === 'Jawa Barat');
  const spot3 = nationalByYear.find((r) => r.year === 2025);
  console.log('\n=== SPOT CHECK (BANDINGKAN DENGAN BPS.GO.ID) ===');
  console.log('1) Aceh 2024       :', JSON.stringify(spot1));
  console.log('2) Jawa Barat 2024 :', JSON.stringify(spot2));
  console.log('3) Indonesia 2025  :', JSON.stringify(spot3));
}

main().catch((err) => {
  console.error('Gagal mengambil data BPS:', err);
  process.exit(1);
});
