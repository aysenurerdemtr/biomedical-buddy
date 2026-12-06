// Content for the full-screen homepage sections.
// `opens` is the workspace environment each section enters (#/workspace/<page>/<param>).
export const SECTIONS = [
  {
    id: 'anatomy',
    index: '01',
    title: 'Human Anatomy',
    kicker: 'Interactive 3D body',
    subtitle: 'Explore the body in 3D and see which signals, sensors and movement measures belong to each muscle, organ and joint.',
    tags: ['2,234 structures', 'Muscles · organs · joints', 'Signal-linked sites', 'Sensor placement', 'BodyParts3D data'],
    opens: { page: 'anatomy' },
    cta: 'Open the anatomy explorer',
    theme: 'deep',
  },
  {
    id: 'emg',
    index: '02',
    title: 'EMG Analysis',
    kicker: 'Electrophysiology',
    subtitle: 'Explore muscle electrical activity through biomedical signal processing and electrophysiological analysis.',
    tags: ['Surface EMG', 'Raw and filtered signal', 'RMS · MAV · iEMG', 'Median frequency'],
    opens: { page: 'analysis', param: 'EMG' },
    cta: 'Enter EMG analysis',
    theme: 'navy',
  },
  {
    id: 'devices',
    index: '03',
    title: 'Biomedical Devices',
    kicker: 'Instrumentation',
    subtitle: 'Explore the technologies used to measure, monitor, and understand human physiological signals.',
    tags: ['EMG', 'EEG', 'ECG', 'Force plate', 'IMU', 'Spirometer', 'Wearable biosensors'],
    opens: { page: 'lab-devices', param: 'emg' },
    cta: 'Explore devices',
    theme: 'deep',
  },
  {
    id: 'biomechanics',
    index: '04',
    title: 'Biomechanics',
    kicker: 'Human movement',
    subtitle: 'Understand human movement through motion analysis, biomechanics, and physiological measurements.',
    tags: ['Gait analysis', 'Running mechanics', 'Joint kinematics', 'Range of motion', 'Muscle activation', 'Movement symmetry', 'Posture', 'Force patterns'],
    opens: { page: 'biomechanics', param: 'knee' },
    cta: 'Explore biomechanics',
    theme: 'navy',
  },
  {
    id: 'signals',
    index: '05',
    title: 'Signal & Data Analysis',
    kicker: 'From signal to evidence',
    subtitle: 'Transform biomedical signals into structured, interpretable scientific information.',
    tags: ['EMG · ECG · EEG', 'PPG · EDA · Respiration', 'Filtering', 'Feature extraction', 'Signal quality', 'Integrated reports'],
    opens: { page: 'analysis', param: 'ECG' },
    cta: 'Open the analysis workspace',
    theme: 'clinical',
  },
];

export const DEVICES = [
  { id: 'emg', name: 'Electromyography', short: 'EMG', measures: 'Electrical activity of skeletal muscle', signal: 'Biopotential · µV to mV · 1–2 kHz' },
  { id: 'eeg', name: 'Electroencephalography', short: 'EEG', measures: 'Electrical activity of the brain at the scalp', signal: 'Biopotential · µV · 250–1000 Hz' },
  { id: 'ecg', name: 'Electrocardiography', short: 'ECG', measures: 'Electrical activity of the heart', signal: 'Biopotential · mV · 250–1000 Hz' },
  { id: 'force', name: 'Force Plate', short: 'Force plate', measures: 'Ground reaction forces and centre of pressure', signal: 'Force · N · 500–2000 Hz' },
  { id: 'imu', name: 'Inertial Measurement Unit', short: 'IMU', measures: 'Acceleration, angular velocity and orientation', signal: 'Kinematic · g, °/s · 100–1000 Hz' },
  { id: 'spiro', name: 'Spirometer', short: 'Spirometer', measures: 'Airflow and lung volumes during breathing', signal: 'Flow and volume · L/s, L · 100 Hz' },
  { id: 'wear', name: 'Wearable Biosensors', short: 'Wearables', measures: 'Pulse, skin conductance and temperature in daily life', signal: 'Optical and electrical · 4–250 Hz' },
];

// Links to every workspace page, so nothing from v0.5 becomes unreachable.
export const WORKSPACE_LINKS = [
  { page: 'anatomy', label: 'Anatomy explorer', note: 'Interactive 3D anatomy linked to signals and devices' },
  { page: 'analysis', param: 'EMG', label: 'Analysis workspace', note: 'EMG, ECG, EEG, PPG, EDA and respiration' },
  { page: 'lab-devices', param: 'emg', label: 'Biomedical devices', note: 'Instruments and where they go on the body' },
  { page: 'biomechanics', param: 'knee', label: 'Biomechanics', note: 'Gait, kinematics, ROM, symmetry, GRF, IMU' },
  { page: 'insights', label: 'Insights & reports', note: 'Session summary with CSV and JSON export' },
  { page: 'overview', label: 'Workspace overview', note: 'Datasets, modules and recent activity' },
  { page: 'signals', param: 'ECG', label: 'Signal workspace', note: 'ECG, EMG, respiration, PPG and EDA modules' },
  { page: 'datasets', label: 'Dataset library', note: 'Recordings and demo datasets' },
  { page: 'devices', label: 'Live devices', note: 'Sensor ecosystem and device profiles' },
  { page: 'reports', label: 'Reports', note: 'Analysis summaries and exports' },
  { page: 'performance', label: 'Performance pipelines', note: '11-pipeline athletic performance framework' },
];
export const NEUROBUDDY_URL = 'https://coach-production-0eb4e039.up.railway.app/#library';
