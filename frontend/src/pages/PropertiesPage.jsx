import { useEffect, useState } from "react";
import Plot from "react-plotly.js";
import { buildPlotConfig, buildPlotLayout } from "../utils/plotTheme";

const ALLOYS = ["SAC305", "SAC387", "SAC396", "SAC405", "Sn63Pb37"];
const PRESETS = {
  SAC305: { sn: 96.5, ag: 3.0, cu: 0.5, pb: 0, bi: 0, in: 0 },
  SAC387: { sn: 95.5, ag: 3.8, cu: 0.7, pb: 0, bi: 0, in: 0 },
  SAC396: { sn: 95.5, ag: 3.9, cu: 0.6, pb: 0, bi: 0, in: 0 },
  SAC405: { sn: 95.5, ag: 4.0, cu: 0.5, pb: 0, bi: 0, in: 0 },
  Sn63Pb37: { sn: 63.0, ag: 0, cu: 0, pb: 37.0, bi: 0, in: 0 },
};
const ALLOY_TO_ID = {
  SAC305: "sac305",
  SAC387: "sac387",
  SAC396: "sac396",
  SAC405: "sac405",
  Sn63Pb37: "sn63pb37",
};
const COMPOSITION_KEYS = ["sn", "ag", "cu", "pb", "bi", "in"];

export default function PropertiesPage({ meta, apiBase, theme }) {
  const [selectedAlloy, setSelectedAlloy] = useState("SAC305");
  const [composition, setComposition] = useState(PRESETS.SAC305);
  const [payload, setPayload] = useState(null);

  useEffect(() => {
    setComposition(PRESETS[selectedAlloy]);
  }, [selectedAlloy]);

  useEffect(() => {
    fetch(`${apiBase}/api/properties/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        alloy_id: ALLOY_TO_ID[selectedAlloy],
        composition: {
          Sn: composition.sn,
          Ag: composition.ag,
          Cu: composition.cu,
          Pb: composition.pb,
          Bi: composition.bi,
          In: composition.in,
        },
      }),
    })
      .then((response) => response.json())
      .then(setPayload)
      .catch(() => setPayload(null));
  }, [apiBase, selectedAlloy, composition]);

  const rows = payload?.comparison_rows ?? [];
  const radarData = (payload?.radar_series ?? []).map((series) => ({
    type: "scatterpolar",
    r: series.r,
    theta: series.theta,
    fill: "toself",
    name: series.name,
  }));

  return (
    <section className="page-grid two-col">
      <div className="panel">
        <p className="eyebrow">Page 2</p>
        <h2>Material Properties Dashboard</h2>

        <label className="control-item">
          <div className="control-head">
            <span>Select Alloy</span>
            <strong>{selectedAlloy}</strong>
          </div>
          <select value={selectedAlloy} onChange={(event) => setSelectedAlloy(event.target.value)}>
            {ALLOYS.map((alloy) => (
              <option key={alloy} value={alloy}>
                {alloy}
              </option>
            ))}
          </select>
        </label>

        <div className="preset-strip">
          {ALLOYS.map((alloy) => (
            <button key={alloy} className={selectedAlloy === alloy ? "preset active" : "preset"} onClick={() => setSelectedAlloy(alloy)}>
              {alloy}
            </button>
          ))}
        </div>

        <div className="composition-slider-grid">
          {COMPOSITION_KEYS.map((key) => (
            <Slider
              key={key}
              label={`${key.toUpperCase()} Composition`}
              value={composition[key]}
              min={0}
              max={100}
              step={0.1}
              unit="%"
              decimals={1}
              onChange={(value) => setComposition((current) => ({ ...current, [key]: value }))}
            />
          ))}
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>Alloy</th>
              <th>E (GPa)</th>
              <th>v</th>
              <th>Density (kg/m3)</th>
              <th>Melt (C)</th>
              <th>k (W/mK)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.alloy_id}-${row.mode}`}>
                <td>{row.alloy_name}</td>
                <td>{Number(row.E_GPa).toFixed(2)}</td>
                <td>{row.v}</td>
                <td>{Number(row.density_kg_m3).toFixed(1)}</td>
                <td>{Number(row.melting_c).toFixed(1)}</td>
                <td>{Number(row.thermal_conductivity_w_mk).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel">
        <p className="eyebrow">Interactive Charts</p>
        <h2>Normalized radar comparison</h2>
        {payload?.selected ? (
          <div className="label-grid">
            <div className="label-card">
              <span>Composition mode</span>
              <strong>{payload.selected.composition_mode}</strong>
            </div>
            <div className="label-card">
              <span>Preset</span>
              <strong>{meta?.alloys?.find((item) => item.id === ALLOY_TO_ID[selectedAlloy])?.name ?? selectedAlloy}</strong>
            </div>
          </div>
        ) : null}
        <Plot
          data={radarData}
          layout={buildPlotLayout(theme, "Normalized radar comparison", {
            polar: {
              radialaxis: { visible: true, range: [0, 1.2] },
            },
          })}
          style={{ width: "100%", height: 420 }}
          useResizeHandler={true}
          config={buildPlotConfig()}
        />
      </div>
    </section>
  );
}

function Slider({ label, value, min, max, step, unit, onChange, decimals }) {
  const fixed = decimals ?? (step < 1 ? 1 : 0);
  return (
    <label className="control-item">
      <div className="control-head">
        <span>{label}</span>
        <strong>{Number(value).toFixed(fixed)} {unit}</strong>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}
