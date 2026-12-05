# Biomedical Buddy v0.3

Biomedical Buddy is a research and engineering prototype for organizing, validating and exploring six biosignal families: ECG, EMG, EEG (with a Neurobuddy website link), respiration, PPG and EDA. This release adds an Athletic Performance Intelligence pipeline catalogue and a transparent prototype for individualized baseline comparisons.

## What is included

- React + Vite frontend with signal workspaces and a new 11-pipeline Performance Intelligence catalogue.
- FastAPI backend for signal upload and exploratory feature extraction.
- `GET /api/v1/pipelines` for the pipeline catalogue and universal baseline components.
- `POST /api/v1/baselines/evaluate` for a stateless comparison against supplied athlete-specific historical values.
- Synthetic example CSV files for all six signal families.
- Architecture and integration documentation in `docs/`.

## Run the frontend

```bash
npm install
npm run dev
```

## Run the backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The frontend uses `VITE_API_BASE_URL` when set; otherwise it expects the API at `http://localhost:8000`.

## Baseline API example

```bash
curl -X POST http://localhost:8000/api/v1/baselines/evaluate \\
  -H 'Content-Type: application/json' \\
  -d '{"athlete_id":"demo-athlete-01","pipeline_id":"physiological","metric_name":"resting_heart_rate","unit":"bpm","historical_values":[54,56,55,53,57,55],"current_value":59,"context":{"measurement_condition":"morning_rest"}}'
```

## Important limitations

This is not a medical device or clinical decision-support system. Outputs are exploratory research features and statistical comparisons only. The baseline endpoint does not persist records, automatically learn, diagnose, score readiness or predict injury. Real device connectivity requires device-specific SDKs/adapters and hardware validation. Do not upload identifiable health data to this prototype.

See `docs/PIPELINE_INTEGRATION.md` and `docs/ARCHITECTURE.md` before extending the system.
