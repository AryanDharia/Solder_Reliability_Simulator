# Solder Joint Reliability Simulator

React + FastAPI rebuild for a BGA solder reliability simulator using the supplied paper constants.

This is an ANSYS-inspired research prototype and preset-based comparative study tool, not a full industrial solver.

## Backend

```cmd
py -m venv .venv
.venv\Scripts\activate
py -m pip install -r requirements.txt
py -m uvicorn app.main:app --reload
```

Backend runs at `http://127.0.0.1:8000`.

## Frontend

```cmd
cd frontend
npm install
npm run dev
```

Frontend runs at `http://127.0.0.1:5173`.

## Included In This Migration Step

- FastAPI API with exact preset compositions and paper constants
- React app scaffold with route-based pages
- Dark mode / light mode toggle with saved preference
- Page 1: 3D BGA die viewer scaffold
- Page 2: properties dashboard with custom composition-aware comparison
- Creep page using the dedicated `POST /api/creep/simulate` endpoint
- Stage 2 creep composition flow with preset defaults plus custom slider input passed to backend
- Thermal page with custom composition-aware thermal cycling response

## Creep Request Shape

```json
{
  "alloy_id": "sac305",
  "temperature_c": 25,
  "stress_mpa": 35,
  "time_s": 1000,
  "initial_strain": 0,
  "composition": {
    "Sn": 96.5,
    "Ag": 3.0,
    "Cu": 0.5,
    "Pb": 0,
    "Bi": 0,
    "In": 0
  }
}
```
