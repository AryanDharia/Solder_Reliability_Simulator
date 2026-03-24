import { useEffect, useMemo, useState } from "react";
import Plot from "react-plotly.js";
import { buildPlotConfig, buildPlotLayout } from "../utils/plotTheme";

const API_URL = "http://127.0.0.1:8000/api/creep/simulate";
const ALLOYS = ["SAC305", "SAC387", "SAC396", "SAC405", "Sn63Pb37"];
const COMPOSITION_KEYS = ["sn", "ag", "cu", "pb", "bi", "in"];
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

export default function CreepPage({ meta, theme }) {
  const alloys = meta?.alloys ?? [];
  const [selectedAlloy, setSelectedAlloy] = useState("SAC305");
  const [temperature, setTemperature] = useState(25);
  const [stress, setStress] = useState(35);
  const [timeS, setTimeS] = useState(1000);
  const [initialStrain, setInitialStrain] = useState(0);
  const [composition, setComposition] = useState(PRESETS.SAC305);
  const [result, setResult] = useState(null);
  const [simulationError, setSimulationError] = useState("");

  const activePreset = useMemo(
    () => alloys.find((item) => item.id === ALLOY_TO_ID[selectedAlloy]),
    [alloys, selectedAlloy],
  );

  useEffect(() => {
    setComposition(PRESETS[selectedAlloy]);
  }, [selectedAlloy]);

  const runSimulation = async () => {
    const payload = {
      alloy_id: ALLOY_TO_ID[selectedAlloy],
      temperature_c: temperature,
      stress_mpa: stress,
      time_s: timeS,
      initial_strain: initialStrain,
      composition: {
        Sn: composition.sn,
        Ag: composition.ag,
        Cu: composition.cu,
        Pb: composition.pb,
        Bi: composition.bi,
        In: composition.in,
      },
    };

    console.log("SENDING PAYLOAD:", payload);
    try {
      setSimulationError("");
      const res = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`Request failed with status ${res.status}`);
      }

      const data = await res.json();
      console.log("API RESULT:", data);
      setResult(data);

      if (data?.error) {
        setSimulationError(`Simulation failed: ${data.error}`);
      }
    } catch (err) {
      console.error("API ERROR:", err);
      setSimulationError("Simulation failed");
      setResult(null);
    }
  };

  const strainTimeData = result?.charts?.strain_time ?? [];
  const strainTemperatureData = result?.charts?.strain_temperature ?? [];
  const stressSweepData = result?.charts?.stress_sweep ?? [];
  const alloyComparisonData = result?.charts?.alloy_comparison ?? [];

  return (
    <section className="page-grid two-col">
      <div className="panel creep-panel">
        <div className="creep-header">
          <p className="eyebrow">Creep Module</p>
          <h2>Live Creep Simulator</h2>

          <label className="control-item">
            <div className="control-head">
              <span>Select Solder Alloy</span>
              <strong>{selectedAlloy}</strong>
            </div>
            <select value={selectedAlloy} onChange={(e) => setSelectedAlloy(e.target.value)}>
              {ALLOYS.map((alloy) => (
                <option key={alloy} value={alloy}>
                  {alloy}
                </option>
              ))}
            </select>
          </label>

          <div className="preset-strip">
            {ALLOYS.map((alloy) => (
              <button
                key={alloy}
                className={selectedAlloy === alloy ? "preset active" : "preset"}
                onClick={() => setSelectedAlloy(alloy)}
              >
                {alloy}
              </button>
            ))}
          </div>

          {activePreset ? <div className="preset-note">{activePreset.preset_label}</div> : null}
        </div>

        <div style={{ marginTop: "12px", width: "100%" }}>
          <button
            onClick={runSimulation}
            style={{
              width: "100%",
              padding: "14px",
              backgroundColor: "#238636",
              color: "#ffffff",
              border: "none",
              borderRadius: "10px",
              fontWeight: "600",
              fontSize: "16px",
              cursor: "pointer",
            }}
          >
            Run Simulation
          </button>
        </div>

        <div className="control-list">
          <Slider label="Temperature" value={temperature} min={-40} max={200} step={1} unit="C" onChange={setTemperature} />
          <Slider label="Applied Stress" value={stress} min={0} max={100} step={1} unit="MPa" onChange={setStress} />
          <Slider label="Time Duration" value={timeS} min={0} max={10000} step={50} unit="s" onChange={setTimeS} />
          <Slider
            label="Initial Strain"
            value={initialStrain}
            min={0}
            max={0.01}
            step={0.0001}
            unit=""
            onChange={setInitialStrain}
            decimals={4}
          />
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
        {simulationError ? <div className="preset-note">{simulationError}</div> : null}

        {result ? (
          <div className="stat-grid">
            <div className="metric-card">
              <span>Garofalo Creep Rate</span>
              <strong>{Number(result?.outputs?.garofalo_creep_rate_per_s ?? 0).toExponential(4)} s^-1</strong>
            </div>
            <div className="metric-card">
              <span>Thermal Stress</span>
              <strong>{Number(result?.outputs?.thermal_stress_mpa ?? 0).toFixed(3)} MPa</strong>
            </div>
            <div className="metric-card">
              <span>Young&apos;s Modulus</span>
              <strong>{Number(result?.outputs?.youngs_modulus_gpa ?? 0)} GPa</strong>
            </div>
            <div className="metric-card">
              <span>Reliability Score</span>
              <strong>{Number(result?.outputs?.reliability_score ?? 0)}</strong>
            </div>
          </div>
        ) : null}
      </div>

      <div className="panel">
        <p className="eyebrow">Live Graphs</p>
        <h2>Real-time physics response</h2>

        {result ? (
          <>
            {strainTimeData.length > 0 ? (
              <Plot
                data={[
                  {
                    x: strainTimeData.map((point) => point.time_s),
                    y: strainTimeData.map((point) => point.strain),
                    type: "scatter",
                    mode: "lines+markers",
                    name: "Strain vs Time",
                  },
                ]}
                layout={buildPlotLayout(theme, "Strain vs Time")}
                style={{ width: "100%", height: 240 }}
                useResizeHandler={true}
                config={buildPlotConfig()}
              />
            ) : (
              <div className="preset-note">Creep graph data unavailable</div>
            )}

            {strainTemperatureData.length > 0 ? (
              <Plot
                data={[
                  {
                    x: strainTemperatureData.map((point) => point.temperature_c),
                    y: strainTemperatureData.map((point) => point.strain),
                    type: "scatter",
                    mode: "lines+markers",
                    name: "Strain vs Temperature",
                  },
                ]}
                layout={buildPlotLayout(theme, "Strain vs Temperature")}
                style={{ width: "100%", height: 240 }}
                useResizeHandler={true}
                config={buildPlotConfig()}
              />
            ) : (
              <div className="preset-note">Creep graph data unavailable</div>
            )}

            {stressSweepData.length > 0 ? (
              <Plot
                data={[
                  {
                    x: stressSweepData.map((point) => point.stress_mpa),
                    y: stressSweepData.map((point) => point.creep_rate_per_s),
                    type: "scatter",
                    mode: "lines+markers",
                    name: "Creep Rate vs Stress",
                  },
                ]}
                layout={{
                  ...buildPlotLayout(theme, "Creep Rate vs Stress"),
                  yaxis: { type: "log" },
                }}
                style={{ width: "100%", height: 240 }}
                useResizeHandler={true}
                config={buildPlotConfig()}
              />
            ) : (
              <div className="preset-note">Creep graph data unavailable</div>
            )}

            {alloyComparisonData.length > 0 ? (
              <Plot
                data={[
                  {
                    x: alloyComparisonData.map((point) => point.alloy_name),
                    y: alloyComparisonData.map((point) => point.creep_rate_per_s),
                    type: "bar",
                    marker: { color: "#58a6ff" },
                    name: "Alloy Comparison",
                  },
                ]}
                layout={buildPlotLayout(theme, "Alloy Comparison")}
                style={{ width: "100%", height: 240 }}
                useResizeHandler={true}
                config={buildPlotConfig()}
              />
            ) : (
              <div className="preset-note">Creep graph data unavailable</div>
            )}
          </>
        ) : (
          <div className="preset-note">Creep graph data unavailable</div>
        )}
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
