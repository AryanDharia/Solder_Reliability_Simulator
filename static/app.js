const compositionControlsNode = document.querySelector("#composition-controls");
const processControlsNode = document.querySelector("#process-controls");
const compositionTableNode = document.querySelector("#composition-table");
const propertyTableNode = document.querySelector("#property-table");
const statusNode = document.querySelector("#status");
const creepRateValueNode = document.querySelector("#creep-rate-value");
const modulusValueNode = document.querySelector("#modulus-value");
const thermalStressValueNode = document.querySelector("#thermal-stress-value");
const reliabilityValueNode = document.querySelector("#reliability-value");
const compositionChartNode = document.querySelector("#composition-chart");
const temperatureChartNode = document.querySelector("#temperature-chart");
const thermalStressChartNode = document.querySelector("#thermal-stress-chart");
const resetButton = document.querySelector("#reset-button");
const presetButtonsNode = document.querySelector("#preset-buttons");
const infoReliabilityLabelNode = document.querySelector("#info-reliability-label");
const infoReliabilityFillNode = document.querySelector("#info-reliability-fill");
const infoThermalLabelNode = document.querySelector("#info-thermal-label");
const infoThermalFillNode = document.querySelector("#info-thermal-fill");
const infoMeltingValueNode = document.querySelector("#info-melting-value");
const infoDensityValueNode = document.querySelector("#info-density-value");
const infoDuctilityValueNode = document.querySelector("#info-ductility-value");
const infoMismatchValueNode = document.querySelector("#info-mismatch-value");

const defaultState = {
  composition: {
    sn: 95.5,
    ag: 3.0,
    cu: 0.5,
    pb: 0.0,
    bi: 0.6,
    in: 0.4,
  },
  temperature_c: 25,
  stress_mpa: 35,
  grain_refinement: 50,
  void_ratio: 2,
  cycle_count: 6,
};

const presets = [
  {
    id: "sac305",
    name: "SAC305",
    composition: { sn: 96.5, ag: 3.0, cu: 0.5, pb: 0.0, bi: 0.0, in: 0.0 },
  },
  {
    id: "sac387",
    name: "SAC387",
    composition: { sn: 95.5, ag: 3.8, cu: 0.7, pb: 0.0, bi: 0.0, in: 0.0 },
  },
  {
    id: "sac396",
    name: "SAC396",
    composition: { sn: 95.1, ag: 3.8, cu: 0.6, pb: 0.0, bi: 0.0, in: 0.5 },
  },
  {
    id: "sac405",
    name: "SAC405",
    composition: { sn: 95.5, ag: 4.0, cu: 0.5, pb: 0.0, bi: 0.0, in: 0.0 },
  },
  {
    id: "sn63pb37",
    name: "Sn63Pb37",
    composition: { sn: 63.0, ag: 0.0, cu: 0.0, pb: 37.0, bi: 0.0, in: 0.0 },
  },
];

function cloneState(source) {
  return JSON.parse(JSON.stringify(source));
}

const state = cloneState(defaultState);
let activePresetId = null;

const compositionControlConfig = [
  { key: "sn", label: "Tin (Sn)", min: 0, max: 100, step: 0.1, note: "Primary base metal." },
  { key: "ag", label: "Silver (Ag)", min: 0, max: 10, step: 0.1, note: "Boosts stiffness and strength." },
  { key: "cu", label: "Copper (Cu)", min: 0, max: 8, step: 0.1, note: "Supports intermetallic stability." },
  { key: "pb", label: "Lead (Pb)", min: 0, max: 40, step: 0.1, note: "Raises ductility but weakens eco profile." },
  { key: "bi", label: "Bismuth (Bi)", min: 0, max: 12, step: 0.1, note: "Can lower process temperature." },
  { key: "in", label: "Indium (In)", min: 0, max: 12, step: 0.1, note: "Improves ductility and wetting." },
];

const processControlConfig = [
  { key: "temperature_c", label: "Temperature", min: -40, max: 180, step: 1, unit: "C", note: "Testing temperature." },
  { key: "stress_mpa", label: "Stress", min: 0, max: 120, step: 1, unit: "MPa", note: "Applied stress level." },
  { key: "grain_refinement", label: "Grain Refinement", min: 0, max: 100, step: 1, unit: "%", note: "Higher values improve grain control." },
  { key: "void_ratio", label: "Void Ratio", min: 0, max: 20, step: 0.5, unit: "%", note: "Higher voids usually hurt reliability." },
  { key: "cycle_count", label: "Thermal Cycles", min: 1, max: 12, step: 1, unit: "cycles", note: "Used in damage accumulation graph." },
];

function createControl(config, group) {
  const wrapper = document.createElement("label");
  wrapper.className = "control-item";
  wrapper.innerHTML = `
    <div class="control-head">
      <span>${config.label}</span>
      <span id="${group}-${config.key}-value"></span>
    </div>
    <input id="${group}-${config.key}" type="range" min="${config.min}" max="${config.max}" step="${config.step}" />
    <div class="control-note">${config.note}</div>
  `;
  return wrapper;
}

function setValueLabel(group, key, value, unit = "%") {
  const node = document.querySelector(`#${group}-${key}-value`);
  node.textContent = `${Number(value).toFixed(unit === "%" || unit === "C" || unit === "MPa" ? 1 : 0)} ${unit}`;
}

function renderControls() {
  compositionControlConfig.forEach((config) => {
    const node = createControl(config, "composition");
    compositionControlsNode.appendChild(node);
    const input = node.querySelector("input");
    input.value = state.composition[config.key];
    setValueLabel("composition", config.key, state.composition[config.key], "%");
    input.addEventListener("input", (event) => {
      state.composition[config.key] = Number(event.target.value);
      setValueLabel("composition", config.key, state.composition[config.key], "%");
      scheduleSimulation();
    });
  });

  processControlConfig.forEach((config) => {
    const node = createControl(config, "process");
    processControlsNode.appendChild(node);
    const input = node.querySelector("input");
    input.value = state[config.key];
    setValueLabel("process", config.key, state[config.key], config.unit);
    input.addEventListener("input", (event) => {
      state[config.key] = Number(event.target.value);
      setValueLabel("process", config.key, state[config.key], config.unit);
      scheduleSimulation();
    });
  });
}

function syncCompositionControls() {
  compositionControlConfig.forEach((config) => {
    const input = document.querySelector(`#composition-${config.key}`);
    input.value = state.composition[config.key];
    setValueLabel("composition", config.key, state.composition[config.key], "%");
  });
}

function syncProcessControls() {
  processControlConfig.forEach((config) => {
    const input = document.querySelector(`#process-${config.key}`);
    input.value = state[config.key];
    setValueLabel("process", config.key, state[config.key], config.unit);
  });
}

function renderPresetButtons() {
  presetButtonsNode.innerHTML = "";
  presets.forEach((preset) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "preset-button";
    button.textContent = preset.name;
    button.dataset.presetId = preset.id;
    button.addEventListener("click", () => applyPreset(preset.id));
    presetButtonsNode.appendChild(button);
  });
  updatePresetButtonState();
}

function updatePresetButtonState() {
  presetButtonsNode.querySelectorAll(".preset-button").forEach((button) => {
    const isActive = button.dataset.presetId === activePresetId;
    button.classList.toggle("active", isActive);
  });
}

function applyPreset(presetId) {
  const preset = presets.find((entry) => entry.id === presetId);
  if (!preset) {
    return;
  }

  state.composition = cloneState(preset.composition);
  activePresetId = preset.id;
  syncCompositionControls();
  updatePresetButtonState();
  runSimulation();
}

function renderTableRows(node, rows, cells) {
  node.innerHTML = "";
  rows.forEach((row) => {
    const tr = document.createElement("tr");
    tr.innerHTML = cells.map((cell) => `<td>${row[cell]}</td>`).join("");
    node.appendChild(tr);
  });
}

function drawBarChart(node, data, yFormatter) {
  const width = 520;
  const height = 260;
  const margin = { top: 20, right: 12, bottom: 45, left: 52 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;
  const maxY = Math.max(...data.map((point) => point.y), 1);
  const barWidth = innerWidth / data.length - 12;

  let svg = `
    <line class="axis" x1="${margin.left}" y1="${height - margin.bottom}" x2="${width - margin.right}" y2="${height - margin.bottom}" />
    <line class="axis" x1="${margin.left}" y1="${margin.top}" x2="${margin.left}" y2="${height - margin.bottom}" />
  `;

  data.forEach((point, index) => {
    const x = margin.left + index * (barWidth + 12) + 8;
    const barHeight = (point.y / maxY) * innerHeight;
    const y = height - margin.bottom - barHeight;
    svg += `<rect class="bar" x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" rx="8" />`;
    svg += `<text x="${x + barWidth / 2}" y="${height - 18}" text-anchor="middle">${point.x.split(" ")[0]}</text>`;
    svg += `<text x="${x + barWidth / 2}" y="${Math.max(y - 8, 14)}" text-anchor="middle">${yFormatter(point.y)}</text>`;
  });

  node.innerHTML = svg;
}

function drawLineChart(node, data, yFormatter) {
  const width = 520;
  const height = 260;
  const margin = { top: 20, right: 18, bottom: 42, left: 64 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;
  const maxY = Math.max(...data.map((point) => point.y), 1);
  const minY = Math.min(...data.map((point) => point.y), 0);
  const minX = Math.min(...data.map((point) => point.x));
  const maxX = Math.max(...data.map((point) => point.x));

  const scaleX = (value) => margin.left + ((value - minX) / Math.max(maxX - minX, 1)) * innerWidth;
  const scaleY = (value) => {
    const ratio = (value - minY) / Math.max(maxY - minY, 1);
    return height - margin.bottom - ratio * innerHeight;
  };

  const path = data
    .map((point, index) => `${index === 0 ? "M" : "L"} ${scaleX(point.x)} ${scaleY(point.y)}`)
    .join(" ");

  let svg = `
    <line class="axis" x1="${margin.left}" y1="${height - margin.bottom}" x2="${width - margin.right}" y2="${height - margin.bottom}" />
    <line class="axis" x1="${margin.left}" y1="${margin.top}" x2="${margin.left}" y2="${height - margin.bottom}" />
    <path class="line" d="${path}" />
  `;

  for (let tick = 0; tick <= 4; tick += 1) {
    const yValue = minY + ((maxY - minY) / 4) * tick;
    const y = scaleY(yValue);
    svg += `<line class="gridline" x1="${margin.left}" y1="${y}" x2="${width - margin.right}" y2="${y}" />`;
    svg += `<text x="${margin.left - 10}" y="${y + 4}" text-anchor="end">${yFormatter(yValue)}</text>`;
  }

  data.forEach((point, index) => {
    const x = scaleX(point.x);
    const y = scaleY(point.y);
    svg += `<circle class="dot" cx="${x}" cy="${y}" r="4" />`;
    if (index === 0 || index === data.length - 1 || index % 2 === 0) {
      svg += `<text x="${x}" y="${height - 16}" text-anchor="middle">${point.x}</text>`;
    }
  });

  node.innerHTML = svg;
}

function updateSummary(point) {
  creepRateValueNode.textContent = `${point.creep_strain_rate_nano}`;
  modulusValueNode.textContent = `${point.youngs_modulus_gpa} GPa`;
  thermalStressValueNode.textContent = `${point.thermal_stress_mpa} MPa`;
  reliabilityValueNode.textContent = `${point.reliability_score}`;
}

function updateInfographics(point) {
  const reliabilityPercent = Math.max(0, Math.min(point.reliability_score, 100));
  const thermalPercent = Math.max(0, Math.min((point.thermal_stress_mpa / 25) * 100, 100));

  infoReliabilityLabelNode.textContent = `${point.reliability_score} / 100`;
  infoReliabilityFillNode.style.width = `${reliabilityPercent}%`;
  infoThermalLabelNode.textContent = `${point.thermal_stress_mpa} MPa`;
  infoThermalFillNode.style.width = `${thermalPercent}%`;
  infoMeltingValueNode.textContent = `${point.melting_point_c} C`;
  infoDensityValueNode.textContent = `${point.density_g_cm3} g/cm3`;
  infoDuctilityValueNode.textContent = `${point.ductility_index}`;
  infoMismatchValueNode.textContent = `${point.thermal_mismatch_index}`;
}

async function runSimulation() {
  statusNode.textContent = "Calculating live response...";

  try {
    const response = await fetch("/api/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state),
    });

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    const payload = await response.json();
    updateSummary(payload.current_point);
    updateInfographics(payload.current_point);
    renderTableRows(compositionTableNode, payload.tables.composition, ["element", "percentage"]);
    renderTableRows(propertyTableNode, payload.tables.properties, ["metric", "value"]);
    drawBarChart(compositionChartNode, payload.charts.composition, (value) => `${value.toFixed(1)}%`);
    drawLineChart(temperatureChartNode, payload.charts.temperature_curve, (value) => `${value.toFixed(1)}`);
    drawLineChart(thermalStressChartNode, payload.charts.thermal_stress_curve, (value) => `${value.toFixed(0)}`);
    statusNode.textContent = "Live simulation updated.";
  } catch (error) {
    statusNode.textContent = `Could not update simulation: ${error.message}`;
  }
}

let simulationTimer = null;

function scheduleSimulation() {
  window.clearTimeout(simulationTimer);
  simulationTimer = window.setTimeout(runSimulation, 120);
}

resetButton.addEventListener("click", () => {
  Object.assign(state, cloneState(defaultState));
  activePresetId = null;
  syncCompositionControls();
  syncProcessControls();
  updatePresetButtonState();
  runSimulation();
});

renderControls();
renderPresetButtons();
runSimulation();
