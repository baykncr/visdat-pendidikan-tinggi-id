/**
 * EduStat ID — Dashboard Akses Pendidikan Tinggi Indonesia (BPS 2018–2025)
 * Gaya UI Laravel Filament / Pulse (Sidebar, Light/Dark Theme, Tabel Sort & Search,
 * 4 Chart.js interaktif + animasi count-up & putar tren 2018–2025).
 */

(function () {
  'use strict';

  // =========================================================================
  // 1. Konfigurasi Warna Dinamis (Light & Dark) & Formatter Angka id-ID
  // =========================================================================
  function getThemeColors() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      isDark,
      ptn: isDark ? '#3b82f6' : '#2563eb',
      pts: isDark ? '#f59e0b' : '#d97706',
      total: isDark ? '#a1a1aa' : '#52525b',
      barDefault: isDark ? '#3b82f6' : '#2563eb',
      highlight: isDark ? '#ff4433' : '#f53003',
      grid: isDark ? '#27272a' : '#ececef',
      border: isDark ? '#3f3f46' : '#d4d4d8',
      surface: isDark ? '#18181b' : '#ffffff',
      text: isDark ? '#e4e4e7' : '#27272a',
      muted: isDark ? '#a1a1aa' : '#71717a',
      tooltipBg: isDark ? '#09090b' : '#18181b',
    };
  }

  const REGION_COLORS = {
    Jawa: '#2563eb',
    Sumatera: '#10b981',
    Sulawesi: '#f59e0b',
    Kalimantan: '#8b5cf6',
    'Bali & Nusa Tenggara': '#06b6d4',
    'Maluku & Papua': '#ec4899',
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
    mhs: { label: 'Mahasiswa', fullLabel: 'Jumlah Mahasiswa', unit: 'orang' },
    dosen: { label: 'Dosen', fullLabel: 'Jumlah Dosen', unit: 'orang' },
    pt: { label: 'Perguruan Tinggi', fullLabel: 'Jumlah Perguruan Tinggi', unit: 'unit' },
  };

  const STATUS_META = {
    total: { label: 'Semua (PTN + PTS)', short: 'Total' },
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
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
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
    barMode: 'top12',
    includeBantenInScatter: true,
    tableSearch: '',
    tableSortBy: 'mhs', // 'province' | 'region' | 'pt' | 'dosen' | 'mhs' | 'rasio'
    tableSortDir: 'desc',
    isPlaying: false,
    playTimerId: null,
  };

  const charts = { bar: null, line: null, doughnut: null, scatter: null };
  const kpiCurrentValues = { mhs: 0, dosen: 0, pt: 0, rasio: 0 };
  let currentBarRows = [];
  let currentTableRows = [];

  const dom = {
    sidebar: document.getElementById('sidebar'),
    sidebarBackdrop: document.getElementById('sidebarBackdrop'),
    openSidebarBtn: document.getElementById('openSidebarBtn'),
    closeSidebarBtn: document.getElementById('closeSidebarBtn'),
    sidebarDataStamp: document.getElementById('sidebarDataStamp'),
    navRowBadge: document.getElementById('navRowBadge'),
    topbarYearPill: document.getElementById('topbarYearPill'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    iconSun: document.getElementById('iconSun'),
    iconMoon: document.getElementById('iconMoon'),

    yearSelect: document.getElementById('yearSelect'),
    yearPills: document.getElementById('yearPills'),
    playTimelineBtn: document.getElementById('playTimelineBtn'),
    playBtnIcon: document.getElementById('playBtnIcon'),
    playBtnLabel: document.getElementById('playBtnLabel'),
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

    tableSearchInput: document.getElementById('tableSearchInput'),
    exportCsvBtn: document.getElementById('exportCsvBtn'),
    provinceTableBody: document.getElementById('provinceTableBody'),
    tableFooterInfo: document.getElementById('tableFooterInfo'),

    insightContextPill: document.getElementById('insightContextPill'),
    insightList: document.getElementById('insightList'),
    footerMetaStats: document.getElementById('footerMetaStats'),
    footerSourceUrl: document.getElementById('footerSourceUrl'),
    bpsSourceTopLink: document.getElementById('bpsSourceTopLink'),
  };

  // =========================================================================
  // 3. Validasi & Helper Pengolahan Data Resmi BPS
  // =========================================================================
  const DATASET = window.BPS_DATA;
  if (!DATASET || !Array.isArray(DATASET.rows) || !Array.isArray(DATASET.national)) {
    dom.sidebarDataStamp.textContent = 'Gagal memuat data/bps-data.js';
    return;
  }

  function getProvinceRows(year, region) {
    return DATASET.rows.filter(
      (r) => r.year === year && (region === 'ALL' || r.region === region)
    );
  }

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
  // 4. Manajemen Tema Light / Dark (Filament Style)
  // =========================================================================
  function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    dom.iconSun.hidden = t !== 'dark';
    dom.iconMoon.hidden = t === 'dark';
    try {
      localStorage.setItem('edustat-theme', t);
    } catch (_e) {
      // Abaikan jika storage dibatasi (misal mode privat / file://)
    }
    if (charts.bar) {
      applyChartThemeColors();
      updateCharts();
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem('edustat-theme');
    } catch (_e) {
      saved = null;
    }
    applyTheme(saved || 'light');
  }

  function applyChartThemeColors() {
    const c = getThemeColors();
    Chart.defaults.color = c.text;

    const updateScales = (chart) => {
      if (!chart?.options?.scales) return;
      for (const axis of Object.values(chart.options.scales)) {
        if (axis.grid && axis.grid.display !== false) axis.grid.color = c.grid;
        if (axis.border) axis.border.color = c.border;
        if (axis.ticks) axis.ticks.color = c.muted;
        if (axis.title) axis.title.color = c.text;
      }
      if (chart.options.plugins?.tooltip) {
        chart.options.plugins.tooltip.backgroundColor = c.tooltipBg;
      }
      if (chart.options.plugins?.legend?.labels) {
        chart.options.plugins.legend.labels.color = c.text;
      }
    };

    [charts.bar, charts.line, charts.doughnut, charts.scatter].forEach(updateScales);
    if (charts.line) {
      charts.line.data.datasets[0].borderColor = c.total;
      charts.line.data.datasets[0].backgroundColor = c.total;
      charts.line.data.datasets[1].borderColor = c.ptn;
      charts.line.data.datasets[1].backgroundColor = c.ptn;
      charts.line.data.datasets[2].borderColor = c.pts;
      charts.line.data.datasets[2].backgroundColor = c.pts;
    }
    if (charts.doughnut) {
      charts.doughnut.data.datasets[0].backgroundColor = [c.ptn, c.pts];
      charts.doughnut.data.datasets[0].borderColor = c.surface;
    }
  }

  // =========================================================================
  // 5. Animasi Count-Up KPI (requestAnimationFrame + prefers-reduced-motion)
  // =========================================================================
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const activeAnimations = new Map();

  function animateValue(el, key, targetValue, formatter, duration = 1200) {
    if (activeAnimations.has(key)) cancelAnimationFrame(activeAnimations.get(key));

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
      return 'Tahun dasar awal rangkaian';
    }
    const diffPct = ((curr - prev) / prev) * 100;
    const sign = diffPct >= 0 ? '+' : '';
    const arrow = diffPct >= 0 ? '&#8599;' : '&#8600;';
    const cls = diffPct >= 0 ? 'delta-up' : 'delta-down';
    return `<span class="${cls}">${arrow} ${sign}${nfDec1.format(diffPct)}%</span> vs ${prevYear}`;
  }

  // =========================================================================
  // 6. Plugin Ringan Chart.js (Teks Tengah Donat, Penanda Tahun, Garis Rasio)
  // =========================================================================
  const doughnutCenterPlugin = {
    id: 'doughnutCenterText',
    afterDraw(chart) {
      const { ctx, chartArea } = chart;
      if (!chartArea || !chart.config.options.plugins?.centerInfo) return;
      const info = chart.config.options.plugins.centerInfo;
      const c = getThemeColors();
      const cx = (chartArea.left + chartArea.right) / 2;
      const cy = (chartArea.top + chartArea.bottom) / 2;

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillStyle = c.muted;
      ctx.fillText((info.topLabel || '').toUpperCase(), cx, cy - 11);

      ctx.font = '700 20px "Instrument Sans", sans-serif';
      ctx.fillStyle = c.text;
      ctx.fillText(info.mainValue || '', cx, cy + 10);
      ctx.restore();
    },
  };

  const lineActiveYearPlugin = {
    id: 'lineActiveYear',
    beforeDatasetsDraw(chart) {
      const activeYear = chart.config.options.plugins?.activeYear;
      const xScale = chart.scales.x;
      const { ctx, chartArea } = chart;
      if (!activeYear || !xScale || !chartArea) return;
      const idx = chart.data.labels.indexOf(activeYear);
      if (idx === -1) return;

      const xPos = xScale.getPixelForValue(idx);
      const c = getThemeColors();
      ctx.save();
      ctx.strokeStyle = c.highlight;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(xPos, chartArea.top);
      ctx.lineTo(xPos, chartArea.bottom);
      ctx.stroke();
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

      const c = getThemeColors();
      const endX = Math.min(xScale.max, yScale.max / cfg.ratio);
      const endY = endX * cfg.ratio;

      const x0 = xScale.getPixelForValue(0);
      const y0 = yScale.getPixelForValue(0);
      const x1 = xScale.getPixelForValue(endX);
      const y1 = yScale.getPixelForValue(endY);

      ctx.save();
      ctx.beginPath();
      ctx.rect(chartArea.left, chartArea.top, chartArea.width, chartArea.height);
      ctx.clip();

      ctx.strokeStyle = c.muted;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.setLineDash([]);
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillStyle = c.muted;
      const label = `Rerata ${nfDec1.format(cfg.ratio)} mhs/dosen`;
      const labelX = Math.min(x1 - 8, chartArea.right - 165);
      const labelY = Math.max(y1 - 8, chartArea.top + 16);
      ctx.fillText(label, Math.max(chartArea.left + 8, labelX), labelY);
      ctx.restore();
    },
  };

  // =========================================================================
  // 7. Kontrol Tahun, Timeline Player, & Metadata
  // =========================================================================
  function renderYearPills() {
    const yearsAsc = [...DATASET.meta.years].sort((a, b) => a - b);
    dom.yearPills.innerHTML = yearsAsc
      .map(
        (y) =>
          `<button type="button" class="year-btn${y === state.year ? ' is-active' : ''}" data-year="${y}" aria-pressed="${y === state.year}">${y}</button>`
      )
      .join('');
  }

  function syncYearUI() {
    dom.yearSelect.value = String(state.year);
    dom.topbarYearPill.textContent = String(state.year);
    dom.yearPills.querySelectorAll('.year-btn').forEach((btn) => {
      const active = Number(btn.dataset.year) === state.year;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function stopTimelinePlay() {
    if (state.playTimerId) {
      clearInterval(state.playTimerId);
      state.playTimerId = null;
    }
    state.isPlaying = false;
    dom.playTimelineBtn.classList.remove('is-playing');
    dom.playTimelineBtn.setAttribute('aria-pressed', 'false');
    dom.playBtnIcon.innerHTML = '&#9654;';
    dom.playBtnLabel.textContent = 'Putar 2018–2025';
  }

  function toggleTimelinePlay() {
    if (state.isPlaying) {
      stopTimelinePlay();
      return;
    }
    const yearsAsc = [...DATASET.meta.years].sort((a, b) => a - b);
    state.isPlaying = true;
    dom.playTimelineBtn.classList.add('is-playing');
    dom.playTimelineBtn.setAttribute('aria-pressed', 'true');
    dom.playBtnIcon.innerHTML = '&#9646;&#9646;';
    dom.playBtnLabel.textContent = 'Jeda';

    let idx = state.year === yearsAsc[yearsAsc.length - 1] ? 0 : yearsAsc.indexOf(state.year);
    const stepYear = () => {
      state.year = yearsAsc[idx];
      syncYearUI();
      populateHighlightDropdown();
      refreshAll(false);
      idx++;
      if (idx >= yearsAsc.length) stopTimelinePlay();
    };

    stepYear();
    if (state.isPlaying) state.playTimerId = setInterval(stepYear, 1250);
  }

  function initControlsAndMeta() {
    const yearsDesc = [...DATASET.meta.years].sort((a, b) => b - a);
    dom.yearSelect.innerHTML = yearsDesc
      .map((y) => `<option value="${y}"${y === state.year ? ' selected' : ''}>${y}</option>`)
      .join('');

    renderYearPills();
    populateHighlightDropdown();

    const dateStr = formatDateId(DATASET.meta.fetchedAt);
    dom.sidebarDataStamp.textContent = `${DATASET.meta.totalProvinceRows + DATASET.meta.totalNationalRows} baris · Diunduh ${dateStr}`;
    dom.footerMetaStats.textContent = `Total ${DATASET.meta.totalProvinceRows} baris provinsi + ${DATASET.meta.totalNationalRows} baris agregat nasional (${DATASET.meta.years[0]}–${DATASET.meta.years[DATASET.meta.years.length - 1]}). Diunduh otomatis dari bps.go.id pada ${dateStr}. Terdapat ${DATASET.meta.rowsWithNull} baris dengan sel PTN kosong pada 3 provinsi pemekaran baru Papua yang dipertahankan apa adanya.`;

    if (DATASET.meta.sourceUrl) {
      dom.footerSourceUrl.href = DATASET.meta.sourceUrl;
      dom.bpsSourceTopLink.href = DATASET.meta.sourceUrl;
    }
  }

  function populateHighlightDropdown() {
    const rows = getProvinceRows(state.year, 'ALL')
      .map((r) => r.province)
      .sort((a, b) => a.localeCompare(b, 'id'));

    if (!rows.includes(state.highlightProvince) && state.highlightProvince !== 'NONE') {
      state.highlightProvince = 'Jawa Barat';
    }

    dom.highlightSelect.innerHTML = [
      `<option value="NONE"${state.highlightProvince === 'NONE' ? ' selected' : ''}>Tidak ada sorotan</option>`,
      ...rows.map(
        (p) =>
          `<option value="${p}"${p === state.highlightProvince ? ' selected' : ''}>${p}</option>`
      ),
    ].join('');
  }

  // =========================================================================
  // 8. Pembaruan KPI, 4 Chart, Tabel Data Filament, & Insight
  // =========================================================================
  function updateKPIs(isInitialLoad) {
    const curr = getAggregateForYear(state.year, state.region);
    const prevYear = state.year - 1;
    const prev = DATASET.meta.years.includes(prevYear)
      ? getAggregateForYear(prevYear, state.region)
      : null;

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

    const animDur = isInitialLoad ? 1200 : 520;
    animateValue(dom.kpiMhsValue, 'mhs', mhsVal, (v) => nfInt.format(Math.round(v)), animDur);
    animateValue(dom.kpiDosenValue, 'dosen', dosenVal, (v) => nfInt.format(Math.round(v)), animDur);
    animateValue(dom.kpiPtValue, 'pt', ptVal, (v) => nfInt.format(Math.round(v)), animDur);
    animateValue(dom.kpiRasioValue, 'rasio', rasioVal, (v) => `${nfDec1.format(v)} : 1`, animDur);

    const statusLabel = STATUS_META[state.status].short;
    dom.kpiMhsSub.innerHTML = `${statusLabel} · ${formatYoYBadge(mhsVal, prev?.[mhsField], prevYear)}`;
    dom.kpiDosenSub.innerHTML = `${statusLabel} · ${formatYoYBadge(dosenVal, prev?.[dosenField], prevYear)}`;

    if (state.status === 'total') {
      dom.kpiPtSub.innerHTML = `PTN <strong>${nfInt.format(curr.pt_negeri)}</strong> &middot; PTS <strong>${nfInt.format(curr.pt_swasta)}</strong>`;
    } else {
      dom.kpiPtSub.innerHTML = `${statusLabel} · ${formatYoYBadge(ptVal, prev?.[ptField], prevYear)}`;
    }

    const rPtn = curr.dosen_negeri > 0 ? curr.mhs_negeri / curr.dosen_negeri : null;
    const rPts = curr.dosen_swasta > 0 ? curr.mhs_swasta / curr.dosen_swasta : null;
    dom.kpiRasioSub.innerHTML =
      rPtn && rPts
        ? `PTN <strong>${nfDec1.format(rPtn)}</strong> &middot; PTS <strong>${nfDec1.format(rPts)}</strong> mhs/dosen`
        : 'Rata-rata mahasiswa per 1 dosen';
  }

  function getBarChartData() {
    const c = getThemeColors();
    const field = getFieldKey(state.indicator, state.status);
    const rows = getProvinceRows(state.year, state.region)
      .filter((r) => typeof r[field] === 'number')
      .sort((a, b) => b[field] - a[field]);

    const rankMap = new Map(rows.map((r, i) => [r.province, i + 1]));

    let displayed = rows;
    if (state.barMode === 'top12' && rows.length > 12) {
      displayed = rows.slice(0, 12);
      if (
        state.highlightProvince !== 'NONE' &&
        !displayed.some((r) => r.province === state.highlightProvince)
      ) {
        const hl = rows.find((r) => r.province === state.highlightProvince);
        if (hl) displayed = [...displayed, hl];
      }
    }

    currentBarRows = displayed;
    dom.barChartWrap.classList.toggle('is-expanded', state.barMode === 'all' && displayed.length > 16);

    const baseColor =
      state.status === 'negeri' ? c.ptn : state.status === 'swasta' ? c.pts : c.barDefault;

    const labels = displayed.map((r) => `#${rankMap.get(r.province)}  ${r.province}`);
    const values = displayed.map((r) => r[field]);
    const bgColors = displayed.map((r) =>
      r.province === state.highlightProvince ? c.highlight : baseColor
    );

    const indMeta = INDICATOR_META[state.indicator];
    const stMeta = STATUS_META[state.status];
    const top1 = rows[0];
    const hlRow = rows.find((r) => r.province === state.highlightProvince);
    const hlRank = hlRow ? rankMap.get(hlRow.province) : null;

    if (top1) {
      const hlSnippet =
        hlRow && hlRow.province !== top1.province ? ` · ${hlRow.province} #${hlRank}` : '';
      dom.barChartTitle.textContent = `${top1.province} tertinggi untuk ${indMeta.label} ${stMeta.short} ${state.year} (${formatCompact(top1[field])})${hlSnippet}`;
    } else {
      dom.barChartTitle.textContent = `Data ${indMeta.label} (${stMeta.short}) belum tersedia untuk filter ini`;
    }

    dom.barChartSubtitle.textContent =
      displayed.length < rows.length
        ? `Menampilkan ${displayed.length} dari ${rows.length} provinsi (${state.region === 'ALL' ? 'Nasional' : state.region}). Klik batang untuk menyorot provinsi.`
        : `Menampilkan seluruh ${displayed.length} provinsi (${state.region === 'ALL' ? 'Nasional' : state.region}). Klik batang untuk menyorot provinsi.`;

    return { labels, values, bgColors, indMeta };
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
    const regionLabel = state.region === 'ALL' ? 'Nasional' : state.region;

    dom.lineChartTitle.textContent = `Tren ${indMeta.label} ${regionLabel} (2018–2025): Total ${dirWord} ${nfDec1.format(Math.abs(pctChange))}%`;
    dom.lineChartSubtitle.textContent = `Garis putus-putus menandai tahun ${state.year}. Klik legend untuk toggle seri.`;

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
    dom.doughnutChartTitle.textContent = `Proporsi ${indMeta.label} (${state.year}): ${dominant}`;
    dom.doughnutChartSubtitle.textContent = `${regionLabel} · Total ${nfInt.format(total)} ${indMeta.unit}.`;

    dom.doughnutStats.innerHTML = `
      <div class="bk-item bk-item--ptn">
        <span class="bk-label">PTN (Negeri)</span>
        <span class="bk-value">${nfInt.format(ptnVal)} <span class="bk-pct">(${nfDec1.format(ptnPct)}%)</span></span>
      </div>
      <div class="bk-item bk-item--pts">
        <span class="bk-label">PTS (Swasta)</span>
        <span class="bk-value">${nfInt.format(ptsVal)} <span class="bk-pct">(${nfDec1.format(ptsPct)}%)</span></span>
      </div>
    `;

    return { ptnVal, ptsVal, total, indMeta };
  }

  function getScatterChartData() {
    const c = getThemeColors();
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
          backgroundColor: REGION_COLORS[reg] || c.total,
          borderColor: c.surface,
          borderWidth: 1.5,
          pointRadius: 6,
          pointHoverRadius: 8.5,
        });
      }
    }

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
        backgroundColor: c.highlight,
        borderColor: c.surface,
        borderWidth: 2,
        pointStyle: 'rectRot',
        pointRadius: 9,
        pointHoverRadius: 11,
      });
    }

    const stLabel = STATUS_META[state.status].short;
    const outlierNote = state.includeBantenInScatter ? '' : ' (tanpa Banten)';
    dom.scatterChartTitle.textContent = `Rasio Dosen vs Mahasiswa (${stLabel}, ${state.year})${outlierNote} · Rerata ${avgRatio ? nfDec1.format(avgRatio) : '—'} mhs/dosen`;

    return { datasets, avgRatio };
  }

  function selectProvince(provinceName) {
    if (!provinceName) return;
    state.highlightProvince = provinceName;
    dom.highlightSelect.value = provinceName;
    updateCharts();
    updateTable();
    updateInsights();
  }

  function buildCharts() {
    const c = getThemeColors();
    Chart.defaults.font.family = "'Instrument Sans', system-ui, sans-serif";
    Chart.defaults.color = c.text;

    const animConfig = prefersReducedMotion ? false : { duration: 850, easing: 'easeOutQuart' };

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
            borderRadius: 4,
            maxBarThickness: 24,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        animation: animConfig,
        onClick(_evt, elements) {
          if (elements.length > 0 && currentBarRows[elements[0].index]) {
            selectProvince(currentBarRows[elements[0].index].province);
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: c.tooltipBg,
            bodyFont: { family: "'JetBrains Mono', monospace", size: 12 },
            padding: 10,
            cornerRadius: 6,
            callbacks: {
              label(ctx) {
                const indMeta = INDICATOR_META[state.indicator];
                return ` ${nfInt.format(ctx.parsed.x)} ${indMeta.unit}`;
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: c.grid },
            border: { color: c.border },
            title: {
              display: true,
              text: `${barInit.indMeta.fullLabel} (${barInit.indMeta.unit})`,
              color: c.text,
              font: { weight: '600', size: 12 },
            },
            ticks: {
              color: c.muted,
              font: { family: "'JetBrains Mono', monospace", size: 11 },
              callback: (v) => formatCompact(v),
            },
          },
          y: {
            grid: { display: false },
            border: { color: c.border },
            ticks: { color: c.text, font: { size: 11.5, weight: '500' } },
          },
        },
      },
    });

    // --- Chart 2: Line Tren Tahunan ---
    const lineInit = getLineChartData();
    charts.line = new Chart(document.getElementById('lineChart'), {
      type: 'line',
      plugins: [lineActiveYearPlugin],
      data: {
        labels: lineInit.years,
        datasets: [
          {
            label: 'Total (PTN + PTS)',
            data: lineInit.seriesTotal,
            borderColor: c.total,
            backgroundColor: c.total,
            borderWidth: 2.2,
            pointRadius: 3.5,
            pointHoverRadius: 6,
            tension: 0.25,
            spanGaps: true,
            fill: false,
          },
          {
            label: 'PTN (Negeri)',
            data: lineInit.seriesPtn,
            borderColor: c.ptn,
            backgroundColor: c.ptn,
            borderWidth: 2.2,
            pointRadius: 3.5,
            pointHoverRadius: 6,
            tension: 0.25,
            spanGaps: true,
            fill: false,
          },
          {
            label: 'PTS (Swasta)',
            data: lineInit.seriesPts,
            borderColor: c.pts,
            backgroundColor: c.pts,
            borderWidth: 2.2,
            pointRadius: 3.5,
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
          activeYear: state.year,
          legend: {
            position: 'bottom',
            labels: { color: c.text, usePointStyle: true, boxWidth: 8, padding: 14, font: { weight: '600', size: 12 } },
          },
          tooltip: {
            backgroundColor: c.tooltipBg,
            bodyFont: { family: "'JetBrains Mono', monospace", size: 12 },
            padding: 10,
            cornerRadius: 6,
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
            border: { color: c.border },
            ticks: { color: c.muted, font: { family: "'JetBrains Mono', monospace", size: 11 } },
            title: { display: true, text: 'Tahun', color: c.text, font: { weight: '600', size: 12 } },
          },
          y: {
            beginAtZero: true,
            grid: { color: c.grid },
            border: { color: c.border },
            title: {
              display: true,
              text: `${lineInit.indMeta.fullLabel} (${lineInit.indMeta.unit})`,
              color: c.text,
              font: { weight: '600', size: 12 },
            },
            ticks: {
              color: c.muted,
              font: { family: "'JetBrains Mono', monospace", size: 11 },
              callback: (v) => formatCompact(v),
            },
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
            backgroundColor: [c.ptn, c.pts],
            borderColor: c.surface,
            borderWidth: 3,
            hoverOffset: 7,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        animation: animConfig,
        plugins: {
          centerInfo: { topLabel: dInit.indMeta.label, mainValue: formatCompact(dInit.total) },
          legend: {
            position: 'bottom',
            labels: { color: c.text, usePointStyle: true, boxWidth: 8, padding: 14, font: { weight: '600', size: 12 } },
          },
          tooltip: {
            backgroundColor: c.tooltipBg,
            bodyFont: { family: "'JetBrains Mono', monospace", size: 12 },
            padding: 10,
            cornerRadius: 6,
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
      data: { datasets: sInit.datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: animConfig,
        onClick(_evt, elements) {
          if (elements.length > 0) {
            const el = elements[0];
            const pt = charts.scatter.data.datasets[el.datasetIndex]?.data[el.index];
            if (pt?.province) selectProvince(pt.province);
          }
        },
        plugins: {
          avgRatioLine: { ratio: sInit.avgRatio },
          legend: {
            position: 'bottom',
            labels: { color: c.text, usePointStyle: true, boxWidth: 8, padding: 14, font: { weight: '600', size: 12 } },
          },
          tooltip: {
            backgroundColor: c.tooltipBg,
            bodyFont: { family: "'JetBrains Mono', monospace", size: 11.5 },
            padding: 11,
            cornerRadius: 6,
            callbacks: {
              title(items) {
                const raw = items[0]?.raw;
                return raw ? `${raw.province} — ${raw.region}` : '';
              },
              label(ctx) {
                const p = ctx.raw;
                return [
                  ` Dosen     : ${nfInt.format(p.x)} orang`,
                  ` Mahasiswa : ${nfInt.format(p.y)} orang`,
                  ` Kampus    : ${p.ptCount !== null ? nfInt.format(p.ptCount) + ' unit' : '—'}`,
                  ` Rasio     : ${nfDec1.format(p.ratio)} mhs/dosen`,
                ];
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: c.grid },
            border: { color: c.border },
            title: { display: true, text: 'Jumlah Dosen (orang)', color: c.text, font: { weight: '600', size: 12 } },
            ticks: {
              color: c.muted,
              font: { family: "'JetBrains Mono', monospace", size: 11 },
              callback: (v) => formatCompact(v),
            },
          },
          y: {
            beginAtZero: true,
            grid: { color: c.grid },
            border: { color: c.border },
            title: { display: true, text: 'Jumlah Mahasiswa (orang)', color: c.text, font: { weight: '600', size: 12 } },
            ticks: {
              color: c.muted,
              font: { family: "'JetBrains Mono', monospace", size: 11 },
              callback: (v) => formatCompact(v),
            },
          },
        },
      },
    });
  }

  function updateCharts() {
    const barData = getBarChartData();
    charts.bar.data.labels = barData.labels;
    charts.bar.data.datasets[0].label = barData.indMeta.fullLabel;
    charts.bar.data.datasets[0].data = barData.values;
    charts.bar.data.datasets[0].backgroundColor = barData.bgColors;
    charts.bar.options.scales.x.title.text = `${barData.indMeta.fullLabel} (${barData.indMeta.unit})`;
    charts.bar.resize();
    charts.bar.update();

    const lineVisibility = charts.line.data.datasets.map((_, idx) =>
      charts.line.isDatasetVisible(idx)
    );
    const lineData = getLineChartData();
    charts.line.data.labels = lineData.years;
    charts.line.data.datasets[0].data = lineData.seriesTotal;
    charts.line.data.datasets[1].data = lineData.seriesPtn;
    charts.line.data.datasets[2].data = lineData.seriesPts;
    charts.line.options.plugins.activeYear = state.year;
    charts.line.options.scales.y.title.text = `${lineData.indMeta.fullLabel} (${lineData.indMeta.unit})`;
    lineVisibility.forEach((vis, idx) => charts.line.setDatasetVisibility(idx, vis));
    charts.line.update();

    const dData = getDoughnutChartData();
    charts.doughnut.data.datasets[0].data = [dData.ptnVal, dData.ptsVal];
    charts.doughnut.options.plugins.centerInfo = {
      topLabel: dData.indMeta.label,
      mainValue: formatCompact(dData.total),
    };
    charts.doughnut.update();

    const sData = getScatterChartData();
    charts.scatter.data.datasets = sData.datasets;
    charts.scatter.options.plugins.avgRatioLine = { ratio: sData.avgRatio };
    charts.scatter.update();
  }

  // =========================================================================
  // 9. Filament Interactive Data Table (Search, Sort, Row Highlight, Export CSV)
  // =========================================================================
  function updateTable() {
    const ptField = getFieldKey('pt', state.status);
    const dosenField = getFieldKey('dosen', state.status);
    const mhsField = getFieldKey('mhs', state.status);
    const query = state.tableSearch.trim().toLowerCase();

    const baseRows = getProvinceRows(state.year, state.region);
    dom.navRowBadge.textContent = String(baseRows.length);

    const mapped = baseRows
      .map((r) => {
        const pt = r[ptField];
        const dosen = r[dosenField];
        const mhs = r[mhsField];
        const rasio = typeof mhs === 'number' && typeof dosen === 'number' && dosen > 0
          ? Number((mhs / dosen).toFixed(2))
          : null;
        return { province: r.province, region: r.region, pt, dosen, mhs, rasio };
      })
      .filter(
        (r) =>
          !query ||
          r.province.toLowerCase().includes(query) ||
          r.region.toLowerCase().includes(query)
      );

    const dir = state.tableSortDir === 'asc' ? 1 : -1;
    const key = state.tableSortBy;
    mapped.sort((a, b) => {
      const av = a[key];
      const bv = b[key];
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      if (typeof av === 'string') return av.localeCompare(bv, 'id') * dir;
      return (av - bv) * dir;
    });

    currentTableRows = mapped;

    if (mapped.length === 0) {
      dom.provinceTableBody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:1.5rem;">Tidak ada provinsi yang cocok dengan pencarian "${state.tableSearch}".</td></tr>`;
    } else {
      dom.provinceTableBody.innerHTML = mapped
        .map((r, i) => {
          const isHl = r.province === state.highlightProvince;
          return `
            <tr data-province="${r.province}" class="${isHl ? 'is-highlighted' : ''}">
              <td class="col-rank">${i + 1}</td>
              <td class="prov-cell">${r.province}</td>
              <td><span class="region-pill">${r.region}</span></td>
              <td class="num">${r.pt !== null ? nfInt.format(r.pt) : '—'}</td>
              <td class="num">${r.dosen !== null ? nfInt.format(r.dosen) : '—'}</td>
              <td class="num"><strong>${r.mhs !== null ? nfInt.format(r.mhs) : '—'}</strong></td>
              <td class="num ratio-cell">${r.rasio !== null ? nfDec2.format(r.rasio) : '—'}</td>
            </tr>
          `;
        })
        .join('');
    }

    const stLabel = STATUS_META[state.status].short;
    dom.tableFooterInfo.innerHTML = `<span>Menampilkan <strong>${mapped.length}</strong> dari ${baseRows.length} provinsi &middot; Tahun ${state.year} (${stLabel})</span><span>Tanda "—" menandakan data tidak tersedia di BPS</span>`;
  }

  function exportActiveTableCsv() {
    const headers = ['Peringkat', 'Provinsi', 'Wilayah', 'Perguruan_Tinggi', 'Dosen', 'Mahasiswa', 'Rasio_Mhs_Per_Dosen'];
    const lines = [
      headers.join(','),
      ...currentTableRows.map((r, idx) =>
        [
          idx + 1,
          `"${r.province}"`,
          `"${r.region}"`,
          r.pt ?? '',
          r.dosen ?? '',
          r.mhs ?? '',
          r.rasio ?? '',
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bps-pendidikan-tinggi-${state.year}-${state.status}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // =========================================================================
  // 10. Ringkasan Insight Otomatis Berbasis Data Nyata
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
        `<strong>Tertinggi &amp; Terendah (${state.year}):</strong> <strong>${top.province}</strong> memimpin dengan <strong>${nfInt.format(top[field])} ${indMeta.unit}</strong> (${nfDec1.format(topShare)}% dari ${regionLabel})${bantenHint}, sedangkan terendah adalah <strong>${low.province}</strong> sebanyak <strong>${nfInt.format(low[field])} ${indMeta.unit}</strong>.`
      );
    }

    if (state.region === 'ALL') {
      const jawaTotal = getProvinceRows(state.year, 'Jawa').reduce(
        (s, r) => s + (typeof r[field] === 'number' ? r[field] : 0),
        0
      );
      const natTotal = aggNow[field] || 0;
      const jawaPct = natTotal > 0 ? (jawaTotal / natTotal) * 100 : 0;
      insights.push(
        `<strong>Konsentrasi Pulau Jawa:</strong> Sebanyak <strong>${nfDec1.format(jawaPct)}%</strong> (${nfInt.format(jawaTotal)} ${indMeta.unit}) dari total ${indMeta.label.toLowerCase()} ${stMeta.short} nasional tahun ${state.year} berada di 6 provinsi Pulau Jawa.`
      );
    } else if (state.highlightProvince !== 'NONE') {
      const hlIdx = rows.findIndex((r) => r.province === state.highlightProvince);
      if (hlIdx !== -1) {
        const hl = rows[hlIdx];
        insights.push(
          `<strong>Posisi ${hl.province}:</strong> Peringkat <strong>#${hlIdx + 1}</strong> dari ${rows.length} provinsi di ${regionLabel} dengan <strong>${nfInt.format(hl[field])} ${indMeta.unit}</strong> dan rasio <strong>${hl.rasio_mhs_dosen ? nfDec1.format(hl.rasio_mhs_dosen) : '—'} mhs/dosen</strong>.`
        );
      }
    }

    const ptnStart = agg2018[`${state.indicator}_negeri`];
    const ptnEnd = agg2025[`${state.indicator}_negeri`];
    const ptsStart = agg2018[`${state.indicator}_swasta`];
    const ptsEnd = agg2025[`${state.indicator}_swasta`];
    const ptnGrowth = ptnStart > 0 ? ((ptnEnd - ptnStart) / ptnStart) * 100 : 0;
    const ptsGrowth = ptsStart > 0 ? ((ptsEnd - ptsStart) / ptsStart) * 100 : 0;
    insights.push(
      `<strong>Pergeseran 2018–2025 (${regionLabel}):</strong> ${indMeta.label} PTN berubah <strong>${ptnGrowth >= 0 ? '+' : ''}${nfDec1.format(ptnGrowth)}%</strong> (${nfInt.format(ptnStart)} &rarr; ${nfInt.format(ptnEnd)}), sedangkan PTS berubah <strong>${ptsGrowth >= 0 ? '+' : ''}${nfDec1.format(ptsGrowth)}%</strong> (${nfInt.format(ptsStart)} &rarr; ${nfInt.format(ptsEnd)}).`
    );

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
        `<strong>Sorotan — ${hlRowAll.province} (${state.year}):</strong> Peringkat <strong>#${hlRank}</strong> nasional dengan <strong>${hlVal !== null ? nfInt.format(hlVal) + ' ' + indMeta.unit : 'data kosong'}</strong>, rasio <strong>${hlRowAll.rasio_mhs_dosen ? nfDec1.format(hlRowAll.rasio_mhs_dosen) : '—'} mhs/dosen</strong>, dan <strong>${nfInt.format(hlRowAll.pt_total || 0)} kampus</strong>.`
      );
    } else if (nullPtnProvs.length > 0) {
      insights.push(
        `<strong>Provinsi Pemekaran Baru:</strong> Pada ${state.year}, <strong>${nullPtnProvs.length} provinsi</strong> (${nullPtnProvs.map((r) => r.province).join(', ')}) belum tercatat memiliki PTN di bawah Kemendiktisaintek sehingga akses kuliah ditopang PTS.`
      );
    }

    dom.insightList.innerHTML = insights.map((text) => `<li>${text}</li>`).join('');
  }

  // =========================================================================
  // 11. Navigasi Sidebar Mobile & Event Listeners
  // =========================================================================
  function openSidebar() {
    dom.sidebar.classList.add('is-open');
    dom.sidebarBackdrop.hidden = false;
  }

  function closeSidebar() {
    dom.sidebar.classList.remove('is-open');
    dom.sidebarBackdrop.hidden = true;
  }

  function refreshAll(isInitial = false) {
    updateKPIs(isInitial);
    updateCharts();
    updateTable();
    updateInsights();
  }

  function bindEvents() {
    dom.openSidebarBtn.addEventListener('click', openSidebar);
    dom.closeSidebarBtn.addEventListener('click', closeSidebar);
    dom.sidebarBackdrop.addEventListener('click', closeSidebar);

    document.querySelectorAll('.nav-item').forEach((link) => {
      link.addEventListener('click', () => {
        document.querySelectorAll('.nav-item').forEach((el) => el.classList.remove('is-active'));
        link.classList.add('is-active');
        closeSidebar();
      });
    });

    dom.themeToggleBtn.addEventListener('click', () => {
      const curr = document.documentElement.getAttribute('data-theme');
      applyTheme(curr === 'dark' ? 'light' : 'dark');
    });

    dom.yearPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.year-btn');
      if (!btn) return;
      stopTimelinePlay();
      state.year = Number(btn.dataset.year);
      syncYearUI();
      populateHighlightDropdown();
      refreshAll();
    });

    dom.yearSelect.addEventListener('change', (e) => {
      stopTimelinePlay();
      state.year = Number(e.target.value);
      syncYearUI();
      populateHighlightDropdown();
      refreshAll();
    });

    dom.playTimelineBtn.addEventListener('click', toggleTimelinePlay);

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
      updateCharts();
      updateTable();
      updateInsights();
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

    dom.tableSearchInput.addEventListener('input', (e) => {
      state.tableSearch = e.target.value;
      updateTable();
    });

    dom.exportCsvBtn.addEventListener('click', exportActiveTableCsv);

    // Sort kolom tabel Filament
    document.querySelectorAll('.sort-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.sort;
        if (state.tableSortBy === key) {
          state.tableSortDir = state.tableSortDir === 'desc' ? 'asc' : 'desc';
        } else {
          state.tableSortBy = key;
          state.tableSortDir = key === 'province' || key === 'region' ? 'asc' : 'desc';
        }
        document.querySelectorAll('.sort-btn').forEach((b) => {
          b.classList.remove('is-sorted');
          b.querySelector('.sort-ind').textContent = '';
        });
        btn.classList.add('is-sorted');
        btn.querySelector('.sort-ind').innerHTML = state.tableSortDir === 'asc' ? '&#9650;' : '&#9660;';
        updateTable();
      });
    });

    // Klik baris tabel langsung menyorot provinsi di seluruh chart
    dom.provinceTableBody.addEventListener('click', (e) => {
      const tr = e.target.closest('tr[data-province]');
      if (tr) selectProvince(tr.dataset.province);
    });

    dom.resetFilterBtn.addEventListener('click', () => {
      stopTimelinePlay();
      state.year = 2025;
      state.indicator = 'mhs';
      state.status = 'total';
      state.region = 'ALL';
      state.highlightProvince = 'Jawa Barat';
      state.barMode = 'top12';
      state.includeBantenInScatter = true;
      state.tableSearch = '';

      syncYearUI();
      dom.indicatorSelect.value = 'mhs';
      dom.statusSelect.value = 'total';
      dom.regionSelect.value = 'ALL';
      dom.includeBantenToggle.checked = true;
      dom.tableSearchInput.value = '';
      dom.barModeTop.classList.add('is-active');
      dom.barModeTop.setAttribute('aria-pressed', 'true');
      dom.barModeAll.classList.remove('is-active');
      dom.barModeAll.setAttribute('aria-pressed', 'false');

      populateHighlightDropdown();
      charts.line.data.datasets.forEach((_, idx) => charts.line.setDatasetVisibility(idx, true));
      refreshAll();
    });
  }

  // Mulai aplikasi
  initTheme();
  initControlsAndMeta();
  buildCharts();
  bindEvents();
  updateKPIs(true);
  updateTable();
  updateInsights();
})();
