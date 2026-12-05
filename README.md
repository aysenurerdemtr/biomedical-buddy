# Biomedical Buddy

**Multi-Biosignal Intelligence Platform — v0.1 prototype**

Biomedical Buddy is a research and engineering workspace concept for ECG, EMG, EEG, respiration, PPG and EDA recordings. The first iteration includes a responsive React interface, a FastAPI analysis scaffold, a dataset-library demo, and a documented contract for future live acquisition.

> This is a prototype for research and software development. It is not a medical device, diagnostic tool or clinical decision-support system. Do not upload identifiable or sensitive health information.

## Current capabilities

### Frontend
- Overview dashboard and six signal modules.
- Signal workspace with illustrative waveform preview.
- Local demo dataset library and upload interaction.
- Live-device integration page explaining the adapter requirement.
- Reports placeholder and responsive navigation.

### Backend
- FastAPI health and signal metadata endpoints.
- CSV/TXT upload and initial feature extraction for six signal types.
- EDF/BDF reader path for supported recordings using MNE.
- Prototype WebSocket acquisition contract.

The browser upload form is wired to the local FastAPI analysis endpoint. Start the backend to process uploaded CSV/TXT files (and EDF/BDF for EEG). Dataset metadata remains in browser memory in this prototype; persistent storage is not implemented.

## Run the frontend

```bash
npm install
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`).

## Run the backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API docs: `http://localhost:8000/docs`

Example request:

```bash
curl -X POST http://localhost:8000/api/v1/analyze \\
  -F "signal_type=EMG" \\
  -F "sampling_rate_hz=1000" \\
  -F "file=@sample_emg.csv"
```

CSV files should contain at least one numeric signal column. If a file contains multiple numeric columns, the API currently selects the first numeric column unless the `channel` form field matches a column name. Provide the sampling rate explicitly; do not assume it from the file name.

## Synthetic sample data

`sample-data/` contains six generated CSV examples (one per signal family). They are synthetic demonstration signals, not measured physiological data and not suitable for clinical validation.

## Live device acquisition

The interface and WebSocket endpoint are scaffolding only. Real-time support requires selecting specific hardware and implementing a device adapter using its vendor SDK or supported transport. No live hardware connection is active in this version.

## Project structure

```text
biomedical-buddy/
├── frontend/src/       # React application and styles
├── backend/app/        # FastAPI endpoints and signal processors
├── docs/ARCHITECTURE.md
├── index.html
├── package.json
└── vite.config.js
```

## Important engineering notes

- Feature estimates are exploratory and depend on correct units, channel metadata, sampling frequency, sensor placement and acquisition protocol.
- The current prototype does not implement full clinical-grade artifact rejection, calibration, signal quality scoring or diagnostic algorithms.
- Add PostgreSQL, private object storage, authentication, authorization, encryption, consent and audit logs before storing real participant data.
- Keep any future AI layer separate from raw signal processing. AI must not invent clinical interpretations or replace validated algorithms and professional review.

## Third-party sources reviewed

The supplied HealthBuddy archive is described in its README as a hackathon demo prototype and has no LICENSE file in the supplied ZIP. Its code is not copied into this scaffold. Biomni's supplied archive includes an Apache-2.0 license and is a biomedical research agent. The supplied pyomeca BioBuddy archive includes an MIT license and focuses on biomechanical/musculoskeletal modeling. See `docs/ARCHITECTURE.md` for the assessment.

## Synthetic sample files

| Signal | File | Sampling rate to enter |
|---|---|---:|
| ECG | `sample-data/synthetic_ecg.csv` | 250 Hz |
| EMG | `sample-data/synthetic_emg.csv` | 1,000 Hz |
| EEG | `sample-data/synthetic_eeg.csv` | 250 Hz |
| Respiration | `sample-data/synthetic_respiration.csv` | 25 Hz |
| PPG | `sample-data/synthetic_ppg.csv` | 100 Hz |
| EDA | `sample-data/synthetic_eda.csv` | 16 Hz |

The UI pre-fills a representative rate when a signal tab is selected. Confirm the actual rate from the acquisition metadata before analyzing real recordings.
