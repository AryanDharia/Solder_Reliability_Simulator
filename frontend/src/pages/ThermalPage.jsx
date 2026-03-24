import { useEffect, useMemo, useState } from "react";
import Plot from "react-plotly.js";
import AccuracyBadge from "../components/AccuracyBadge";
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

export default function ThermalPage({ apiBase, theme }) {
  const [payload, setPayload] = useState(null);
  const [selectedAlloy, setSelectedAlloy] = useState("SAC405");
  const [composition, setComposition] = useState(PRESETS.SAC405);

  useEffect(() => {
    setComposition(PRESETS[selectedAlloy]);
  }, [selectedAlloy]);

  useEffect(() => {
    fetch(`${apiBase}/api/thermal/simulate`, {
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

  const selectedCycleData = useMemo(
    () => payload?.cycle_progress?.find((item) => item.alloy_id === ALLOY_TO_ID[selectedAlloy]),
    [payload, selectedAlloy],
  );
  const selectedLoop = useMemo(
    () => payload?.hysteresis?.find((item) => item.alloy_id === ALLOY_TO_ID[selectedAlloy]),
    [payload, selectedAlloy],
  );

  return (
    <section className="page-grid two-col">
      <div className="panel">
        <p className="eyebrow">Thermal Cycling</p>
        <h2>Temperature profile and cycle outputs</h2>

        <label className="control-item">
          <div className="control-head">
            <span>Selected alloy</span>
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

        {payload ? (
          <>
            <Plot
              data={[{ x: payload.profile.map((point) => point.time_s), y: payload.profile.map((point) => point.temperature_c), type: "scatter", mode: "lines", name: "Temperature vs Time" }]}
              layout={buildPlotLayout(theme, "Temperature vs Time")}
              style={{ width: "100%", height: 260 }}
              useResizeHandler={true}
              config={buildPlotConfig()}
            />
            <div className="stat-grid">
              {selectedCycleData?.cycles?.slice(-2).map((cycle) => (
                <div key={cycle.cycle} className="metric-card">
                  <span>Cycle {cycle.cycle}</span>
                  <strong>Strain {cycle.strain_accumulation}</strong>
                </div>
              ))}
            </div>
          </>
        ) : null}
      </div>

      <div className="panel">
        <p className="eyebrow">Live Graphs</p>
        <h2>Hysteresis loop and SED</h2>
        {selectedLoop ? (
          <Plot
            data={[{ x: selectedLoop.points.map((point) => point.strain), y: selectedLoop.points.map((point) => point.stress_mpa), type: "scatter", mode: "lines", name: `${selectedLoop.alloy_name} loop` }]}
            layout={buildPlotLayout(theme, "Stress vs Strain hysteresis loop")}
            style={{ width: "100%", height: 260 }}
            useResizeHandler={true}
            config={buildPlotConfig()}
          />
        ) : null}
        {payload ? (
          <Plot
            data={payload.cycle_progress.map((item) => ({
              x: item.cycles.map((cycle) => cycle.cycle),
              y: item.cycles.map((cycle) => cycle.sed_mj_mm3),
              type: "scatter",
              mode: "lines+markers",
              name: item.alloy_name,
            }))}
            layout={buildPlotLayout(theme, "SED per Cycle")}
            style={{ width: "100%", height: 260 }}
            useResizeHandler={true}
            config={buildPlotConfig()}
          />
        ) : null}
        <div className="table-list">
          {payload?.sed?.map((item) => (
            <AccuracyBadge key={item.alloy_id} result={item.result_mj_mm3} paper={item.paper_mj_mm3} accuracy={item.accuracy_percent} unit=" MJ/mm3" />
          ))}
        </div>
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
