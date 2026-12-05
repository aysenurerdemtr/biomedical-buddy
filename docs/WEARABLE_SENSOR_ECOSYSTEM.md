# Wearable & Sensor Ecosystem — v0.4

## Purpose
Biomedical Buddy presents sensor form factors and acquisition requirements for six biosignal families. The illustrations in the UI are conceptual educational visuals, not product photos, endorsements, validated integrations, or claims that a device is connected.

## Signal-to-sensor guide

| Signal | Example form factor | Placement | Data captured | Important limitation |
|---|---|---|---|---|
| ECG | Chest strap with raw ECG access or ECG patch | Chest, according to lead configuration | Cardiac electrical waveform | A heart-rate-only strap may not expose raw ECG or clinical-quality leads.
| EMG | Surface electrodes, multi-channel EMG unit or EMG sleeve | Over target muscle belly, aligned with fibres | Muscle electrical activity | Generic fitness wearables do not necessarily expose raw EMG. Placement and protocol are essential.
| EEG / Neurobuddy | EEG headband or multi-channel cap | Scalp according to montage | Scalp electrical potentials | Channel count, electrode type, reference and raw-data access vary widely. Neurobuddy is an external platform link, not an EEG sensor.
| Respiration | Chest/abdominal effort belt; airflow sensor for airflow | Chest/abdomen or airway interface as appropriate | Respiratory effort, expansion or airflow depending on sensor | A belt does not measure VO2. VO2 needs gas-exchange equipment.
| PPG | Wrist optical sensor, ring or finger pulse oximeter | Validated optical site | Peripheral pulse waveform; SpO2 only with suitable pulse-oximetry hardware | Motion, fit, perfusion and calibration affect quality.
| EDA | Wristband or finger/palm electrodes | Wrist, fingers or palm depending on device | Skin conductance level and responses | Not a direct or specific measure of emotion or stress.

## Device integration checklist
For each selected model, document: manufacturer and exact model; raw-data availability; signal units; sampling frequency; channel count and mapping; timestamp behavior; export format; BLE/USB/Wi-Fi/vendor SDK or gateway; calibration; synchronization; battery/runtime; firmware; data permissions; and validation evidence.

## Multi-signal devices
One wearable may provide multiple signals (for example, PPG and motion, or ECG and motion) only when its hardware and software actually expose those measurements. The UI should not imply a sensor exists merely because a modality card is present. Use device capability profiles to map one device to one or more verified signal streams.

## Architecture recommendation
Implement a device registry separate from the signal registry. A device profile should declare supported signal types, channel metadata, sampling rates, units, transport adapter, calibration requirements, quality checks and provenance. The acquisition adapter should normalize timestamps and metadata before passing samples to the signal-processing layer.

## Current prototype status
The v0.4 Live Devices page contains conceptual form-factor illustrations and educational requirements. It does not pair with hardware, scan Bluetooth devices, stream data, or validate any named commercial device.
