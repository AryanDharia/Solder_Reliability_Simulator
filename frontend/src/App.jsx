import { NavLink, Route, Routes } from "react-router-dom";
import { useEffect, useState } from "react";
import DieViewerPage from "./pages/DieViewerPage";
import PropertiesPage from "./pages/PropertiesPage";
import CreepPage from "./pages/CreepPage";
import ThermalPage from "./pages/ThermalPage";

const API_BASE = "http://127.0.0.1:8000";
const THEME_STORAGE_KEY = "solder-sim-theme";

export default function App() {
  const [meta, setMeta] = useState(null);
  const [theme, setTheme] = useState(() => window.localStorage.getItem(THEME_STORAGE_KEY) ?? "dark");

  useEffect(() => {
    fetch(`${API_BASE}/api/meta`)
      .then((response) => response.json())
      .then(setMeta)
      .catch(() => setMeta(null));
  }, []);

  useEffect(() => {
    const nextTheme = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = nextTheme;
    document.documentElement.style.colorScheme = nextTheme;
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  }, [theme]);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="theme-toggle" onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}>
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
          </button>
        </div>
        <div>
          <p className="eyebrow">ANSYS-style lab</p>
          <h1>Solder Reliability Simulator</h1>
          <p className="muted">React + FastAPI rebuild with paper-locked presets and exact constants.</p>
        </div>
        <nav className="nav-list">
          <NavLink to="/">3D Die Viewer</NavLink>
          <NavLink to="/properties">Properties</NavLink>
          <NavLink to="/creep">Creep</NavLink>
          <NavLink to="/thermal">Thermal</NavLink>
        </nav>
      </aside>
      <main className="main-panel">
        <Routes>
          <Route path="/" element={<DieViewerPage meta={meta} />} />
          <Route path="/properties" element={<PropertiesPage meta={meta} apiBase={API_BASE} theme={theme} />} />
          <Route path="/creep" element={<CreepPage meta={meta} apiBase={API_BASE} theme={theme} />} />
          <Route path="/thermal" element={<ThermalPage apiBase={API_BASE} theme={theme} />} />
        </Routes>
      </main>
    </div>
  );
}
