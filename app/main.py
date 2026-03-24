import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.constants import BGA_GEOMETRY, MATERIALS, MODAL_DATA, PAPER_TARGETS, TABLE_6_RATINGS, THERMAL_PROFILE
from app.physics import list_alloys, properties_payload, simulate_creep, thermal_cycle_payload, vibration_payload


app = FastAPI(title="Solder Joint Reliability Simulator")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://AryanDharia.pythonanywhere.com",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- Serve the built React frontend ----------
FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if FRONTEND_DIR.is_dir():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIR / "assets"), name="assets")

    @app.get("/")
    async def serve_root():
        return FileResponse(FRONTEND_DIR / "index.html")

    @app.get("/{path:path}")
    async def serve_spa(path: str):
        """Serve static files or fall back to index.html for SPA routing."""
        file = FRONTEND_DIR / path
        if file.is_file():
            return FileResponse(file)
        return FileResponse(FRONTEND_DIR / "index.html")


class CreepRequest(BaseModel):
    alloy_id: str
    temperature_c: float
    stress_mpa: float
    time_s: float
    initial_strain: float
    composition: dict[str, float] | None = None


class AlloyCompositionRequest(BaseModel):
    alloy_id: str
    composition: dict[str, float] | None = None


class SimulationRequest(BaseModel):
    alloy: str
    temperature: float
    stress: float
    composition: dict[str, float]
    time_s: float = 1000.0
    initial_strain: float = 0.0


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/meta")
def meta() -> dict:
    return {
        "alloys": list_alloys(),
        "materials": MATERIALS,
        "bga_geometry": BGA_GEOMETRY,
        "thermal_profile": THERMAL_PROFILE,
        "paper_targets": PAPER_TARGETS,
        "table_6_ratings": TABLE_6_RATINGS,
        "modal_data": MODAL_DATA,
    }


@app.post("/api/creep/simulate")
def creep_simulate(request: CreepRequest) -> dict:
    return simulate_creep(**request.model_dump())


@app.post("/api/properties/simulate")
def properties_simulate(request: AlloyCompositionRequest) -> dict:
    return properties_payload(**request.model_dump())


@app.get("/api/thermal")
def thermal() -> dict:
    return thermal_cycle_payload()


@app.post("/api/thermal/simulate")
def thermal_simulate(request: AlloyCompositionRequest) -> dict:
    return thermal_cycle_payload(**request.model_dump())


@app.get("/api/vibration")
def vibration() -> dict:
    return vibration_payload()


@app.post("/api/simulate")
def simulate(request: SimulationRequest) -> dict:
    from app.physics import simulate_ui

    payload = simulate_ui(**request.model_dump())
    return {
        "strain_rate": float(payload["strain_rate"]),
        "thermal_stress": float(payload["thermal_stress"]),
        "reliability_score": float(payload["reliability_score"]),
        "youngs_modulus": float(payload["youngs_modulus"]),
        "charts": payload.get("charts", {}),
        "composition": payload.get("composition", {}),
        "preset_label": payload.get("preset_label", ""),
        "alloy": payload.get("alloy", ""),
        "total_strain": float(payload.get("total_strain", 0.0)),
        "error": payload.get("error", ""),
    }
