import { useMemo, useState } from "react";
import BgaScene from "../components/BgaScene";

const ALLOYS = ["SAC305", "SAC387", "SAC396", "SAC405", "Sn63Pb37"];
const ALLOY_TO_ID = {
  SAC305: "sac305",
  SAC387: "sac387",
  SAC396: "sac396",
  SAC405: "sac405",
  Sn63Pb37: "sn63pb37",
};

const defaultControls = {
  alloyId: "SAC305",
  ballDiameter: 0.3,
  ballPitch: 0.5,
  matrix: 6,
  pcbThickness: 0.5,
  dieThickness: 0.35,
  explode: false,
};

export default function DieViewerPage({ meta }) {
  const [controls, setControls] = useState(defaultControls);
  const alloy = meta?.alloys?.find((item) => item.id === ALLOY_TO_ID[controls.alloyId]);
  const geometry = useMemo(
    () => ({
      matrix: controls.matrix,
      ball_diameter_mm: controls.ballDiameter,
      ball_pitch_mm: controls.ballPitch,
      pcb_thickness_mm: controls.pcbThickness,
      die_thickness_mm: controls.dieThickness,
    }),
    [controls],
  );

  return (
    <section className="page-grid two-col">
      <div className="panel">
        <p className="eyebrow">Page 1</p>
        <h2>Live 3D BGA Die Structure Viewer</h2>
        <div className="viewer-frame">
          <BgaScene alloyColor={alloy?.viewer_color ?? "#58a6ff"} geometry={geometry} explode={controls.explode} />
        </div>
        <div className="label-grid">
          <div className="label-card">Silicon Die: 2.5 x 2.5 x {controls.dieThickness.toFixed(2)} mm</div>
          <div className="label-card">Mask Layer: 0.04 mm</div>
          <div className="label-card">Solder Balls: {controls.matrix}x{controls.matrix} | dia {controls.ballDiameter.toFixed(2)} mm</div>
          <div className="label-card">PCB: 3 x 3 x {controls.pcbThickness.toFixed(2)} mm</div>
        </div>
      </div>
      <div className="panel">
        <p className="eyebrow">Viewer Controls</p>
        <h2>Geometry + display</h2>
        <div className="control-list">
          <label className="control-item">
            <div className="control-head"><span>Select Solder Alloy</span><strong>{controls.alloyId}</strong></div>
            <select value={controls.alloyId} onChange={(event) => setControls({ ...controls, alloyId: event.target.value })}>
              {ALLOYS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <Slider label="Ball Diameter" value={controls.ballDiameter} min={0.1} max={0.5} step={0.01} unit="mm" onChange={(value) => setControls({ ...controls, ballDiameter: value })} />
          <Slider label="Ball Pitch" value={controls.ballPitch} min={0.3} max={1.0} step={0.01} unit="mm" onChange={(value) => setControls({ ...controls, ballPitch: value })} />
          <Slider label="PCB Thickness" value={controls.pcbThickness} min={0.3} max={1.5} step={0.01} unit="mm" onChange={(value) => setControls({ ...controls, pcbThickness: value })} />
          <Slider label="Die Thickness" value={controls.dieThickness} min={0.2} max={0.6} step={0.01} unit="mm" onChange={(value) => setControls({ ...controls, dieThickness: value })} />
          <label className="toggle">
            <input type="checkbox" checked={controls.explode} onChange={(event) => setControls({ ...controls, explode: event.target.checked })} />
            <span>Explode View</span>
          </label>
        </div>
      </div>
    </section>
  );
}

function Slider({ label, value, min, max, step, unit, onChange }) {
  return (
    <label className="control-item">
      <div className="control-head"><span>{label}</span><strong>{value.toFixed(2)} {unit}</strong></div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}
