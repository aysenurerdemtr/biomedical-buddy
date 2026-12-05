# Biomedical Buddy v0.3 — Release notes

## Added
- Performance Pipelines workspace presenting all 11 Athletic Performance Intelligence pipelines.
- Pipeline-to-signal candidate mapping and explicit additional-input requirements.
- Backend pipeline catalogue endpoint: `GET /api/v1/pipelines`.
- Individualized baseline statistics module and endpoint: `POST /api/v1/baselines/evaluate`.
- Documentation for integration boundaries, baseline lifecycle, data interpretation safeguards and next milestones.
- Neurobuddy label and outbound link to the configured Neurobuddy workspace; internal signal identifier remains `EEG`.

## Important limitations
- Baseline evaluation is stateless and only compares values supplied in the request; it does not persist athlete history or automatically update baselines.
- Pipeline mappings are proposed data relationships, not claims that a biosignal alone can deliver each pipeline's outputs.
- Live device acquisition remains an adapter contract, not a hardware integration.
- Frontend production build could not be verified in this environment because dependency installation timed out. Backend import and endpoint smoke checks passed.
