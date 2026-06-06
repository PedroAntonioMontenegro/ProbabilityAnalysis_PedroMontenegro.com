/* ─────────────────────────────────────────────────────────────────────────────
   ProbViz — app.js
   ───────────────────────────────────────────────────────────────────────────── */

// ─────────────────────────────────────────────────────────────────────────────
//  STATE
// ─────────────────────────────────────────────────────────────────────────────
let currentMode = 'sim';
let currentDist = 'uniform';
let probType = 'below';
let simChart = null;
let dataChart = null;
let uploadedData = [];

const params = {
  uniform:    { a: 0, b: 1 },
  triangular: { a: 0, b: 1, c: 0.5 },
  linear:     { a: 0, b: 1, slope: 'increasing' },
  piecewise:  { a: 0, split: 2, b: 5 },
  normal:     { mu: 0, sigma: 1 }
};

// ─────────────────────────────────────────────────────────────────────────────
//  MODE SWITCH
// ─────────────────────────────────────────────────────────────────────────────
function switchMode(mode) {
  currentMode = mode;
  document.getElementById('btn-sim').classList.toggle('active', mode === 'sim');
  document.getElementById('btn-data').classList.toggle('active', mode === 'data');
  document.getElementById('sim-controls').classList.toggle('hidden', mode !== 'sim');
  document.getElementById('data-controls').classList.toggle('hidden', mode !== 'data');
  document.getElementById('sim-page').classList.toggle('hidden', mode !== 'sim');
  document.getElementById('data-page').classList.toggle('hidden', mode !== 'data');
}

// ─────────────────────────────────────────────────────────────────────────────
//  PARAMETER PANELS
// ─────────────────────────────────────────────────────────────────────────────
const distParamHTML = {
  uniform: () => `
    <div class="field-row"><div class="field-label">Lower endpoint (a)</div>
    <input type="number" id="p-a" value="${params.uniform.a}" step="0.1" oninput="readParams()"/></div>
    <div class="field-row"><div class="field-label">Upper endpoint (b)</div>
    <input type="number" id="p-b" value="${params.uniform.b}" step="0.1" oninput="readParams()"/></div>`,

  triangular: () => `
    <div class="field-row"><div class="field-label">Lower endpoint (a)</div>
    <input type="number" id="p-a" value="${params.triangular.a}" step="0.1" oninput="readParams()"/></div>
    <div class="field-row"><div class="field-label">Upper endpoint (b)</div>
    <input type="number" id="p-b" value="${params.triangular.b}" step="0.1" oninput="readParams()"/></div>
    <div class="field-row"><div class="field-label">Mode (c), a ≤ c ≤ b</div>
    <input type="number" id="p-c" value="${params.triangular.c}" step="0.1" oninput="readParams()"/></div>`,

  linear: () => `
    <div class="field-row"><div class="field-label">Lower endpoint (a)</div>
    <input type="number" id="p-a" value="${params.linear.a}" step="0.1" oninput="readParams()"/></div>
    <div class="field-row"><div class="field-label">Upper endpoint (b)</div>
    <input type="number" id="p-b" value="${params.linear.b}" step="0.1" oninput="readParams()"/></div>
    <div class="field-row"><div class="field-label">Slope Direction</div>
    <select id="p-slope" onchange="readParams()">
      <option value="increasing" ${params.linear.slope === 'increasing' ? 'selected' : ''}>Increasing</option>
      <option value="decreasing" ${params.linear.slope === 'decreasing' ? 'selected' : ''}>Decreasing</option>
    </select></div>`,

  piecewise: () => `
    <div class="field-row"><div class="field-label">Start (a)</div>
    <input type="number" id="p-a" value="${params.piecewise.a}" step="0.1" oninput="readParams()"/></div>
    <div class="field-row"><div class="field-label">Split point</div>
    <input type="number" id="p-split" value="${params.piecewise.split}" step="0.1" oninput="readParams()"/></div>
    <div class="field-row"><div class="field-label">End (b)</div>
    <input type="number" id="p-b" value="${params.piecewise.b}" step="0.1" oninput="readParams()"/></div>`,

  normal: () => `
    <div class="field-row"><div class="field-label">Mean (μ)</div>
    <input type="number" id="p-mu" value="${params.normal.mu}" step="0.1" oninput="readParams()"/></div>
    <div class="field-row"><div class="field-label">Std Deviation (σ)</div>
    <input type="number" id="p-sigma" value="${params.normal.sigma}" step="0.01" min="0.01" oninput="readParams()"/></div>`
};

function onDistChange() {
  currentDist = document.getElementById('dist-select').value;
  renderParamPanel();
  fullUpdate();
}

function renderParamPanel() {
  const sec = document.getElementById('params-section');
  sec.innerHTML = `<div class="section-label">Parameters</div>` + distParamHTML[currentDist]();
}

function readParams() {
  const g  = id => { const el = document.getElementById(id); return el ? parseFloat(el.value) : null; };
  const gs = id => { const el = document.getElementById(id); return el ? el.value : null; };

  if (currentDist === 'uniform') {
    params.uniform.a = g('p-a') ?? 0;
    params.uniform.b = g('p-b') ?? 1;
    if (params.uniform.b <= params.uniform.a) params.uniform.b = params.uniform.a + 0.001;

  } else if (currentDist === 'triangular') {
    params.triangular.a = g('p-a') ?? 0;
    params.triangular.b = g('p-b') ?? 1;
    params.triangular.c = g('p-c') ?? 0.5;
    params.triangular.c = Math.min(Math.max(params.triangular.c, params.triangular.a), params.triangular.b);

  } else if (currentDist === 'linear') {
    params.linear.a     = g('p-a') ?? 0;
    params.linear.b     = g('p-b') ?? 1;
    params.linear.slope = gs('p-slope') ?? 'increasing';
    if (params.linear.b <= params.linear.a) params.linear.b = params.linear.a + 0.001;

  } else if (currentDist === 'piecewise') {
    params.piecewise.a     = g('p-a')     ?? 0;
    params.piecewise.split = g('p-split') ?? 2;
    params.piecewise.b     = g('p-b')     ?? 5;
    if (params.piecewise.split <= params.piecewise.a) params.piecewise.split = params.piecewise.a + 0.001;
    if (params.piecewise.b <= params.piecewise.split) params.piecewise.b = params.piecewise.split + 0.001;

  } else if (currentDist === 'normal') {
    params.normal.mu    = g('p-mu')    ?? 0;
    params.normal.sigma = Math.max(g('p-sigma') ?? 1, 0.01);
  }

  fullUpdate();
}

// ─────────────────────────────────────────────────────────────────────────────
//  PDF / CDF FUNCTIONS
// ─────────────────────────────────────────────────────────────────────────────

/* Uniform */
function pdfUniform(x) {
  const {a, b} = params.uniform;
  return (x >= a && x <= b) ? 1 / (b - a) : 0;
}
function cdfUniform(x) {
  const {a, b} = params.uniform;
  if (x <= a) return 0; if (x >= b) return 1;
  return (x - a) / (b - a);
}

/* Triangular */
function pdfTriangular(x) {
  const {a, b, c} = params.triangular;
  if (x < a || x > b) return 0;
  if (x <= c) return 2*(x-a) / ((b-a)*(c-a));
  return 2*(b-x) / ((b-a)*(b-c));
}
function cdfTriangular(x) {
  const {a, b, c} = params.triangular;
  if (x <= a) return 0; if (x >= b) return 1;
  if (x <= c) return Math.pow(x-a, 2) / ((b-a)*(c-a));
  return 1 - Math.pow(b-x, 2) / ((b-a)*(b-c));
}

/* Linear — f(x) integrates to 1 on [a,b]
   Increasing: f(x) = 2(x−a)/(b−a)²
   Decreasing: f(x) = 2(b−x)/(b−a)² */
function pdfLinear(x) {
  const {a, b, slope} = params.linear;
  if (x < a || x > b) return 0;
  const L = b - a;
  return slope === 'increasing' ? 2*(x-a)/(L*L) : 2*(b-x)/(L*L);
}
function cdfLinear(x) {
  const {a, b, slope} = params.linear;
  if (x <= a) return 0; if (x >= b) return 1;
  const L = b - a;
  return slope === 'increasing' ? Math.pow(x-a,2)/(L*L) : 1 - Math.pow(b-x,2)/(L*L);
}

/* Piecewise — two uniform pieces, h1 = 2·h2, total area = 1 */
function getPiecewiseHeights() {
  const {a, split, b} = params.piecewise;
  const L1 = split - a, L2 = b - split;
  const h2 = 1 / (2*L1 + L2);
  return { h1: 2*h2, h2 };
}
function pdfPiecewise(x) {
  const {a, split, b} = params.piecewise;
  const {h1, h2} = getPiecewiseHeights();
  if (x < a || x > b) return 0;
  return x <= split ? h1 : h2;
}
function cdfPiecewise(x) {
  const {a, split, b} = params.piecewise;
  const {h1, h2} = getPiecewiseHeights();
  if (x <= a) return 0; if (x >= b) return 1;
  if (x <= split) return h1*(x-a);
  return h1*(split-a) + h2*(x-split);
}

/* Normal */
const SQRT2PI = Math.sqrt(2 * Math.PI);
function pdfNormal(x) {
  const {mu, sigma} = params.normal;
  return Math.exp(-0.5 * Math.pow((x-mu)/sigma, 2)) / (sigma * SQRT2PI);
}
function cdfNormal(x) {
  const {mu, sigma} = params.normal;
  return 0.5 * (1 + erf((x-mu) / (sigma * Math.SQRT2)));
}
function erf(z) {
  const t    = 1 / (1 + 0.3275911 * Math.abs(z));
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const val  = 1 - poly * Math.exp(-z * z);
  return z >= 0 ? val : -val;
}

/* Lookup helpers */
function getPDF(dist) {
  return { uniform: pdfUniform, triangular: pdfTriangular, linear: pdfLinear, piecewise: pdfPiecewise, normal: pdfNormal }[dist];
}
function getCDF(dist) {
  return { uniform: cdfUniform, triangular: cdfTriangular, linear: cdfLinear, piecewise: cdfPiecewise, normal: cdfNormal }[dist];
}

function getSupport(dist) {
  if (dist === 'uniform')    { const {a,b} = params.uniform;    return [a - 0.2*(b-a), b + 0.2*(b-a)]; }
  if (dist === 'triangular') { const {a,b} = params.triangular; return [a - 0.1*(b-a), b + 0.1*(b-a)]; }
  if (dist === 'linear')     { const {a,b} = params.linear;     return [a - 0.1*(b-a), b + 0.1*(b-a)]; }
  if (dist === 'piecewise')  { const {a,b} = params.piecewise;  return [a - 0.1*(b-a), b + 0.1*(b-a)]; }
  if (dist === 'normal')     { const {mu,sigma} = params.normal; return [mu - 4*sigma, mu + 4*sigma]; }
}

// ─────────────────────────────────────────────────────────────────────────────
//  STATISTICS
// ─────────────────────────────────────────────────────────────────────────────
function getStats(dist) {
  if (dist === 'uniform') {
    const {a,b} = params.uniform;
    const mean = (a+b)/2, variance = Math.pow(b-a,2)/12;
    return { mean, variance, sd: Math.sqrt(variance), support: `[${a}, ${b}]` };
  }
  if (dist === 'triangular') {
    const {a,b,c} = params.triangular;
    const mean = (a+b+c)/3, variance = (a*a+b*b+c*c-a*b-a*c-b*c)/18;
    return { mean, variance, sd: Math.sqrt(variance), support: `[${a}, ${b}]` };
  }
  if (dist === 'linear') {
    const {a,b,slope} = params.linear;
    const mean = slope === 'increasing' ? (a + 2*b)/3 : (2*a + b)/3;
    const variance = (b-a)*(b-a)/18;
    return { mean, variance, sd: Math.sqrt(variance), support: `[${a}, ${b}]` };
  }
  if (dist === 'piecewise') {
    // Numerical integration
    const {a,b} = params.piecewise;
    let nm = 0, nv = 0; const N = 2000, dx = (b-a)/N;
    for (let i=0; i<N; i++) { const x = a+(i+.5)*dx; nm += x*pdfPiecewise(x)*dx; }
    for (let i=0; i<N; i++) { const x = a+(i+.5)*dx; nv += Math.pow(x-nm,2)*pdfPiecewise(x)*dx; }
    return { mean: nm, variance: nv, sd: Math.sqrt(nv), support: `[${a}, ${b}]` };
  }
  if (dist === 'normal') {
    const {mu,sigma} = params.normal;
    return { mean: mu, variance: sigma*sigma, sd: sigma, support: '(-∞, ∞)' };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  PROBABILITY QUERY
// ─────────────────────────────────────────────────────────────────────────────
function setProbType(t) {
  probType = t;
  document.querySelectorAll('.prob-tab').forEach(b => b.classList.toggle('active', b.dataset.type === t));
  document.getElementById('prob-input-below').classList.toggle('hidden',   t !== 'below');
  document.getElementById('prob-input-above').classList.toggle('hidden',   t !== 'above');
  document.getElementById('prob-input-between').classList.toggle('hidden', t !== 'between');
  updateProbability();
}

function updateProbability() {
  const cdf = getCDF(currentDist);
  let prob, formula;

  if (probType === 'below') {
    const a = parseFloat(document.getElementById('prob-a').value);
    prob    = cdf(a);
    formula = `P(X < ${a})`;
  } else if (probType === 'above') {
    const b = parseFloat(document.getElementById('prob-b').value);
    prob    = 1 - cdf(b);
    formula = `P(X > ${b})`;
  } else {
    const a = parseFloat(document.getElementById('prob-ba').value);
    const b = parseFloat(document.getElementById('prob-bb').value);
    prob    = Math.max(0, cdf(Math.max(a,b)) - cdf(Math.min(a,b)));
    formula = `P(${Math.min(a,b)} < X < ${Math.max(a,b)})`;
  }

  document.getElementById('prob-value').textContent   = (prob >= 0 && prob <= 1) ? prob.toFixed(4) : '—';
  document.getElementById('prob-formula').textContent = formula;
  renderSimChart();
}

// ─────────────────────────────────────────────────────────────────────────────
//  SIM CHART
// ─────────────────────────────────────────────────────────────────────────────
function buildSimPoints(dist, n = 500) {
  const [lo, hi] = getSupport(dist);
  const pdf = getPDF(dist);
  const xs = [], ys = [];
  for (let i = 0; i <= n; i++) {
    const x = lo + (hi - lo) * i / n;
    xs.push(x); ys.push(pdf(x));
  }
  return { xs, ys };
}

function getShadedPoints(dist) {
  const pdf = getPDF(dist);
  const [lo, hi] = getSupport(dist);
  let shadeL, shadeR;

  if (probType === 'below') {
    shadeL = lo;
    shadeR = parseFloat(document.getElementById('prob-a').value);
  } else if (probType === 'above') {
    shadeL = parseFloat(document.getElementById('prob-b').value);
    shadeR = hi;
  } else {
    const a = parseFloat(document.getElementById('prob-ba').value);
    const b = parseFloat(document.getElementById('prob-bb').value);
    shadeL = Math.min(a, b); shadeR = Math.max(a, b);
  }

  shadeL = Math.max(lo, shadeL);
  shadeR = Math.min(hi, shadeR);

  const n = 300, xs = [], ys = [];
  for (let i = 0; i <= n; i++) {
    const x = shadeL + (shadeR - shadeL) * i / n;
    xs.push(x); ys.push(pdf(x));
  }
  return { xs, ys };
}

function renderSimChart() {
  const { xs, ys } = buildSimPoints(currentDist);
  const shaded      = getShadedPoints(currentDist);

  const mainData  = xs.map((x, i) => ({ x, y: ys[i] }));
  const shadeData = shaded.xs.map((x, i) => ({ x, y: shaded.ys[i] }));

  const cfg = {
    type: 'line',
    data: {
      datasets: [
        {
          label: 'PDF',
          data: mainData,
          borderColor: '#00e5a0',
          borderWidth: 2.5,
          fill: false,
          pointRadius: 0,
          tension: 0.1,
          order: 2
        },
        {
          label: 'Probability Region',
          data: shadeData,
          borderColor: 'rgba(124,106,247,0.8)',
          backgroundColor: 'rgba(124,106,247,0.25)',
          borderWidth: 1.5,
          fill: 'origin',
          pointRadius: 0,
          tension: 0.1,
          order: 1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 150 },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#161b26',
          borderColor: '#1e2330',
          borderWidth: 1,
          titleColor: '#5a6070',
          bodyColor: '#e8eaf0',
          callbacks: { label: ctx => ` f(${ctx.parsed.x.toFixed(3)}) = ${ctx.parsed.y.toFixed(4)}` }
        }
      },
      scales: {
        x: {
          type: 'linear',
          ticks: { color: '#5a6070', font: { family: 'DM Mono', size: 10 } },
          grid:  { color: 'rgba(255,255,255,0.04)' },
          title: { display: true, text: 'x', color: '#5a6070', font: { family: 'DM Mono' } }
        },
        y: {
          ticks: { color: '#5a6070', font: { family: 'DM Mono', size: 10 } },
          grid:  { color: 'rgba(255,255,255,0.04)' },
          title: { display: true, text: 'f(x)', color: '#5a6070', font: { family: 'DM Mono' } }
        }
      }
    }
  };

  if (simChart) {
    simChart.data    = cfg.data;
    simChart.options = cfg.options;
    simChart.update('none');
  } else {
    simChart = new Chart(document.getElementById('sim-chart'), cfg);
  }
}

function updateStats(dist) {
  const s = getStats(dist);
  document.getElementById('stat-mean').textContent    = s.mean.toFixed(4);
  document.getElementById('stat-var').textContent     = s.variance.toFixed(4);
  document.getElementById('stat-sd').textContent      = s.sd.toFixed(4);
  document.getElementById('stat-support').textContent = s.support;
}

function fullUpdate() {
  updateStats(currentDist);
  updateProbability();
}

// ─────────────────────────────────────────────────────────────────────────────
//  CSV / DATA MODE
// ─────────────────────────────────────────────────────────────────────────────
function parseCSVText(text) {
  const data = [];
  text.split('\n').forEach(row => {
    row.split(',').forEach(c => {
      const v = parseFloat(c.trim());
      if (!isNaN(v)) data.push(v);
    });
  });
  return data;
}

function handleCSV(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = evt => {
    const data = parseCSVText(evt.target.result);
    if (data.length < 5) { alert('Not enough numerical data found.'); return; }
    uploadedData = data;
    document.getElementById('data-summary').classList.remove('hidden');
    renderDataChart();
    onFitChange();
  };
  reader.readAsText(file);
}

function handleCSVFile(file) {
  const reader = new FileReader();
  reader.onload = evt => {
    const data = parseCSVText(evt.target.result);
    if (data.length < 5) { alert('Not enough numerical data found.'); return; }
    uploadedData = data;
    document.getElementById('data-summary').classList.remove('hidden');
    renderDataChart();
    onFitChange();
  };
  reader.readAsText(file);
}

// Drag-and-drop
const uz = document.getElementById('upload-zone');
uz.addEventListener('dragover', e => { e.preventDefault(); uz.classList.add('drag'); });
uz.addEventListener('dragleave', ()  => uz.classList.remove('drag'));
uz.addEventListener('drop', e => {
  e.preventDefault(); uz.classList.remove('drag');
  const f = e.dataTransfer.files[0];
  if (f) handleCSVFile(f);
});

function computeHistogram(data, bins) {
  const mn    = Math.min(...data), mx = Math.max(...data);
  const width = (mx - mn) / bins;
  const counts = new Array(bins).fill(0);
  data.forEach(v => {
    let idx = Math.floor((v - mn) / width);
    if (idx >= bins) idx = bins - 1;
    counts[idx]++;
  });
  const total = data.length;
  return counts.map((c, i) => ({ x: mn + (i + 0.5) * width, y: c / (total * width), width }));
}

function fitParams(model, data) {
  const mn     = Math.min(...data), mx = Math.max(...data);
  const mean   = data.reduce((s, v) => s + v, 0) / data.length;
  const sorted = [...data].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const sd     = Math.sqrt(data.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / data.length);

  if (model === 'uniform')    return { a: mn, b: mx };
  if (model === 'normal')     return { mu: mean, sigma: sd };
  if (model === 'triangular') {
    const mode = Math.min(mx, Math.max(mn, 3*mean - mn - mx));
    return { a: mn, b: mx, c: mode };
  }
  if (model === 'linear')     return { a: mn, b: mx, slope: mean > (mn+mx)/2 ? 'increasing' : 'decreasing' };
  if (model === 'piecewise')  return { a: mn, split: median, b: mx };
}

function buildFittedPDF(model, fp, support) {
  const [lo, hi] = support;
  const saved = JSON.parse(JSON.stringify(params));

  if (model === 'uniform')    params.uniform    = { a: fp.a, b: fp.b };
  else if (model === 'normal')     params.normal     = { mu: fp.mu, sigma: fp.sigma };
  else if (model === 'triangular') params.triangular = { a: fp.a, b: fp.b, c: fp.c };
  else if (model === 'linear')     params.linear     = { a: fp.a, b: fp.b, slope: fp.slope };
  else if (model === 'piecewise')  params.piecewise  = { a: fp.a, split: fp.split, b: fp.b };

  const pdf = getPDF(model);
  const pts = [];
  for (let i = 0; i <= 500; i++) {
    const x = lo + (hi - lo) * i / 500;
    pts.push({ x, y: pdf(x) });
  }
  Object.assign(params, saved);
  return pts;
}

function onFitChange() {
  if (!uploadedData.length) return;
  const model = document.getElementById('fit-select').value;
  const fp    = fitParams(model, uploadedData);
  renderFitInfo(model, fp);
  renderDataChart(model, fp);
}

function renderFitInfo(model, fp) {
  const table = document.getElementById('param-table-body');
  table.innerHTML = Object.entries(fp)
    .map(([k, v]) => `<tr><td>${k}</td><td>${typeof v === 'number' ? v.toFixed(4) : v}</td></tr>`)
    .join('');

  const evals = {
    uniform:   'A Uniform distribution fits well when data is roughly evenly spread across its range. Check if the histogram bars have similar heights; large variation suggests a poor fit.',
    normal:    'A Normal distribution is appropriate when the histogram is bell-shaped and symmetric about the mean. Check for significant skewness or multi-modality that would indicate a poor fit.',
    triangular:'A Triangular distribution suits data with a clear peak (mode) and roughly symmetric or skewed slopes. Effective when min, max, and most-likely values are identifiable.',
    linear:    "A Linear distribution fits data that consistently increases or decreases across its range. Compare the slope direction to the histogram's trend.",
    piecewise: 'A Piecewise Uniform distribution is flexible for data with distinct density regions. It captures bimodal or step-like frequency patterns better than a single uniform model.'
  };
  document.getElementById('eval-text').textContent = evals[model] || '';
}

function renderDataChart(model, fp) {
  if (!uploadedData.length) return;
  const mn    = Math.min(...uploadedData), mx = Math.max(...uploadedData);
  const bins  = Math.max(8, Math.round(Math.sqrt(uploadedData.length)));
  const hist  = computeHistogram(uploadedData, bins);
  const barW  = hist[0].width;
  const support = [mn - barW * 0.5, mx + barW * 0.5];

  const datasets = [
    {
      label: 'Empirical Density',
      data: hist.map(h => ({ x: h.x, y: h.y })),
      backgroundColor: 'rgba(0,229,160,0.2)',
      borderColor: 'rgba(0,229,160,0.7)',
      borderWidth: 1,
      type: 'bar',
      barPercentage: 1,
      categoryPercentage: 1,
      order: 2
    }
  ];

  if (model && fp) {
    datasets.push({
      label: `Fitted ${model}`,
      data: buildFittedPDF(model, fp, support),
      borderColor: '#f5a623',
      borderWidth: 2.5,
      fill: false,
      pointRadius: 0,
      tension: 0.1,
      type: 'line',
      order: 1
    });
  }

  if (dataChart) dataChart.destroy();

  dataChart = new Chart(document.getElementById('data-chart'), {
    type: 'bar',
    data: { datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 200 },
      plugins: {
        legend: { display: true, labels: { color: '#5a6070', font: { family: 'DM Mono', size: 10 }, boxWidth: 12 } },
        tooltip: { backgroundColor: '#161b26', borderColor: '#1e2330', borderWidth: 1, titleColor: '#5a6070', bodyColor: '#e8eaf0' }
      },
      scales: {
        x: {
          type: 'linear',
          ticks: { color: '#5a6070', font: { family: 'DM Mono', size: 10 } },
          grid:  { color: 'rgba(255,255,255,0.04)' },
          title: { display: true, text: 'x', color: '#5a6070', font: { family: 'DM Mono' } }
        },
        y: {
          ticks: { color: '#5a6070', font: { family: 'DM Mono', size: 10 } },
          grid:  { color: 'rgba(255,255,255,0.04)' },
          title: { display: true, text: 'Density', color: '#5a6070', font: { family: 'DM Mono' } }
        }
      }
    }
  });

  const mean = uploadedData.reduce((s,v) => s+v, 0) / uploadedData.length;
  const sd   = Math.sqrt(uploadedData.reduce((s,v) => s + Math.pow(v-mean,2), 0) / uploadedData.length);
  document.getElementById('data-stats-bar').innerHTML = `
    <div class="stat-chip"><div class="s-label">N</div><div class="s-value">${uploadedData.length}</div></div>
    <div class="stat-chip"><div class="s-label">Min</div><div class="s-value">${Math.min(...uploadedData).toFixed(3)}</div></div>
    <div class="stat-chip"><div class="s-label">Max</div><div class="s-value">${Math.max(...uploadedData).toFixed(3)}</div></div>
    <div class="stat-chip"><div class="s-label">Mean</div><div class="s-value">${mean.toFixed(3)}</div></div>
    <div class="stat-chip"><div class="s-label">Std Dev</div><div class="s-value">${sd.toFixed(3)}</div></div>
  `;
}

// ─────────────────────────────────────────────────────────────────────────────
//  INIT
// ─────────────────────────────────────────────────────────────────────────────
renderParamPanel();
fullUpdate();
