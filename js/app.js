// ─── STATE ────────────────────────────────────────────────────────────────────
let ALL_DATA = [];
let FILTERED  = [];
let sortCol   = 'date';
let sortDir   = 'desc';
let currentPage = 1;
const PAGE_SIZE  = 10;
let tableSearch  = '';

// ─── CHART INSTANCES ──────────────────────────────────────────────────────────
let charts = {};

// ─── PALETTE ──────────────────────────────────────────────────────────────────
const PALETTE = {
  red:    '#ff4444',
  amber:  '#f59e0b',
  green:  '#22c55e',
  blue:   '#3b82f6',
  purple: '#a855f7',
  teal:   '#14b8a6',
  rose:   '#fb7185',
  orange: '#f97316',
  muted:  '#64748b',
};

const CAT_COLORS = {
  Billing:   PALETTE.red,
  Technical: PALETTE.blue,
  Delivery:  PALETTE.amber,
  Product:   PALETTE.purple,
  Support:   PALETTE.teal,
};

const STATUS_COLORS = {
  Open:        PALETTE.red,
  'In Progress': PALETTE.amber,
  Resolved:    PALETTE.green,
  Closed:      PALETTE.muted,
};

const PRIORITY_COLORS = {
  Critical: PALETTE.red,
  High:     PALETTE.orange,
  Medium:   PALETTE.blue,
  Low:      PALETTE.muted,
};

const SENTIMENT_COLORS = {
  Negative: PALETTE.red,
  Neutral:  PALETTE.muted,
  Positive: PALETTE.green,
};

const REGION_COLORS = {
  North: PALETTE.blue,
  South: PALETTE.purple,
  East:  PALETTE.teal,
  West:  PALETTE.orange,
};

// ─── CHART.JS DEFAULTS ────────────────────────────────────────────────────────
Chart.defaults.color          = '#64748b';
Chart.defaults.font.family    = "'Space Mono', monospace";
Chart.defaults.font.size      = 11;
Chart.defaults.borderColor    = '#252a38';
Chart.defaults.plugins.legend.labels.boxWidth  = 10;
Chart.defaults.plugins.legend.labels.padding   = 14;
Chart.defaults.plugins.tooltip.backgroundColor = '#1a1e28';
Chart.defaults.plugins.tooltip.borderColor     = '#252a38';
Chart.defaults.plugins.tooltip.borderWidth     = 1;
Chart.defaults.plugins.tooltip.titleColor      = '#e2e8f0';
Chart.defaults.plugins.tooltip.bodyColor       = '#94a3b8';
Chart.defaults.plugins.tooltip.padding         = 10;
Chart.defaults.plugins.tooltip.cornerRadius    = 4;

// ─── INIT ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  ALL_DATA = await loadData();
  populateFilterOptions();
  setDefaultDateRange();
  applyFilters();
  bindEvents();
  setInterval(updateTimestamp, 1000);
});

// ─── LOAD DATA ────────────────────────────────────────────────────────────────
async function loadData() {
  try {
    const res = await fetch('data/complaints.json');
    return await res.json();
  } catch (e) {
    console.error('Failed to load complaints.json', e);
    return [];
  }
}

// ─── POPULATE DROPDOWNS ───────────────────────────────────────────────────────
function populateFilterOptions() {
  const fields = ['category', 'status', 'priority', 'region', 'department', 'sentiment'];
  fields.forEach(field => {
    const sel = document.getElementById(`filter-${field}`);
    if (!sel) return;
    const unique = [...new Set(ALL_DATA.map(d => d[field]))].sort();
    unique.forEach(v => {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      sel.appendChild(opt);
    });
  });
}

function setDefaultDateRange() {
  const dates = ALL_DATA.map(d => d.date).sort();
  if (!dates.length) return;
  document.getElementById('filter-date-from').value = dates[0];
  document.getElementById('filter-date-to').value   = dates[dates.length - 1];
}

// ─── BIND EVENTS ──────────────────────────────────────────────────────────────
function bindEvents() {
  document.getElementById('btn-apply').addEventListener('click', applyFilters);
  document.getElementById('btn-reset').addEventListener('click', resetFilters);
  document.getElementById('table-search').addEventListener('input', e => {
    tableSearch = e.target.value.toLowerCase();
    currentPage = 1;
    renderTable();
  });

  // Table sort
  document.querySelectorAll('th[data-col]').forEach(th => {
    th.addEventListener('click', () => {
      const col = th.dataset.col;
      if (sortCol === col) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
      else { sortCol = col; sortDir = 'asc'; }
      document.querySelectorAll('th[data-col]').forEach(t => t.classList.remove('sort-asc','sort-desc'));
      th.classList.add(sortDir === 'asc' ? 'sort-asc' : 'sort-desc');
      renderTable();
    });
  });

  document.getElementById('export-csv').addEventListener('click', exportCSV);
}

// ─── APPLY / RESET FILTERS ────────────────────────────────────────────────────
function applyFilters() {
  const get = id => document.getElementById(id).value;
  const from     = get('filter-date-from');
  const to       = get('filter-date-to');
  const category = get('filter-category');
  const status   = get('filter-status');
  const priority = get('filter-priority');
  const region   = get('filter-region');
  const dept     = get('filter-department');
  const sent     = get('filter-sentiment');

  FILTERED = ALL_DATA.filter(d => {
    if (from && d.date < from) return false;
    if (to   && d.date > to)   return false;
    if (category && d.category   !== category) return false;
    if (status   && d.status     !== status)   return false;
    if (priority && d.priority   !== priority) return false;
    if (region   && d.region     !== region)   return false;
    if (dept     && d.department !== dept)     return false;
    if (sent     && d.sentiment  !== sent)     return false;
    return true;
  });

  currentPage = 1;
  updateKPIs();
  updateSidebarStats();
  renderAllCharts();
  renderTable();
}

function resetFilters() {
  ['filter-category','filter-status','filter-priority',
   'filter-region','filter-department','filter-sentiment'].forEach(id => {
    document.getElementById(id).value = '';
  });
  setDefaultDateRange();
  tableSearch = '';
  document.getElementById('table-search').value = '';
  applyFilters();
}

// ─── KPI CARDS ────────────────────────────────────────────────────────────────
function updateKPIs() {
  const total      = FILTERED.length;
  const open       = FILTERED.filter(d => d.status === 'Open').length;
  const critical   = FILTERED.filter(d => d.priority === 'Critical').length;
  const resolved   = FILTERED.filter(d => d.resolution_days !== null);
  const avgRes     = resolved.length
    ? (resolved.reduce((a,b) => a + b.resolution_days, 0) / resolved.length).toFixed(1)
    : '—';
  const negPct     = total
    ? Math.round(FILTERED.filter(d => d.sentiment === 'Negative').length / total * 100)
    : 0;

  setText('kpi-total',    total);
  setText('kpi-open',     open);
  setText('kpi-critical', critical);
  setText('kpi-avgres',   avgRes === '—' ? '—' : `${avgRes}d`);
  setText('kpi-negpct',   `${negPct}%`);
}

function updateSidebarStats() {
  const total    = FILTERED.length;
  const open     = FILTERED.filter(d => d.status === 'Open').length;
  const critical = FILTERED.filter(d => d.priority === 'Critical').length;
  const resolved = FILTERED.filter(d => d.status === 'Resolved' || d.status === 'Closed').length;
  const resPct   = total ? Math.round(resolved/total*100) : 0;

  setText('ss-total',    total);
  setText('ss-open',     open);
  setText('ss-critical', critical);
  setText('ss-resolved', `${resPct}%`);
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

// ─── CHARTS ───────────────────────────────────────────────────────────────────
function renderAllCharts() {
  renderTrendChart();
  renderStatusDonut();
  renderCategoryBar();
  renderPriorityBar();
  renderRegionBar();
  renderSentimentDonut();
  renderHeatmap();
  renderResolutionChart();
}

function destroyChart(key) {
  if (charts[key]) { charts[key].destroy(); delete charts[key]; }
}

function countBy(data, field) {
  return data.reduce((acc, d) => {
    acc[d[field]] = (acc[d[field]] || 0) + 1;
    return acc;
  }, {});
}

// 1. Monthly Trend (Line)
function renderTrendChart() {
  destroyChart('trend');
  const monthly = {};
  FILTERED.forEach(d => {
    const ym = d.date.slice(0,7);
    if (!monthly[ym]) monthly[ym] = { total:0, open:0, resolved:0 };
    monthly[ym].total++;
    if (d.status === 'Open') monthly[ym].open++;
    if (d.status === 'Resolved' || d.status === 'Closed') monthly[ym].resolved++;
  });

  const labels = Object.keys(monthly).sort();
  const ctx = document.getElementById('chart-trend').getContext('2d');

  const gradTotal = ctx.createLinearGradient(0, 0, 0, 200);
  gradTotal.addColorStop(0, 'rgba(255,68,68,0.3)');
  gradTotal.addColorStop(1, 'rgba(255,68,68,0)');

  const gradRes = ctx.createLinearGradient(0, 0, 0, 200);
  gradRes.addColorStop(0, 'rgba(34,197,94,0.3)');
  gradRes.addColorStop(1, 'rgba(34,197,94,0)');

  charts['trend'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels.map(l => {
        const [y,m] = l.split('-');
        return new Date(y,m-1).toLocaleString('default',{month:'short', year:'2-digit'});
      }),
      datasets: [
        {
          label: 'Total',
          data: labels.map(l => monthly[l].total),
          borderColor: PALETTE.red,
          backgroundColor: gradTotal,
          borderWidth: 2,
          pointBackgroundColor: PALETTE.red,
          pointRadius: 4,
          pointHoverRadius: 6,
          fill: true,
          tension: 0.4,
        },
        {
          label: 'Resolved',
          data: labels.map(l => monthly[l].resolved),
          borderColor: PALETTE.green,
          backgroundColor: gradRes,
          borderWidth: 2,
          pointBackgroundColor: PALETTE.green,
          pointRadius: 4,
          pointHoverRadius: 6,
          fill: true,
          tension: 0.4,
        },
        {
          label: 'Open',
          data: labels.map(l => monthly[l].open),
          borderColor: PALETTE.amber,
          backgroundColor: 'transparent',
          borderWidth: 2,
          borderDash: [4,4],
          pointBackgroundColor: PALETTE.amber,
          pointRadius: 3,
          pointHoverRadius: 5,
          fill: false,
          tension: 0.4,
        },
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'top', align: 'end' } },
      scales: {
        x: { grid: { color: '#252a38' } },
        y: { grid: { color: '#252a38' }, beginAtZero: true, ticks: { stepSize: 1 } },
      },
    }
  });
}

// 2. Status Donut
function renderStatusDonut() {
  destroyChart('status');
  const counts = countBy(FILTERED, 'status');
  const order  = ['Open','In Progress','Resolved','Closed'];
  const labels = order.filter(s => counts[s]);
  const ctx    = document.getElementById('chart-status').getContext('2d');

  charts['status'] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: labels.map(l => counts[l] || 0),
        backgroundColor: labels.map(l => STATUS_COLORS[l] + 'cc'),
        borderColor:     labels.map(l => STATUS_COLORS[l]),
        borderWidth: 1,
        hoverOffset: 6,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: { position: 'bottom' },
        tooltip: { callbacks: {
          label: ctx => ` ${ctx.label}: ${ctx.parsed} (${Math.round(ctx.parsed/FILTERED.length*100)}%)`
        }}
      }
    }
  });
}

// 3. Category Bar (Horizontal)
function renderCategoryBar() {
  destroyChart('category');
  const counts = countBy(FILTERED, 'category');
  const sorted = Object.entries(counts).sort((a,b) => b[1]-a[1]);
  const ctx    = document.getElementById('chart-category').getContext('2d');

  charts['category'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: sorted.map(e => e[0]),
      datasets: [{
        data: sorted.map(e => e[1]),
        backgroundColor: sorted.map(e => (CAT_COLORS[e[0]] || PALETTE.blue) + 'aa'),
        borderColor:     sorted.map(e => CAT_COLORS[e[0]] || PALETTE.blue),
        borderWidth: 1,
        borderRadius: 2,
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: '#252a38' }, beginAtZero: true, ticks: { stepSize: 1 } },
        y: { grid: { display: false } },
      }
    }
  });
}

// 4. Priority Bar
function renderPriorityBar() {
  destroyChart('priority');
  const order  = ['Critical','High','Medium','Low'];
  const counts = countBy(FILTERED, 'priority');
  const labels = order.filter(p => counts[p] !== undefined);
  const ctx    = document.getElementById('chart-priority').getContext('2d');

  charts['priority'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data: labels.map(l => counts[l] || 0),
        backgroundColor: labels.map(l => PRIORITY_COLORS[l] + 'aa'),
        borderColor:     labels.map(l => PRIORITY_COLORS[l]),
        borderWidth: 1,
        borderRadius: 2,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false } },
        y: { grid: { color: '#252a38' }, beginAtZero: true, ticks: { stepSize: 1 } },
      }
    }
  });
}

// 5. Region Bar
function renderRegionBar() {
  destroyChart('region');
  const counts = countBy(FILTERED, 'region');
  const labels = Object.keys(counts).sort();
  const ctx    = document.getElementById('chart-region').getContext('2d');

  charts['region'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data: labels.map(l => counts[l] || 0),
        backgroundColor: labels.map(l => (REGION_COLORS[l] || PALETTE.blue) + 'aa'),
        borderColor:     labels.map(l => REGION_COLORS[l] || PALETTE.blue),
        borderWidth: 1,
        borderRadius: 2,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false } },
        y: { grid: { color: '#252a38' }, beginAtZero: true, ticks: { stepSize: 1 } },
      }
    }
  });
}

// 6. Sentiment Donut
function renderSentimentDonut() {
  destroyChart('sentiment');
  const counts = countBy(FILTERED, 'sentiment');
  const order  = ['Negative','Neutral','Positive'];
  const labels = order.filter(s => counts[s]);
  const ctx    = document.getElementById('chart-sentiment').getContext('2d');

  charts['sentiment'] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: labels.map(l => counts[l] || 0),
        backgroundColor: labels.map(l => SENTIMENT_COLORS[l] + 'bb'),
        borderColor:     labels.map(l => SENTIMENT_COLORS[l]),
        borderWidth: 1,
        hoverOffset: 6,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '65%',
      plugins: {
        legend: { position: 'bottom' },
        tooltip: { callbacks: {
          label: ctx => ` ${ctx.label}: ${ctx.parsed} (${Math.round(ctx.parsed/FILTERED.length*100)}%)`
        }}
      }
    }
  });
}

// 7. Dept × Category Heatmap (simulated via stacked bar)
function renderHeatmap() {
  destroyChart('heatmap');
  const depts = [...new Set(FILTERED.map(d => d.department))].sort();
  const cats  = [...new Set(FILTERED.map(d => d.category))].sort();
  const catColors = Object.values(CAT_COLORS);
  const ctx   = document.getElementById('chart-heatmap').getContext('2d');

  const datasets = cats.map((cat, i) => ({
    label: cat,
    data: depts.map(dept =>
      FILTERED.filter(d => d.department === dept && d.category === cat).length
    ),
    backgroundColor: (CAT_COLORS[cat] || catColors[i % catColors.length]) + 'bb',
    borderColor:     CAT_COLORS[cat] || catColors[i % catColors.length],
    borderWidth: 1,
    borderRadius: 2,
  }));

  charts['heatmap'] = new Chart(ctx, {
    type: 'bar',
    data: { labels: depts, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'top', align: 'end' } },
      scales: {
        x: { stacked: true, grid: { display: false } },
        y: { stacked: true, grid: { color: '#252a38' }, beginAtZero: true, ticks: { stepSize: 1 } },
      }
    }
  });
}

// 8. Avg Resolution Time by Category (Horizontal bar)
function renderResolutionChart() {
  destroyChart('resolution');
  const catRes = {};
  FILTERED.forEach(d => {
    if (d.resolution_days === null) return;
    if (!catRes[d.category]) catRes[d.category] = [];
    catRes[d.category].push(d.resolution_days);
  });

  const cats = Object.keys(catRes).sort((a,b) => {
    const avgA = catRes[a].reduce((s,v) => s+v, 0) / catRes[a].length;
    const avgB = catRes[b].reduce((s,v) => s+v, 0) / catRes[b].length;
    return avgB - avgA;
  });

  const avgs = cats.map(c => +(catRes[c].reduce((s,v) => s+v, 0) / catRes[c].length).toFixed(1));
  const ctx  = document.getElementById('chart-resolution').getContext('2d');

  charts['resolution'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: cats,
      datasets: [{
        label: 'Avg Days',
        data: avgs,
        backgroundColor: cats.map(c => (CAT_COLORS[c] || PALETTE.blue) + 'aa'),
        borderColor:     cats.map(c => CAT_COLORS[c] || PALETTE.blue),
        borderWidth: 1,
        borderRadius: 2,
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false },
        tooltip: { callbacks: { label: ctx => ` Avg ${ctx.parsed.x} days` } }
      },
      scales: {
        x: { grid: { color: '#252a38' }, beginAtZero: true,
             title: { display: true, text: 'Days', color: '#64748b' } },
        y: { grid: { display: false } },
      }
    }
  });
}

// ─── TABLE ────────────────────────────────────────────────────────────────────
function renderTable() {
  let data = [...FILTERED];

  // Search
  if (tableSearch) {
    data = data.filter(d =>
      Object.values(d).some(v => String(v).toLowerCase().includes(tableSearch))
    );
  }

  // Sort
  data.sort((a,b) => {
    let va = a[sortCol] ?? '';
    let vb = b[sortCol] ?? '';
    if (typeof va === 'number') return sortDir === 'asc' ? va-vb : vb-va;
    return sortDir === 'asc'
      ? String(va).localeCompare(String(vb))
      : String(vb).localeCompare(String(va));
  });

  const total  = data.length;
  const pages  = Math.max(1, Math.ceil(total / PAGE_SIZE));
  currentPage  = Math.min(currentPage, pages);
  const slice  = data.slice((currentPage-1)*PAGE_SIZE, currentPage*PAGE_SIZE);

  document.getElementById('table-count').textContent =
    `${total} record${total !== 1 ? 's' : ''}`;

  const tbody = document.getElementById('table-body');
  if (!slice.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="no-data">⚠ No records match the current filters</td></tr>`;
  } else {
    tbody.innerHTML = slice.map(d => `
      <tr>
        <td style="color:#94a3b8;font-size:11px">${d.id}</td>
        <td>${d.date}</td>
        <td><span style="color:${CAT_COLORS[d.category] || '#94a3b8'}">${d.category}</span></td>
        <td>${d.department}</td>
        <td>${priorityBadge(d.priority)}</td>
        <td>${statusBadge(d.status)}</td>
        <td>${sentimentBadge(d.sentiment)}</td>
        <td style="color:${REGION_COLORS[d.region] || '#94a3b8'}">${d.region}</td>
        <td style="text-align:center">${d.resolution_days !== null ? d.resolution_days+'d' : '<span style="color:#64748b">—</span>'}</td>
      </tr>
    `).join('');
  }

  renderPagination(total, pages);
}

function priorityBadge(p) {
  const cls = { Critical:'badge-critical', High:'badge-high', Medium:'badge-medium', Low:'badge-low' };
  const dot = { Critical:'●', High:'●', Medium:'●', Low:'●' };
  return `<span class="badge ${cls[p] || ''}">${dot[p]||''} ${p}</span>`;
}

function statusBadge(s) {
  const cls = { Open:'badge-open', 'In Progress':'badge-progress', Resolved:'badge-resolved', Closed:'badge-closed' };
  return `<span class="badge ${cls[s] || ''}">${s}</span>`;
}

function sentimentBadge(s) {
  const cls = { Negative:'badge-negative', Neutral:'badge-neutral', Positive:'badge-positive' };
  return `<span class="badge ${cls[s] || ''}">${s}</span>`;
}

function renderPagination(total, pages) {
  const start = (currentPage-1)*PAGE_SIZE + 1;
  const end   = Math.min(currentPage*PAGE_SIZE, total);

  document.getElementById('page-info').textContent =
    total ? `${start}–${end} of ${total}` : '0 records';

  const container = document.getElementById('page-btns');
  container.innerHTML = '';

  const addBtn = (label, page, disabled=false, active=false) => {
    const btn = document.createElement('button');
    btn.className = 'page-btn' + (active ? ' active' : '');
    btn.textContent = label;
    btn.disabled = disabled;
    btn.addEventListener('click', () => { currentPage = page; renderTable(); });
    container.appendChild(btn);
  };

  addBtn('‹', currentPage-1, currentPage === 1);

  const window2 = 2;
  let first = Math.max(1, currentPage - window2);
  let last  = Math.min(pages, currentPage + window2);

  if (first > 1) { addBtn('1', 1); if (first > 2) addBtn('…', currentPage, true); }
  for (let p = first; p <= last; p++) addBtn(p, p, false, p === currentPage);
  if (last < pages) { if (last < pages-1) addBtn('…', currentPage, true); addBtn(pages, pages); }

  addBtn('›', currentPage+1, currentPage === pages);
}

// ─── EXPORT CSV ───────────────────────────────────────────────────────────────
function exportCSV() {
  const headers = ['ID','Date','Category','Department','Priority','Status','Sentiment','Region','Resolution Days'];
  const rows = FILTERED.map(d => [
    d.id, d.date, d.category, d.department,
    d.priority, d.status, d.sentiment, d.region,
    d.resolution_days ?? ''
  ]);
  const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `complaints_export_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── LIVE TIMESTAMP ───────────────────────────────────────────────────────────
function updateTimestamp() {
  const el = document.getElementById('last-updated');
  if (el) el.textContent = new Date().toLocaleTimeString();
}
