# Biomedical Buddy — Technical Architecture (v0.1)

## Product scope
Biomedical Buddy is a research and engineering workspace for six biosignal families: ECG, EMG, EEG, respiration, PPG and EDA. The first iteration supports file-based ingestion and defines a WebSocket gateway contract for future live acquisition. It is not a clinical decision-support or diagnostic product.

## High-level architecture

```mermaid
flowchart TD
  U[Researcher / User] --> FE[React + Vite Web App]
  FE --> API[FastAPI Gateway]
  FE --> WS[WebSocket Acquisition Gateway]
  API --> VAL[File Validation & Metadata]
  VAL --> ROUTER[Signal Router]
  ROUTER --> ECG[ECG Processor]
  ROUTER --> EMG[EMG Processor]
  ROUTER --> EEG[EEG Processor]
  ROUTER --> RESP[Respiration Processor]
  ROUTER --> PPG[PPG Processor]
  ROUTER --> EDA[EDA Processor]
  ECG --> FEAT[Feature & Quality Results]
  EMG --> FEAT
  EEG --> FEAT
  RESP --> FEAT
  PPG --> FEAT
  EDA --> FEAT
  FEAT --> VIS[Visualization & Report Layer]
  WS --> ADAPTER[Device-specific Adapter]
  ADAPTER --> ROUTER
```

## Shared platform services
- Workspace, participant and session metadata (database layer to be added).
- File ingestion and format validation.
- Sampling-rate, unit, channel and timestamp metadata.
- Signal-type routing to isolated processors.
- Common result schema: signal type, sampling rate, duration, sample count, quality flags, features and preview data.
- Visualization, comparisons and report export.
- Authentication, authorization, audit logs and retention policy before real user data.

## Signal-specific processing
| Signal | Initial research features | Notes |
|---|---|---|
| ECG | Filtered waveform, candidate beat peaks, rough rate/interval estimate | Not arrhythmia detection or diagnosis. |
| EMG | Rectified/amplitude features, RMS, MAV, integrated EMG, zero crossings | Electrode placement, muscle, contraction protocol and normalization metadata matter. |
| EEG | Filtered waveform and estimated delta/theta/alpha/beta/gamma band power | Channel montage, reference, artifacts and acquisition metadata are essential. |
| Respiration | Filtered waveform and candidate cycle/rate estimate | Sensor type and calibration must be recorded. |
| PPG | Pulse waveform, candidate peaks and rough pulse-rate estimate | Motion artifacts and sensor location affect quality. |
| EDA | Conductance summary and slow-component estimate | Units, electrode type and tonic/phasic decomposition require protocol-specific handling. |

## File ingestion (first iteration)
- CSV/TXT: numeric column; optional channel name. A sampling rate is supplied by the user because it cannot safely be inferred from a plain sample column.
- EDF/BDF: supported for EEG through MNE in the backend. The initial prototype selects the first supported channel; multi-channel selection is a follow-up task.
- MAT: not enabled in the initial API. Add only after a tested MATLAB reader is implemented.
- Upload limit: 50 MB in the prototype API.

## Live acquisition (second iteration)
The frontend has a device workspace and the backend exposes a WebSocket contract. It does not connect to real hardware yet. Each device requires an adapter that maps vendor SDK/Bluetooth/USB output into timestamped channel blocks:

```json
{
  "timestamp": "2026-12-05T12:00:00Z",
  "sampling_rate_hz": 250,
  "channels": {"ECG_Lead_I": [0.02, 0.03, 0.01]}
}
```

Before implementing a real adapter, choose exact device models and verify their SDK, transport, sampling rates, channel labels, units and licensing.

## API endpoints
- `GET /health` — health check.
- `GET /api/v1/signals` — supported signal metadata.
- `POST /api/v1/analyze` — multipart upload and prototype feature extraction. Fields: `signal_type`, `sampling_rate_hz`, optional `channel`, and `file`.
- `WS /ws/acquisition/{signal_type}` — prototype live-stream acknowledgement contract.

## Recommended next milestones
1. Validate backend processing with public, de-identified sample datasets for all six modalities.
2. Add channel selection, metadata forms, quality checks and artifact flags.
3. Persist users, participants, sessions and dataset metadata in PostgreSQL; store files in private object storage.
4. Add authentication, role-based access, encryption, consent and audit trails before any identifiable/health data.
5. Implement device adapters one device at a time.
6. Add report exports and carefully evaluated AI explanations only after deterministic signal processing is validated.

## Third-party repository assessment
The supplied HealthBuddy archive describes itself as a hackathon demo prototype and has no LICENSE file in the supplied archive; its source code should not be copied into this project unless permission is obtained. Biomni includes Apache-2.0 licensing and is a biomedical research agent rather than a biosignal processor. pyomeca BioBuddy includes an MIT license and is focused on musculoskeletal/biomechanical modeling; it may be evaluated later for a separate biomechanics feature, not treated as an EMG signal-processing engine. This v0.1 scaffold is newly authored and does not embed code from those archives.
