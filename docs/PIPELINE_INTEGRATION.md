# Biomedical Buddy × Athletic Performance Intelligence

## Purpose and boundaries

Biomedical Buddy is the biomedical data and signal workspace. Athletic Performance Intelligence (API) is the downstream performance-analysis framework. Biomedical Buddy can provide selected signal recordings, quality metadata and derived features to API pipelines. It does not, by itself, implement all 11 performance pipelines.

The 11 pipeline names and their scope below follow the supplied *Athletic Performance Intelligence — Pipeline Directory & Universal Individualized Baseline Framework*. The input mappings are engineering proposals: a listed signal may support a pipeline but is not sufficient to complete it.

## Pipeline catalogue and candidate inputs

| # | Pipeline from source | Biomedical Buddy contribution | Additional inputs commonly required |
|---:|---|---|---|
| 1 | Physiological Analysis | ECG, PPG, respiration and EDA features | Blood biomarkers, validated HRV/RHR streams, lactate testing, metabolic cart |
| 2 | Neural and Cognitive Analysis | Neurobuddy/EEG signal processing and channel features | Event markers, cognitive tasks, reaction-time tests |
| 3 | Biomechanical Analysis | EMG activation features and muscle/task metadata | IMUs, motion capture/video, force plates, joint kinematics |
| 4 | Athletic Performance and Endurance | ECG, EMG, respiration and PPG context | GPS, timing gates, force data, metabolic cart, training logs |
| 5 | Recovery and Readiness | ECG, PPG, EDA and EEG context | Sleep data, training load, athlete-reported recovery |
| 6 | Psychological and Behavioral Analysis | EDA and EEG research features | Validated questionnaires, self-report, experimental context |
| 7 | Nutrition and Metabolic Analysis | Biomedical Buddy can accept selected lab-related metadata in a future extension | Nutrition logs, hydration, body composition, metabolic biomarkers |
| 8 | Environmental and Contextual Analysis | Session timestamps and contextual metadata | Temperature, humidity, altitude, surface, travel and routine data |
| 9 | Injury Prevention and Risk Assessment | EMG and physiological trends as supporting observations | Training load, injury history, movement/force data; never infer injury from a signal alone |
| 10 | Personalized Performance Intelligence | Cross-signal feature and session metadata handoff | Outputs from all relevant pipelines and contextual data |
| 11 | Competition and Competitive Performance | Multimodal recordings aligned to event/session timeline | Competition results, sport-specific metrics and event context |

## Universal individualized baseline

The source framework requires every pipeline to establish, maintain and update its own athlete baseline. The shared lifecycle is:

1. Baseline initialization
2. Data validation
3. Baseline modeling
4. Dynamic updating
5. Historical tracking
6. Deviation detection
7. Contextual analysis
8. Insight generation

The prototype baseline endpoint currently performs transparent descriptive statistics and a z-score comparison against supplied historical values. It is stateless: it does not persist athlete records or automatically update baselines. A production implementation needs consent, identity/access controls, a database, auditability, protocol-aware quality checks, minimum history rules, robust outlier handling and pipeline-specific validation.

## API additions in v0.3

- `GET /api/v1/pipelines` — returns the 11-pipeline catalogue and eight baseline components.
- `POST /api/v1/baselines/evaluate` — compares a current metric against supplied historical observations.

Example request:

```json
{
  "athlete_id": "demo-athlete-01",
  "pipeline_id": "physiological",
  "metric_name": "resting_heart_rate",
  "unit": "bpm",
  "historical_values": [54, 56, 55, 53, 57, 55],
  "current_value": 59,
  "context": {"measurement_condition": "morning_rest"}
}
```

This returns a statistical comparison, not a medical assessment, readiness score or injury prediction. A production baseline should not be established from arbitrary or mixed-protocol observations.

## Signal interpretation safeguards

- ECG-derived beat intervals and HRV require adequate recording duration, signal quality and a defined protocol.
- Surface EMG amplitude is not a direct measurement of muscle force. Electrode placement, normalization, crosstalk and task protocol matter.
- EEG features depend on montage, reference, artifacts, channel quality and experimental context.
- A respiration belt does not measure VO2. VO2 requires suitable gas-exchange measurement, generally with ventilation and oxygen/carbon-dioxide analysis.
- SpO2 requires suitable pulse-oximetry hardware and validated algorithms; generic PPG waveform processing is not enough.
- EDA is not a specific or standalone measure of stress, emotion or psychological state.
- Statistical deviations are not diagnoses and should not be presented as definitive injury predictions.

## Neurobuddy integration

The Neurobuddy navigation entry opens the configured Neurobuddy web workspace in a new tab. EEG remains the internal signal identifier for data and backend processing. The current integration is a web link, not an authenticated API/data integration.

## Next implementation milestones

1. Define canonical participant, session, device, channel and measurement metadata schemas.
2. Add data-quality reports and signal-specific protocol validation.
3. Persist versioned athlete baselines with explicit baseline windows and update policies.
4. Add EMG-to-muscle, side, electrode-placement and movement-task annotation.
5. Integrate external movement, force, GPS, sleep, lab and metabolic-cart data through documented adapters.
6. Add secure authentication, consent, encryption, retention and audit logs before identifiable health data.
7. Validate each pipeline with suitable datasets and domain review before any user-facing predictive claims.
