/**
 * Dashboard Akses Pendidikan Tinggi di Indonesia (BPS 2018–2025)
 * Aplikasi visualisasi interaktif berbasis Chart.js (tanpa build step).
 */

(function () {
  'use strict';

  // =========================================================================
  // 1. Konfigurasi Palet, Label, dan Formatter Angka (id-ID)
  // =========================================================================
  const COLORS = {
    ptn: '#1d4ed8',
    pts: '#0d9488',
    total: '#334155',
    barDefault: '#2563eb',
    highlight: '#e11d48',
    grid: '#e2e8f0',
    text: '#334155',
    muted: '#64748b',
  };

  // Warna kategorikal per pulau/wilayah yang aman untuk buta warna
  const REGION_COLORS = {
    Jawa: '#1d4ed8',
    Sumatera: '#0d9488',
    Sulawesi: '#d97706',
    Kalimantan: '#7c3aed',
    'Bali & Nusa Tenggara': '#0284c7',
    'Maluku & Papua': '#ea580c',
  };

  const REGION_ORDER = [
    'Jawa',
    'Sumatera',
    'Sulawesi',
    'Kalimantan',
    'Bali & Nusa Tenggara',
    'Maluku & Papua',
  ];

  const INDICATOR_META = {
    mhs: {
      label: 'Mahasiswa',
      fullLabel: 'Jumlah Mahasiswa',
      unit: 'orang',
    },
    dosen: {
      label: 'Dosen',
      fullLabel: 'Jumlah Dosen',
      unit: 'orang',
    },
    pt: {
      label: 'Perguruan Tinggi',
      fullLabel: 'Jumlah Perguruan Tinggi',
      unit: 'unit',
    },
  };

  const STATUS_META = {
    total: { label: 'Total (PTN + PTS)', short: 'Total' },
    negeri: { label: 'PTN (Negeri)', short: 'PTN' },
    swasta: { label: 'PTS (Swasta)', short: 'PTS' },
  };

  const nfInt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const nfDec1 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const nfDec2 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function formatCompact(num) {
    if (num === null || num === undefined) return '—';
    const abs = Math.abs(num);
    if (abs >= 1_000_000) return `${nfDec2.format(num / 1_000_000)} jt`;
    if (abs >= 1_000) return `${nfDec1.format(num / 1_000)} rb`;
    return nfInt.format(num);
  }

  function formatDateId(isoString) {
    if (!isoString) return '—';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return isoString;
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  function getFieldKey(indicator, status) {
    return `${indicator}_${status}`;
  }

  // =========================================================================
  // 2. State Aplikasi & Referensi DOM
  // =========================================================================
  const state = {
    year: 2025,
    indicator: 'mhs',
    status: 'total',
    region: 'ALL',
    highlightProvince: 'Jawa Barat',
    barMode: 'top12', // 'top12' | 'all'
    includeBantenInScatter: true,
  };

  const charts = {
    bar: null,
    line: null,
    doughnut: null,
    scatter: null,
  };

  // Menyimpan nilai KPI terakhir untuk animasi transisi angka
  const kpiCurrentValues = {
    mhs: 0,
    dosen: 0,
    pt: 0,
    rasio: 0,
  };

  const dom = {
    dataStatusBadge: document.getElementById('dataStatusBadge'),
    dataStatusText: document.getElementById('dataStatusText'),
    yearSelect: document.getElementById('yearSelect'),
    indicatorSelect: document.getElementById('indicatorSelect'),
    statusSelect: document.getElementById('statusSelect'),
    regionSelect: document.getElementById('regionSelect'),
    highlightSelect: document.getElementById('highlightSelect'),
    resetFilterBtn: document.getElementById('resetFilterBtn'),
    barModeTop: document.getElementById('barModeTop'),
    barModeAll: document.getElementById('barModeAll'),
    barChartWrap: document.getElementById('barChartWrap'),
    includeBantenToggle: document.getElementById('includeBantenToggle'),

    kpiMhsScope: document.getElementById('kpiMhsScope'),
    kpiMhsValue: document.getElementById('kpiMhsValue'),
    kpiMhsSub: document.getElementById('kpiMhsSub'),
    kpiDosenScope: document.getElementById('kpiDosenScope'),
    kpiDosenValue: document.getElementById('kpiDosenValue'),
    kpiDosenSub: document.getElementById('kpiDosenSub'),
    kpiPtScope: document.getElementById('kpiPtScope'),
    kpiPtValue: document.getElementById('kpiPtValue'),
    kpiPtSub: document.getElementById('kpiPtSub'),
    kpiRasioScope: document.getElementById('kpiRasioScope'),
    kpiRasioValue: document.getElementById('kpiRasioValue'),
    kpiRasioSub: document.getElementById('kpiRasioSub'),

    barChartTitle: document.getElementById('barChartTitle'),
    barChartSubtitle: document.getElementById('barChartSubtitle'),
    lineChartTitle: document.getElementById('lineChartTitle'),
    lineChartSubtitle: document.getElementById('lineChartSubtitle'),
    doughnutChartTitle: document.getElementById('doughnutChartTitle'),
    doughnutChartSubtitle: document.getElementById('doughnutChartSubtitle'),
    doughnutStats: document.getElementById('doughnutStats'),
    scatterChartTitle: document.getElementById('scatterChartTitle'),
    scatterChartSubtitle: document.getElementById('scatterChartSubtitle'),

    insightContextPill: document.getElementById('insightContextPill'),
    insightList: document.getElementById('insightList'),
    footerMetaStats: document.getElementById('footerMetaStats'),
    footerSourceUrl: document.getElementById('footerSourceUrl'),
    bpsSourceTopLink: document.getElementById('bpsSourceTopLink'),
  };

  // =========================================================================
  // 3. Validasi & Helper Pengolahan Data BPS
  // =========================================================================
  const DATASET = window.BPS_DATA;

  if (!DATASET || !Array.isArray(DATASET.rows) || !Array.isArray(DATASET.national)) {
    dom.dataStatusText.textContent = 'Gagal memuat data/bps-data.js';
    return;
  }

  /**
   * Mengambil baris provinsi untuk tahun & wilayah tertentu.
   */
  function getProvinceRows(year, region) {
    return DATASET.rows.filter(
      (r) => r.year === year && (region === 'ALL' || r.region === region)
    );
  }

  /**
   * Menghitung agregat (jumlah total PTN, PTS, dan Total) untuk tahun & wilayah.
   * Jika wilayah = ALL, langsung pakai baris resmi "Indonesia" dari BPS agar persis 100%.
   */
  function getAggregateForYear(year, region) {
    if (region === 'ALL') {
      const nat = DATASET.national.find((n) => n.year === year);
      if (nat) return nat;
    }
    const rows = getProvinceRows(year, region);
    const sum = (field) =>
      rows.reduce((acc, row) => acc + (typeof row[field] === 'number' ? row[field] : 0), 0);

    const mhs_negeri = sum('mhs_negeri');
    const mhs_swasta = sum('mhs_swasta');
    const mhs_total = sum('mhs_total');
    const dosen_negeri = sum('dosen_negeri');
    const dosen_swasta = sum('dosen_swasta');
    const dosen_total = sum('dosen_total');
    const pt_negeri = sum('pt_negeri');
    const pt_swasta = sum('pt_swasta');
    const pt_total = sum('pt_total');

    return {
      year,
      region,
      mhs_negeri,
      mhs_swasta,
      mhs_total,
      dosen_negeri,
      dosen_swasta,
      dosen_total,
      pt_negeri,
      pt_swasta,
      pt_total,
      rasio_mhs_dosen: dosen_total > 0 ? Number((mhs_total / dosen_total).toFixed(2)) : null,
    };
  }

  // =========================================================================
  // 4. Animasi Count-Up KPI (Menghormati prefers-reduced-motion)
  // =========================================================================
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const activeAnimations = new Map();

  function animateValue(el, key, targetValue, formatter, duration = 1200) {
    if (activeAnimations.has(key)) {
      cancelAnimationFrame(activeAnimations.get(key));
    }

    const startValue = kpiCurrentValues[key] || 0;
    if (prefersReducedMotion || targetValue === null || targetValue === undefined) {
      kpiCurrentValues[key] = targetValue || 0;
      el.textContent = targetValue === null ? '—' : formatter(targetValue);
      return;
    }

    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Easing easeOutCubic untuk perlambatan halus di akhir
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startValue + (targetValue - startValue) * eased;
      el.textContent = formatter(current);

      if (progress < 1) {
        activeAnimations.set(key, requestAnimationFrame(step));
      } else {
        kpiCurrentValues[key] = targetValue;
        el.textContent = formatter(targetValue);
        activeAnimations.delete(key);
      }
    }

    activeAnimations.set(key, requestAnimationFrame(step));
  }

  function formatYoYBadge(curr, prev, prevYear) {
    if (prev === null || prev === undefined || prev === 0 || curr === null) {
      return 'Tahun dasar awal rangkaian data';
    }
    const diffPct = ((curr - prev) / prev) * 100;
    const sign = diffPct >= 0 ? '+' : '';
    const cls = diffPct >= 0 ? 'delta-up' : 'delta-down';
    return `<span class="${cls}">${sign}${nfDec1.format(diffPct)}%</span> dibanding ${prevYear}`;
  }

  // =========================================================================
  // 5. Plugin Ringan Chart.js (Teks Tengah Donat & Garis Rasio Rata-Rata)
  // =========================================================================
  const doughnutCenterPlugin = {
    id: 'doughnutCenterText',
    afterDraw(chart) {
      const { ctx, chartArea } = chart;
      if (!chartArea || !chart.config.options.plugins?.centerInfo) return;
      const info = chart.config.options.plugins.centerInfo;
      const cx = (chartArea.left + chartArea.right) / 2;
      const cy = (chartArea.top + chartArea.bottom) / 2;

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.font = '700 12px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(info.topLabel || '', cx, cy - 12);

      ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = COLORS.text;
      ctx.fillText(info.mainValue || '', cx, cy + 10);
      ctx.restore();
    },
  };

  const scatterAvgRatioLinePlugin = {
    id: 'scatterAvgRatioLine',
    beforeDatasetsDraw(chart) {
      const cfg = chart.config.options.plugins?.avgRatioLine;
      if (!cfg || !cfg.ratio) return;

      const { ctx, chartArea, scales } = chart;
      const xScale = scales.x;
      const yScale = scales.y;
      if (!xScale || !yScale) return;

      const maxX = xScale.max;
      const maxY = yScale.max;
      // Hitung titik ujung garis y = ratio * x yang masih berada di dalam area chart
      const endX = Math.min(maxX, maxY / cfg.ratio);
      const endY = endX * cfg.ratio;

      const x0 = xScale.getPixelForValue(0);
      const y0 = yScale.getPixelForValue(0);
      const x1 = xScale.getPixelForValue(endX);
      const y1 = yScale.getPixelForValue(endY);

      ctx.save();
      ctx.beginPath();
      ctx.rect(chartArea.left, chartArea.top, chartArea.width, chartArea.height);
      ctx.clip();

      ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      // Label kecil di ujung garis referensi
      ctx.setLineDash([]);
      ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#475569';
      const label = `Rata-rata ${nfDec1.format(cfg.ratio)} mhs/dosen`;
      const labelX = Math.min(x1 - 8, chartArea.right - 155);
      const labelY = Math.max(y1 - 8, chartArea.top + 16);
      ctx.fillText(label, Math.max(chartArea.left + 8, labelX), labelY);
      ctx.restore();
    },
  };

  // =========================================================================
  // 6. Pengisian Kontrol Dropdown & Metadata Footer
  // =========================================================================
  function initControlsAndMeta() {
    const yearsDesc = [...DATASET.meta.years].sort((a, b) => b - a);
    dom.yearSelect.innerHTML = yearsDesc
      .map((y) => `<option value="${y}"${y === state.year ? ' selected' : ''}>${y}</option>`)
      .join('');

    populateHighlightDropdown();

    const dateStr = formatDateId(DATASET.meta.fetchedAt);
    dom.dataStatusText.textContent = `Data Resmi BPS (PDDikti) · 2018–2025 · Diunduh ${dateStr}`;
    dom.footerMetaStats.textContent = `Total ${DATASET.meta.totalProvinceRows} baris data provinsi + ${DATASET.meta.totalNationalRows} baris agregat nasional (${DATASET.meta.years[0]}–${DATASET.meta.years[DATASET.meta.years.length - 1]}). Diunduh otomatis dari bps.go.id pada ${dateStr}. Terdapat ${DATASET.meta.rowsWithNull} baris dengan sel kosong (PTN pada 3 provinsi pemekaran baru Papua) yang ditampilkan apa adanya tanpa imputasi.`;

    if (DATASET.meta.sourceUrl) {
      dom.footerSourceUrl.href = DATASET.meta.sourceUrl;
      dom.bpsSourceTopLink.href = DATASET.meta.sourceUrl;
    }
  }

  function populateHighlightDropdown() {
    const rows = getProvinceRows(state.year, 'ALL')
      .map((r) => r.province)
      .sort((a, b) => a.localeCompare(b, 'id'));

    // Jika provinsi sorotan tidak ada di tahun terpilih (misal provinsi pemekaran di 2018), jaga opsi tetap valid
    const exists = rows.includes(state.highlightProvince);
    if (!exists && state.highlightProvince !== 'NONE') {
      state.highlightProvince = 'Jawa Barat';
    }

    const options = [
      `<option value="NONE"${state.highlightProvince === 'NONE' ? ' selected' : ''}>Tidak ada sorotan</option>`,
      ...rows.map(
        (p) =>
          `<option value="${p}"${p === state.highlightProvince ? ' selected' : ''}>${p}</option>`
      ),
    ];
    dom.highlightSelect.innerHTML = options.join('');
  }

  // =========================================================================
  // 7. Pembaruan KPI Cards
  // =========================================================================
  function updateKPIs(isInitialLoad) {
    const curr = getAggregateForYear(state.year, state.region);
    const prevYear = state.year - 1;
    const hasPrev = DATASET.meta.years.includes(prevYear);
    const prev = hasPrev ? getAggregateForYear(prevYear, state.region) : null;

    const mhsField = getFieldKey('mhs', state.status);
    const dosenField = getFieldKey('dosen', state.status);
    const ptField = getFieldKey('pt', state.status);

    const mhsVal = curr[mhsField];
    const dosenVal = curr[dosenField];
    const ptVal = curr[ptField];
    const rasioVal = dosenVal > 0 ? mhsVal / dosenVal : null;

    const scopeText = `${state.region === 'ALL' ? 'Nasional' : state.region} · ${state.year}`;
    dom.kpiMhsScope.textContent = scopeText;
    dom.kpiDosenScope.textContent = scopeText;
    dom.kpiPtScope.textContent = scopeText;
    dom.kpiRasioScope.textContent = scopeText;

    const animDur = isInitialLoad ? 1200 : 650;
    animateValue(dom.kpiMhsValue, 'mhs', mhsVal, (v) => nfInt.format(Math.round(v)), animDur);
    animateValue(dom.kpiDosenValue, 'dosen', dosenVal, (v) => nfInt.format(Math.round(v)), animDur);
    animateValue(dom.kpiPtValue, 'pt', ptVal, (v) => nfInt.format(Math.round(v)), animDur);
    animateValue(
      dom.kpiRasioValue,
      'rasio',
      rasioVal,
      (v) => `${nfDec1.format(v)} : 1`,
      animDur
    );

    const statusLabel = STATUS_META[state.status].short;
    dom.kpiMhsSub.innerHTML = `${statusLabel} · ${formatYoYBadge(mhsVal, prev?.[mhsField], prevYear)}`;
    dom.kpiDosenSub.innerHTML = `${statusLabel} · ${formatYoYBadge(dosenVal, prev?.[dosenField], prevYear)}`;

    if (state.status === 'total') {
      dom.kpiPtSub.innerHTML = `PTN: <strong>${nfInt.format(curr.pt_negeri)}</strong> &middot; PTS: <strong>${nfInt.format(curr.pt_swasta)}</strong>`;
    } else {
      dom.kpiPtSub.innerHTML = `${statusLabel} · ${formatYoYBadge(ptVal, prev?.[ptField], prevYear)}`;
    }

    const rPtn = curr.dosen_negeri > 0 ? curr.mhs_negeri / curr.dosen_negeri : null;
    const rPts = curr.dosen_swasta > 0 ? curr.mhs_swasta / curr.dosen_swasta : null;
    dom.kpiRasioSub.innerHTML =
      rPtn && rPts
        ? `PTN: <strong>${nfDec1.format(rPtn)}</strong> &middot; PTS: <strong>${nfDec1.format(rPts)}</strong> mhs/dosen`
        : 'Rata-rata mahasiswa per 1 dosen';
  }

  // =========================================================================
  // 8. Pembuatan & Pembaruan 4 Chart Chart.js
  // =========================================================================
  function getBarChartData() {
    const field = getFieldKey(state.indicator, state.status);
    const rows = getProvinceRows(state.year, state.region)
      .filter((r) => typeof r[field] === 'number')
      .sort((a, b) => b[field] - a[field]);

    const rankMap = new Map(rows.map((r, i) => [r.province, i + 1]));

    let displayed = rows;
    if (state.barMode === 'top12' && rows.length > 12) {
      displayed = rows.slice(0, 12);
      // Jika provinsi sorotan berada di luar Top 12, tetap tampilkan di posisi terakhir agar mudah dibandingkan
      if (
        state.highlightProvince !== 'NONE' &&
        !displayed.some((r) => r.province === state.highlightProvince)
      ) {
        const hl = rows.find((r) => r.province === state.highlightProvince);
        if (hl) displayed = [...displayed, hl];
      }
    }

    // Sesuaikan tinggi kontainer bar chart jika mode "Semua Provinsi" dipilih pada cakupan nasional
    const shouldExpand = state.barMode === 'all' && displayed.length > 16;
    dom.barChartWrap.classList.toggle('is-expanded', shouldExpand);

    const baseColor =
      state.status === 'negeri'
        ? COLORS.ptn
        : state.status === 'swasta'
        ? COLORS.pts
        : COLORS.barDefault;

    const labels = displayed.map((r) => {
      const rank = rankMap.get(r.province);
      return `#${rank} ${r.province}`;
    });
    const values = displayed.map((r) => r[field]);
    const bgColors = displayed.map((r) =>
      r.province === state.highlightProvince ? COLORS.highlight : baseColor
    );

    // Susun judul informatif otomatis
    const indMeta = INDICATOR_META[state.indicator];
    const stMeta = STATUS_META[state.status];
    const top1 = rows[0];
    const hlRow = rows.find((r) => r.province === state.highlightProvince);
    const hlRank = hlRow ? rankMap.get(hlRow.province) : null;

    if (top1) {
      const hlSnippet =
        hlRow && hlRow.province !== top1.province
          ? `, ${hlRow.province} peringkat #${hlRank}`
          : '';
      dom.barChartTitle.textContent = `${indMeta.label} (${stMeta.short}) ${state.year}: ${top1.province} tertinggi (${formatCompact(top1[field])})${hlSnippet}`;
    } else {
      dom.barChartTitle.textContent = `Data ${indMeta.label} (${stMeta.short}) tidak tersedia untuk filter ini`;
    }

    dom.barChartSubtitle.textContent =
      displayed.length < rows.length
        ? `Menampilkan ${displayed.length} dari ${rows.length} provinsi (${state.region === 'ALL' ? 'Nasional' : state.region}). Batang merah menandai provinsi sorotan.`
        : `Menampilkan seluruh ${displayed.length} provinsi yang memiliki data (${state.region === 'ALL' ? 'Nasional' : state.region}). Batang merah menandai provinsi sorotan.`;

    return { labels, values, bgColors, displayed, indMeta };
  }

  function getLineChartData() {
    const years = DATASET.meta.years;
    const ind = state.indicator;
    const indMeta = INDICATOR_META[ind];

    const seriesTotal = [];
    const seriesPtn = [];
    const seriesPts = [];

    for (const y of years) {
      const agg = getAggregateForYear(y, state.region);
      seriesTotal.push(agg[`${ind}_total`]);
      seriesPtn.push(agg[`${ind}_negeri`]);
      seriesPts.push(agg[`${ind}_swasta`]);
    }

    const firstVal = seriesTotal[0];
    const lastVal = seriesTotal[seriesTotal.length - 1];
    const pctChange = firstVal > 0 ? ((lastVal - firstVal) / firstVal) * 100 : 0;
    const dirWord = pctChange >= 0 ? 'naik' : 'turun';
    const regionLabel = state.region === 'ALL' ? 'Nasional' : `Wilayah ${state.region}`;

    dom.lineChartTitle.textContent = `Tren ${indMeta.label} ${regionLabel} (2018–2025): Total ${dirWord} ${nfDec1.format(Math.abs(pctChange))}%`;
    dom.lineChartSubtitle.textContent = `Perbandingan pertumbuhan Total, PTN, dan PTS (${indMeta.unit}). Klik legend untuk toggle garis.`;

    return { years, seriesTotal, seriesPtn, seriesPts, indMeta };
  }

  function getDoughnutChartData() {
    const agg = getAggregateForYear(state.year, state.region);
    const ind = state.indicator;
    const indMeta = INDICATOR_META[ind];

    const ptnVal = agg[`${ind}_negeri`] || 0;
    const ptsVal = agg[`${ind}_swasta`] || 0;
    const total = ptnVal + ptsVal;
    const ptnPct = total > 0 ? (ptnVal / total) * 100 : 0;
    const ptsPct = total > 0 ? (ptsVal / total) * 100 : 0;

    const dominant = ptsPct >= ptnPct ? `PTS unggul ${nfDec1.format(ptsPct)}%` : `PTN unggul ${nfDec1.format(ptnPct)}%`;
    const regionLabel = state.region === 'ALL' ? 'Nasional' : state.region;
    dom.doughnutChartTitle.textContent = `Proporsi PTN vs PTS (${indMeta.label}, ${state.year}): ${dominant}`;
    dom.doughnutChartSubtitle.textContent = `Cakupan ${regionLabel} · Total ${nfInt.format(total)} ${indMeta.unit}.`;

    dom.doughnutStats.innerHTML = `
      <div class="dstat dstat--ptn">
        <span class="dstat-label">PTN (Negeri)</span>
        <span class="dstat-val">${nfInt.format(ptnVal)} <span class="dstat-pct">(${nfDec1.format(ptnPct)}%)</span></span>
      </div>
      <div class="dstat dstat--pts">
        <span class="dstat-label">PTS (Swasta)</span>
        <span class="dstat-val">${nfInt.format(ptsVal)} <span class="dstat-pct">(${nfDec1.format(ptsPct)}%)</span></span>
      </div>
    `;

    return { ptnVal, ptsVal, total, indMeta };
  }

  function getScatterChartData() {
    const dosenField = getFieldKey('dosen', state.status);
    const mhsField = getFieldKey('mhs', state.status);

    let rows = getProvinceRows(state.year, state.region).filter(
      (r) => typeof r[dosenField] === 'number' && typeof r[mhsField] === 'number' && r[dosenField] > 0
    );

    if (!state.includeBantenInScatter) {
      rows = rows.filter((r) => r.province !== 'Banten');
    }

    const totalDosen = rows.reduce((s, r) => s + r[dosenField], 0);
    const totalMhs = rows.reduce((s, r) => s + r[mhsField], 0);
    const avgRatio = totalDosen > 0 ? totalMhs / totalDosen : null;

    // Kelompokkan titik berdasarkan pulau agar warna & legend informatif
    const datasets = [];
    const activeRegions = state.region === 'ALL' ? REGION_ORDER : [state.region];

    for (const reg of activeRegions) {
      const pts = rows
        .filter((r) => r.region === reg && r.province !== state.highlightProvince)
        .map((r) => ({
          x: r[dosenField],
          y: r[mhsField],
          province: r.province,
          region: r.region,
          ptCount: r[getFieldKey('pt', state.status)],
          ratio: r[mhsField] / r[dosenField],
        }));

      if (pts.length > 0) {
        datasets.push({
          label: reg,
          data: pts,
          backgroundColor: REGION_COLORS[reg] || COLORS.total,
          borderColor: '#ffffff',
          borderWidth: 1.5,
          pointRadius: 6,
          pointHoverRadius: 8.5,
        });
      }
    }

    // Dataset khusus untuk provinsi yang disorot agar langsung mencolok
    const hlRow = rows.find((r) => r.province === state.highlightProvince);
    if (hlRow) {
      datasets.push({
        label: `Sorotan: ${hlRow.province}`,
        data: [
          {
            x: hlRow[dosenField],
            y: hlRow[mhsField],
            province: hlRow.province,
            region: hlRow.region,
            ptCount: hlRow[getFieldKey('pt', state.status)],
            ratio: hlRow[mhsField] / hlRow[dosenField],
          },
        ],
        backgroundColor: COLORS.highlight,
        borderColor: '#881337',
        borderWidth: 2,
        pointStyle: 'rectRot',
        pointRadius: 9,
        pointHoverRadius: 11,
      });
    }

    const stLabel = STATUS_META[state.status].short;
    const outlierNote = state.includeBantenInScatter ? '' : ' (tanpa Banten)';
    dom.scatterChartTitle.textContent = `Sebaran Dosen vs Mahasiswa (${stLabel}, ${state.year})${outlierNote}: Rata-rata ${avgRatio ? nfDec1.format(avgRatio) : '—'} mhs/dosen`;

    return { datasets, avgRatio };
  }

  function buildCharts() {
    Chart.defaults.font.family = "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";
    Chart.defaults.color = COLORS.text;

    const animConfig = prefersReducedMotion
      ? false
      : { duration: 900, easing: 'easeOutQuart' };

    // --- Chart 1: Bar Horizontal ---
    const barInit = getBarChartData();
    charts.bar = new Chart(document.getElementById('barChart'), {
      type: 'bar',
      data: {
        labels: barInit.labels,
        datasets: [
          {
            label: barInit.indMeta.fullLabel,
            data: barInit.values,
            backgroundColor: barInit.bgColors,
            borderRadius: 6,
            maxBarThickness: 26,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        animation: animConfig,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0f172a',
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label(ctx) {
                const indMeta = INDICATOR_META[state.indicator];
                return ` ${indMeta.fullLabel}: ${nfInt.format(ctx.parsed.x)} ${indMeta.unit}`;
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: COLORS.grid },
            title: {
              display: true,
              text: `${barInit.indMeta.fullLabel} (${barInit.indMeta.unit})`,
              font: { weight: '700', size: 12 },
            },
            ticks: {
              callback: (v) => formatCompact(v),
            },
          },
          y: {
            grid: { display: false },
            ticks: { font: { size: 11.5, weight: '600' } },
          },
        },
      },
    });

    // --- Chart 2: Line Tren Tahunan ---
    const lineInit = getLineChartData();
    charts.line = new Chart(document.getElementById('lineChart'), {
      type: 'line',
      data: {
        labels: lineInit.years,
        datasets: [
          {
            label: 'Total (PTN + PTS)',
            data: lineInit.seriesTotal,
            borderColor: COLORS.total,
            backgroundColor: 'rgba(51, 65, 85, 0.08)',
            borderWidth: 2.5,
            pointRadius: 4,
            pointHoverRadius: 6,
            tension: 0.25,
            spanGaps: true,
            fill: false,
          },
          {
            label: 'PTN (Negeri)',
            data: lineInit.seriesPtn,
            borderColor: COLORS.ptn,
            backgroundColor: 'rgba(29, 78, 216, 0.1)',
            borderWidth: 2.5,
            pointRadius: 4,
            pointHoverRadius: 6,
            tension: 0.25,
            spanGaps: true,
            fill: false,
          },
          {
            label: 'PTS (Swasta)',
            data: lineInit.seriesPts,
            borderColor: COLORS.pts,
            backgroundColor: 'rgba(13, 148, 136, 0.1)',
            borderWidth: 2.5,
            pointRadius: 4,
            pointHoverRadius: 6,
            tension: 0.25,
            spanGaps: true,
            fill: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: animConfig,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'bottom',
            labels: { usePointStyle: true, boxWidth: 8, padding: 14, font: { weight: '600' } },
          },
          tooltip: {
            backgroundColor: '#0f172a',
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label(ctx) {
                const indMeta = INDICATOR_META[state.indicator];
                return ` ${ctx.dataset.label}: ${nfInt.format(ctx.parsed.y)} ${indMeta.unit}`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            title: { display: true, text: 'Tahun', font: { weight: '700', size: 12 } },
          },
          y: {
            beginAtZero: true,
            grid: { color: COLORS.grid },
            title: {
              display: true,
              text: `${lineInit.indMeta.fullLabel} (${lineInit.indMeta.unit})`,
              font: { weight: '700', size: 12 },
            },
            ticks: { callback: (v) => formatCompact(v) },
          },
        },
      },
    });

    // --- Chart 3: Doughnut PTN vs PTS ---
    const dInit = getDoughnutChartData();
    charts.doughnut = new Chart(document.getElementById('doughnutChart'), {
      type: 'doughnut',
      plugins: [doughnutCenterPlugin],
      data: {
        labels: ['PTN (Negeri)', 'PTS (Swasta)'],
        datasets: [
          {
            data: [dInit.ptnVal, dInit.ptsVal],
            backgroundColor: [COLORS.ptn, COLORS.pts],
            borderColor: '#ffffff',
            borderWidth: 3,
            hoverOffset: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        animation: animConfig,
        plugins: {
          centerInfo: {
            topLabel: `Total ${dInit.indMeta.label}`,
            mainValue: formatCompact(dInit.total),
          },
          legend: {
            position: 'bottom',
            labels: { usePointStyle: true, boxWidth: 8, padding: 14, font: { weight: '600' } },
          },
          tooltip: {
            backgroundColor: '#0f172a',
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label(ctx) {
                const indMeta = INDICATOR_META[state.indicator];
                const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                const pct = total > 0 ? (ctx.parsed / total) * 100 : 0;
                return ` ${ctx.label}: ${nfInt.format(ctx.parsed)} ${indMeta.unit} (${nfDec1.format(pct)}%)`;
              },
            },
          },
        },
      },
    });

    // --- Chart 4: Scatter Dosen vs Mahasiswa ---
    const sInit = getScatterChartData();
    charts.scatter = new Chart(document.getElementById('scatterChart'), {
      type: 'scatter',
      plugins: [scatterAvgRatioLinePlugin],
      data: {
        datasets: sInit.datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: animConfig,
        plugins: {
          avgRatioLine: { ratio: sInit.avgRatio },
          legend: {
            position: 'bottom',
            labels: { usePointStyle: true, boxWidth: 8, padding: 14, font: { weight: '600' } },
          },
          tooltip: {
            backgroundColor: '#0f172a',
            padding: 11,
            cornerRadius: 8,
            callbacks: {
              title(items) {
                const raw = items[0]?.raw;
                return raw ? `${raw.province} (${raw.region})` : '';
              },
              label(ctx) {
                const p = ctx.raw;
                return [
                  ` Dosen: ${nfInt.format(p.x)} orang`,
                  ` Mahasiswa: ${nfInt.format(p.y)} orang`,
                  ` Perguruan Tinggi: ${p.ptCount !== null ? nfInt.format(p.ptCount) + ' unit' : '—'}`,
                  ` Rasio: ${nfDec1.format(p.ratio)} mahasiswa / dosen`,
                ];
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: COLORS.grid },
            title: { display: true, text: 'Jumlah Dosen (orang)', font: { weight: '700', size: 12 } },
            ticks: { callback: (v) => formatCompact(v) },
          },
          y: {
            beginAtZero: true,
            grid: { color: COLORS.grid },
            title: { display: true, text: 'Jumlah Mahasiswa (orang)', font: { weight: '700', size: 12 } },
            ticks: { callback: (v) => formatCompact(v) },
          },
        },
      },
    });
  }

  /**
   * Memperbarui seluruh chart menggunakan chart.update() tanpa membuat ulang instance.
   * State visibilitas legend pada Line Chart tetap dipertahankan saat filter berubah.
   */
  function updateCharts() {
    // 1. Update Bar Chart
    const barData = getBarChartData();
    charts.bar.data.labels = barData.labels;
    charts.bar.data.datasets[0].label = barData.indMeta.fullLabel;
    charts.bar.data.datasets[0].data = barData.values;
    charts.bar.data.datasets[0].backgroundColor = barData.bgColors;
    charts.bar.options.scales.x.title.text = `${barData.indMeta.fullLabel} (${barData.indMeta.unit})`;
    charts.bar.resize();
    charts.bar.update();

    // 2. Update Line Chart (pertahankan status toggle legend masing-masing seri)
    const lineVisibility = charts.line.data.datasets.map((_, idx) =>
      charts.line.isDatasetVisible(idx)
    );
    const lineData = getLineChartData();
    charts.line.data.labels = lineData.years;
    charts.line.data.datasets[0].data = lineData.seriesTotal;
    charts.line.data.datasets[1].data = lineData.seriesPtn;
    charts.line.data.datasets[2].data = lineData.seriesPts;
    charts.line.options.scales.y.title.text = `${lineData.indMeta.fullLabel} (${lineData.indMeta.unit})`;
    lineVisibility.forEach((vis, idx) => charts.line.setDatasetVisibility(idx, vis));
    charts.line.update();

    // 3. Update Doughnut Chart
    const dData = getDoughnutChartData();
    charts.doughnut.data.datasets[0].data = [dData.ptnVal, dData.ptsVal];
    charts.doughnut.options.plugins.centerInfo = {
      topLabel: `Total ${dData.indMeta.label}`,
      mainValue: formatCompact(dData.total),
    };
    charts.doughnut.update();

    // 4. Update Scatter Chart
    const sData = getScatterChartData();
    charts.scatter.data.datasets = sData.datasets;
    charts.scatter.options.plugins.avgRatioLine = { ratio: sData.avgRatio };
    charts.scatter.update();
  }

  // =========================================================================
  // 9. Kartu Insight Otomatis Berbasis Data Nyata
  // =========================================================================
  function updateInsights() {
    const field = getFieldKey(state.indicator, state.status);
    const indMeta = INDICATOR_META[state.indicator];
    const stMeta = STATUS_META[state.status];
    const regionLabel = state.region === 'ALL' ? 'Indonesia' : `Wilayah ${state.region}`;

    dom.insightContextPill.textContent = `${regionLabel} · ${indMeta.label} (${stMeta.short}) · ${state.year}`;

    const rows = getProvinceRows(state.year, state.region)
      .filter((r) => typeof r[field] === 'number')
      .sort((a, b) => b[field] - a[field]);

    const aggNow = getAggregateForYear(state.year, state.region);
    const agg2018 = getAggregateForYear(2018, state.region);
    const agg2025 = getAggregateForYear(2025, state.region);

    const insights = [];

    // Insight 1: Provinsi tertinggi & terendah
    if (rows.length >= 2) {
      const top = rows[0];
      const low = rows[rows.length - 1];
      const totalScope = aggNow[field] || rows.reduce((s, r) => s + r[field], 0);
      const topShare = totalScope > 0 ? (top[field] / totalScope) * 100 : 0;
      const bantenHint =
        top.province === 'Banten' && state.indicator === 'mhs' && state.status !== 'swasta'
          ? ' (dipengaruhi domisili pusat Universitas Terbuka)'
          : '';
      insights.push(
        `<strong>Tertinggi &amp; Terendah (${state.year}):</strong> <strong>${top.province}</strong> mencatat ${indMeta.label.toLowerCase()} terbanyak yaitu <strong>${nfInt.format(top[field])} ${indMeta.unit}</strong> (${nfDec1.format(topShare)}% dari ${regionLabel})${bantenHint}, sedangkan terendah adalah <strong>${low.province}</strong> dengan <strong>${nfInt.format(low[field])} ${indMeta.unit}</strong>.`
      );
    }

    // Insight 2: Ketimpangan Jawa vs Luar Jawa (saat cakupan nasional) atau Provinsi Sorotan
    if (state.region === 'ALL') {
      const jawaTotal = getProvinceRows(state.year, 'Jawa').reduce(
        (s, r) => s + (typeof r[field] === 'number' ? r[field] : 0),
        0
      );
      const natTotal = aggNow[field] || 0;
      const jawaPct = natTotal > 0 ? (jawaTotal / natTotal) * 100 : 0;
      insights.push(
        `<strong>Konsentrasi Pulau Jawa:</strong> Sebanyak <strong>${nfDec1.format(jawaPct)}%</strong> (${nfInt.format(jawaTotal)} ${indMeta.unit}) dari total ${indMeta.label.toLowerCase()} ${stMeta.short} di Indonesia tahun ${state.year} terpusat di 6 provinsi Pulau Jawa.`
      );
    } else if (state.highlightProvince !== 'NONE') {
      const hlIdx = rows.findIndex((r) => r.province === state.highlightProvince);
      if (hlIdx !== -1) {
        const hl = rows[hlIdx];
        insights.push(
          `<strong>Posisi ${hl.province}:</strong> Berada di peringkat <strong>#${hlIdx + 1}</strong> dari ${rows.length} provinsi di ${regionLabel} dengan <strong>${nfInt.format(hl[field])} ${indMeta.unit}</strong> dan rasio <strong>${hl.rasio_mhs_dosen ? nfDec1.format(hl.rasio_mhs_dosen) : '—'}</strong> mahasiswa per dosen.`
        );
      }
    }

    // Insight 3: Pergeseran jangka panjang PTN vs PTS (2018–2025)
    const ptnStart = agg2018[`${state.indicator}_negeri`];
    const ptnEnd = agg2025[`${state.indicator}_negeri`];
    const ptsStart = agg2018[`${state.indicator}_swasta`];
    const ptsEnd = agg2025[`${state.indicator}_swasta`];
    const ptnGrowth = ptnStart > 0 ? ((ptnEnd - ptnStart) / ptnStart) * 100 : 0;
    const ptsGrowth = ptsStart > 0 ? ((ptsEnd - ptsStart) / ptsStart) * 100 : 0;
    insights.push(
      `<strong>Dinamika 2018–2025 (${regionLabel}):</strong> ${indMeta.label} PTN berubah <strong>${ptnGrowth >= 0 ? '+' : ''}${nfDec1.format(ptnGrowth)}%</strong> (${nfInt.format(ptnStart)} &rarr; ${nfInt.format(ptnEnd)}), sementara PTS berubah <strong>${ptsGrowth >= 0 ? '+' : ''}${nfDec1.format(ptsGrowth)}%</strong> (${nfInt.format(ptsStart)} &rarr; ${nfInt.format(ptsEnd)}).`
    );

    // Insight 4: Provinsi sorotan atau catatan PTN pemekaran Papua
    const nullPtnProvs = getProvinceRows(state.year, state.region).filter((r) => r.pt_negeri === null);
    const hlRowAll = getProvinceRows(state.year, 'ALL').find(
      (r) => r.province === state.highlightProvince
    );
    if (hlRowAll && state.region === 'ALL') {
      const allSorted = getProvinceRows(state.year, 'ALL')
        .filter((r) => typeof r[field] === 'number')
        .sort((a, b) => b[field] - a[field]);
      const hlRank = allSorted.findIndex((r) => r.province === hlRowAll.province) + 1;
      const hlVal = hlRowAll[field];
      insights.push(
        `<strong>Sorotan — ${hlRowAll.province} (${state.year}):</strong> Peringkat <strong>#${hlRank}</strong> nasional dengan <strong>${hlVal !== null ? nfInt.format(hlVal) + ' ' + indMeta.unit : 'data tidak tersedia'}</strong>, rasio <strong>${hlRowAll.rasio_mhs_dosen ? nfDec1.format(hlRowAll.rasio_mhs_dosen) : '—'} mhs/dosen</strong> (${nfInt.format(hlRowAll.pt_total || 0)} perguruan tinggi).`
      );
    } else if (nullPtnProvs.length > 0) {
      insights.push(
        `<strong>Akses PTN Wilayah Pemekaran:</strong> Pada tahun ${state.year}, sebanyak <strong>${nullPtnProvs.length} provinsi</strong> (${nullPtnProvs.map((r) => r.province).join(', ')}) belum tercatat memiliki PTN di bawah Kemendiktisaintek sehingga akses kuliah sepenuhnya ditopang PTS.`
      );
    }

    dom.insightList.innerHTML = insights.map((text) => `<li>${text}</li>`).join('');
  }

  // =========================================================================
  // 10. Event Listeners & Inisialisasi Utama
  // =========================================================================
  function refreshAll(isInitial = false) {
    updateKPIs(isInitial);
    updateCharts();
    updateInsights();
  }

  function bindEvents() {
    dom.yearSelect.addEventListener('change', (e) => {
      state.year = Number(e.target.value);
      populateHighlightDropdown();
      refreshAll();
    });

    dom.indicatorSelect.addEventListener('change', (e) => {
      state.indicator = e.target.value;
      refreshAll();
    });

    dom.statusSelect.addEventListener('change', (e) => {
      state.status = e.target.value;
      refreshAll();
    });

    dom.regionSelect.addEventListener('change', (e) => {
      state.region = e.target.value;
      refreshAll();
    });

    dom.highlightSelect.addEventListener('change', (e) => {
      state.highlightProvince = e.target.value;
      refreshAll();
    });

    dom.barModeTop.addEventListener('click', () => {
      if (state.barMode === 'top12') return;
      state.barMode = 'top12';
      dom.barModeTop.classList.add('is-active');
      dom.barModeTop.setAttribute('aria-pressed', 'true');
      dom.barModeAll.classList.remove('is-active');
      dom.barModeAll.setAttribute('aria-pressed', 'false');
      updateCharts();
    });

    dom.barModeAll.addEventListener('click', () => {
      if (state.barMode === 'all') return;
      state.barMode = 'all';
      dom.barModeAll.classList.add('is-active');
      dom.barModeAll.setAttribute('aria-pressed', 'true');
      dom.barModeTop.classList.remove('is-active');
      dom.barModeTop.setAttribute('aria-pressed', 'false');
      updateCharts();
    });

    dom.includeBantenToggle.addEventListener('change', (e) => {
      state.includeBantenInScatter = e.target.checked;
      updateCharts();
    });

    dom.resetFilterBtn.addEventListener('click', () => {
      state.year = 2025;
      state.indicator = 'mhs';
      state.status = 'total';
      state.region = 'ALL';
      state.highlightProvince = 'Jawa Barat';
      state.barMode = 'top12';
      state.includeBantenInScatter = true;

      dom.yearSelect.value = '2025';
      dom.indicatorSelect.value = 'mhs';
      dom.statusSelect.value = 'total';
      dom.regionSelect.value = 'ALL';
      dom.includeBantenToggle.checked = true;
      dom.barModeTop.classList.add('is-active');
      dom.barModeTop.setAttribute('aria-pressed', 'true');
      dom.barModeAll.classList.remove('is-active');
      dom.barModeAll.setAttribute('aria-pressed', 'false');

      populateHighlightDropdown();
      // Kembalikan visibilitas semua seri Line Chart
      charts.line.data.datasets.forEach((_, idx) => charts.line.setDatasetVisibility(idx, true));
      refreshAll();
    });
  }

  // Mulai aplikasi saat DOM siap
  initControlsAndMeta();
  buildCharts();
  bindEvents();
  updateKPIs(true);
  updateInsights();
})();
