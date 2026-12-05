from __future__ import annotations

from io import BytesIO, StringIO
from typing import Literal

import numpy as np
import pandas as pd
from fastapi import FastAPI, File, Form, HTTPException, UploadFile, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field
from .baseline import evaluate_against_baseline
from .pipeline_registry import PIPELINES, BASELINE_COMPONENTS
from fastapi.middleware.cors import CORSMiddleware
from scipy.signal import butter, find_peaks, sosfiltfilt, welch

SignalType = Literal["ECG", "EMG", "EEG", "RESP", "PPG", "EDA"]
app = FastAPI(title="Biomedical Buddy API", version="0.3.0", description="Prototype API for multi-biosignal ingestion and feature extraction.")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

SIGNAL_INFO = {
    "ECG": {"name": "Electrocardiography", "unit": "mV", "formats": ["csv", "txt"]},
    "EMG": {"name": "Electromyography", "unit": "mV", "formats": ["csv", "txt"]},
    "EEG": {"name": "Electroencephalography", "unit": "µV", "formats": ["csv", "txt", "edf", "bdf"]},
    "RESP": {"name": "Respiration", "unit": "a.u.", "formats": ["csv", "txt"]},
    "PPG": {"name": "Photoplethysmography", "unit": "a.u.", "formats": ["csv", "txt"]},
    "EDA": {"name": "Electrodermal activity", "unit": "µS", "formats": ["csv", "txt"]},
}

class BaselineEvaluationRequest(BaseModel):
    athlete_id: str = Field(min_length=1, max_length=120)
    pipeline_id: str = Field(min_length=1, max_length=80)
    metric_name: str = Field(min_length=1, max_length=120)
    historical_values: list[float] = Field(min_length=3, max_length=10000)
    current_value: float
    unit: str | None = Field(default=None, max_length=32)
    context: dict = Field(default_factory=dict)


@app.get("/health")
def health():
    return {"status": "ok", "service": "biomedical-buddy-api", "version": "0.3.0"}

@app.get("/api/v1/signals")
def list_signals():
    return {"signals": [{"id": key, **value} for key, value in SIGNAL_INFO.items()]}


@app.get("/api/v1/pipelines")
def list_performance_pipelines():
    return {"pipelines": PIPELINES, "baseline_components": BASELINE_COMPONENTS,
            "notice": "Signal mappings indicate potential supporting inputs, not sufficient evidence to complete a pipeline."}


@app.post("/api/v1/baselines/evaluate")
def evaluate_individual_baseline(payload: BaselineEvaluationRequest):
    known = {item["id"] for item in PIPELINES}
    if payload.pipeline_id not in known:
        raise HTTPException(status_code=422, detail="Unknown pipeline_id. Retrieve valid IDs from GET /api/v1/pipelines.")
    try:
        result = evaluate_against_baseline(payload.historical_values, payload.current_value)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return {
        "athlete_id": payload.athlete_id,
        "pipeline_id": payload.pipeline_id,
        "metric_name": payload.metric_name,
        "unit": payload.unit,
        "context": payload.context,
        **result,
    }


def _load_signal(file_bytes: bytes, filename: str, channel: str | None = None) -> np.ndarray:
    suffix = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if suffix in {"csv", "txt"}:
        try:
            frame = pd.read_csv(BytesIO(file_bytes)) if suffix == "csv" else pd.read_csv(StringIO(file_bytes.decode("utf-8")), sep=None, engine="python", header=None)
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Could not parse tabular file: {exc}") from exc
        if frame.empty:
            raise HTTPException(status_code=400, detail="The uploaded file contains no rows.")
        if channel and channel in frame.columns:
            series = pd.to_numeric(frame[channel], errors="coerce")
        else:
            numeric = frame.select_dtypes(include=[np.number])
            if numeric.empty:
                numeric = frame.apply(pd.to_numeric, errors="coerce").dropna(axis=1, how="all")
            if numeric.empty:
                raise HTTPException(status_code=400, detail="No numeric signal column found. Provide a numeric column or channel name.")
            preferred = [c for c in numeric.columns if str(c).lower() not in {"time", "timestamp", "sample", "index"}]
            series = numeric[preferred[0] if preferred else numeric.columns[0]]
        values = pd.to_numeric(series, errors="coerce").dropna().to_numpy(dtype=float)
    elif suffix in {"edf", "bdf"}:
        try:
            import mne
            raw = mne.io.read_raw_edf(BytesIO(file_bytes), preload=True, verbose="ERROR") if suffix == "edf" else mne.io.read_raw_bdf(BytesIO(file_bytes), preload=True, verbose="ERROR")
            picks = mne.pick_types(raw.info, eeg=True, emg=True, ecg=True, misc=True, exclude=[])
            if len(picks) == 0:
                raise HTTPException(status_code=400, detail="No supported channels were found in the recording.")
            values = raw.get_data(picks=[picks[0]])[0]
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Could not read EDF/BDF file: {exc}") from exc
    else:
        raise HTTPException(status_code=415, detail="Supported backend formats are CSV/TXT and EDF/BDF (for supported channel recordings).")
    if len(values) < 16:
        raise HTTPException(status_code=400, detail="At least 16 numeric samples are required for a preview analysis.")
    if not np.isfinite(values).all():
        values = values[np.isfinite(values)]
    if len(values) < 16:
        raise HTTPException(status_code=400, detail="Not enough finite numeric samples remain after cleaning.")
    return values


def _safe_bandpass(x: np.ndarray, fs: float, low: float, high: float) -> np.ndarray:
    nyquist = fs / 2
    low = max(0.01, low)
    high = min(high, nyquist * 0.95)
    if high <= low or fs <= 2:
        return x - np.mean(x)
    sos = butter(3, [low, high], btype="bandpass", fs=fs, output="sos")
    try:
        return sosfiltfilt(sos, x)
    except ValueError:
        return x - np.mean(x)


def _peak_metrics(x: np.ndarray, fs: float, min_gap_s: float = 0.35) -> dict:
    centered = x - np.median(x)
    prominence = max(float(np.std(centered) * 0.45), 1e-9)
    peaks, _ = find_peaks(centered, distance=max(1, int(fs * min_gap_s)), prominence=prominence)
    if len(peaks) < 2:
        return {"detected_peaks": int(len(peaks)), "mean_rate_bpm": None, "interval_mean_s": None}
    intervals = np.diff(peaks) / fs
    plausible = intervals[(intervals >= 0.25) & (intervals <= 3.0)]
    if len(plausible) == 0:
        return {"detected_peaks": int(len(peaks)), "mean_rate_bpm": None, "interval_mean_s": None}
    mean_interval = float(np.mean(plausible))
    return {"detected_peaks": int(len(peaks)), "mean_rate_bpm": round(60 / mean_interval, 2), "interval_mean_s": round(mean_interval, 3)}


def analyze_signal(signal_type: str, x: np.ndarray, fs: float) -> dict:
    x = np.asarray(x, dtype=float)
    duration = len(x) / fs
    result = {
        "signal_type": signal_type,
        "sample_count": int(len(x)),
        "sampling_rate_hz": fs,
        "duration_seconds": round(duration, 3),
        "raw_min": round(float(np.min(x)), 6),
        "raw_max": round(float(np.max(x)), 6),
        "raw_mean": round(float(np.mean(x)), 6),
        "raw_std": round(float(np.std(x)), 6),
        "features": {},
        "preview": x[: min(len(x), 2500)][:: max(1, len(x) // 1200)].round(6).tolist(),
        "notice": "Research feature estimates only. Not a medical interpretation or diagnostic result.",
    }
    if signal_type == "ECG":
        clean = _safe_bandpass(x, fs, 0.5, 40)
        result["features"] = {"filtered_rms": round(float(np.sqrt(np.mean(clean**2))), 6), **_peak_metrics(clean, fs, 0.35)}
    elif signal_type == "EMG":
        clean = _safe_bandpass(x, fs, 20, min(450, fs * 0.45))
        result["features"] = {"rms": round(float(np.sqrt(np.mean(clean**2))), 6), "mean_absolute_value": round(float(np.mean(np.abs(clean))), 6), "integrated_emg": round(float(np.sum(np.abs(clean)) / fs), 6), "zero_crossings": int(np.sum(np.diff(np.signbit(clean)) != 0))}
    elif signal_type == "EEG":
        clean = _safe_bandpass(x, fs, 0.5, min(45, fs * 0.45))
        freqs, power = welch(clean, fs=fs, nperseg=min(2048, len(clean)))
        bands = {"delta": (0.5, 4), "theta": (4, 8), "alpha": (8, 13), "beta": (13, 30), "gamma": (30, 45)}
        powers = {}
        for name, (lo, hi) in bands.items():
            mask = (freqs >= lo) & (freqs < min(hi, fs / 2))
            powers[name] = round(float(np.trapz(power[mask], freqs[mask])) if mask.any() else 0.0, 8)
        result["features"] = {"band_power_estimates": powers, "filtered_rms": round(float(np.sqrt(np.mean(clean**2))), 6)}
    elif signal_type == "RESP":
        clean = _safe_bandpass(x, fs, 0.05, min(1.0, fs * 0.45))
        result["features"] = {"breathing_cycle_estimate": _peak_metrics(clean, fs, 1.5), "signal_rms": round(float(np.sqrt(np.mean(clean**2))), 6)}
    elif signal_type == "PPG":
        clean = _safe_bandpass(x, fs, 0.5, min(8, fs * 0.45))
        result["features"] = {"pulse_rate_estimate": _peak_metrics(clean, fs, 0.35), "pulse_amplitude_range": round(float(np.ptp(clean)), 6)}
    elif signal_type == "EDA":
        smooth = _safe_bandpass(x, fs, 0.01, min(1.0, fs * 0.45))
        result["features"] = {"conductance_mean": round(float(np.mean(x)), 6), "conductance_std": round(float(np.std(x)), 6), "slow_component_rms": round(float(np.sqrt(np.mean(smooth**2))), 6)}
    return result


@app.post("/api/v1/analyze")
async def upload_and_analyze(
    signal_type: SignalType = Form(...),
    sampling_rate_hz: float = Form(..., gt=0),
    channel: str | None = Form(default=None),
    file: UploadFile = File(...),
):
    if signal_type not in SIGNAL_INFO:
        raise HTTPException(status_code=422, detail="Unsupported signal type.")
    suffix = file.filename.rsplit(".", 1)[-1].lower() if file.filename and "." in file.filename else ""
    if suffix not in SIGNAL_INFO[signal_type]["formats"]:
        raise HTTPException(status_code=415, detail=f"{signal_type} currently accepts: {', '.join(SIGNAL_INFO[signal_type]['formats'])}.")
    contents = await file.read()
    if len(contents) > 50 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File exceeds the 50 MB prototype limit.")
    values = _load_signal(contents, file.filename or "recording.csv", channel)
    return {"filename": file.filename, "analysis": analyze_signal(signal_type, values, sampling_rate_hz)}


@app.websocket("/ws/acquisition/{signal_type}")
async def live_acquisition(websocket: WebSocket, signal_type: str):
    if signal_type not in SIGNAL_INFO:
        await websocket.close(code=1008, reason="Unsupported signal type")
        return
    await websocket.accept()
    await websocket.send_json({"event": "connected", "signal_type": signal_type, "message": "Prototype stream gateway. A hardware/vendor adapter must publish timestamped samples."})
    try:
        while True:
            payload = await websocket.receive_json()
            # Expected adapter payload: {"timestamp": ISO-8601, "sampling_rate_hz": number, "channels": {"CH1": [samples]}}
            if not isinstance(payload, dict) or "channels" not in payload:
                await websocket.send_json({"event": "error", "message": "Expected a timestamped payload with a channels object."})
                continue
            await websocket.send_json({"event": "ack", "received_channels": list(payload["channels"].keys())})
    except WebSocketDisconnect:
        return
