# Biomedical Buddy v0.5 — Interactive Wearable Device Profiles

## What's new
- Every wearable/sensor card in **Live devices** is now clickable.
- Selecting ECG, EMG, Neurobuddy/EEG, Respiration, PPG or EDA opens its own dedicated device detail page.
- Each detail page includes sensor form factor, placement, measured signal, possible acquisition methods, analysis features, research workflow and scientific/technical limitations.
- Device pages link to the corresponding signal analysis workspace.
- Neurobuddy/EEG includes a separate action to open the existing Neurobuddy platform.
- Previous/next device navigation has been added.

## Important status
These are device-category profiles and conceptual illustrations, not confirmed integrations with specific manufacturers. Live connection requires selecting a real model and implementing/testing its protocol, SDK/API or file import path. The pages must not imply a sensor is connected when it is not.

## Validation
- Source-level checks confirm all six device profiles and the dedicated device-detail route are present.
- `npm install` / production build could not be completed in this environment because dependency installation timed out. Run `npm install` and `npm run build` in GitHub Codespaces to complete the frontend validation.
