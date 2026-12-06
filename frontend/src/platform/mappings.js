// How anatomy, signals, devices and biomechanics relate to each other.
//
// Structure names below are FMA concept names that exist in the Human Atlas manifest
// (public/models/v1/atlas.json, BodyParts3D 4.0). They were checked against the manifest; a structure that is
// not found at runtime is shown without a 3D highlight rather than mapped to something else.
// The model has no joint-capsule concepts, so joints are represented by the bones that form them.

export const STRUCTURE_GROUPS = [
  { id: 'muscles', label: 'Muscles', hint: 'Surface EMG sites' },
  { id: 'organs', label: 'Organs and vessels', hint: 'ECG, PPG, respiration, EEG' },
  { id: 'joints', label: 'Joints and bones', hint: 'Biomechanics' },
  { id: 'skin', label: 'Skin', hint: 'EDA' },
];

export const STRUCTURES = [
  // Muscles (EMG)
  { key: 'rectus-femoris', label: 'Rectus femoris', group: 'muscles', concepts: ['rectus femoris'], region: 'Anterior thigh', modalities: ['EMG'], devices: ['emg', 'imu'], joints: ['knee', 'hip'], actions: 'Knee extension, hip flexion', placement: 'Midway between the anterior superior iliac spine and the top of the patella (SENIAM).' },
  { key: 'vastus-lateralis', label: 'Vastus lateralis', group: 'muscles', concepts: ['vastus lateralis'], region: 'Lateral thigh', modalities: ['EMG'], devices: ['emg', 'imu'], joints: ['knee'], actions: 'Knee extension', placement: 'Two thirds along the line from the anterior superior iliac spine to the lateral patella (SENIAM).' },
  { key: 'vastus-medialis', label: 'Vastus medialis', group: 'muscles', concepts: ['vastus medialis'], region: 'Medial thigh', modalities: ['EMG'], devices: ['emg'], joints: ['knee'], actions: 'Knee extension, patellar tracking', placement: 'About 80 % along the line from the anterior superior iliac spine to the medial knee joint space (SENIAM).' },
  { key: 'semitendinosus', label: 'Semitendinosus (hamstrings)', group: 'muscles', concepts: ['semitendinosus'], region: 'Posterior thigh', modalities: ['EMG'], devices: ['emg', 'imu'], joints: ['knee', 'hip'], actions: 'Knee flexion, hip extension', placement: 'Midway between the ischial tuberosity and the medial tibial epicondyle (SENIAM).' },
  { key: 'gluteus-maximus', label: 'Gluteus maximus', group: 'muscles', concepts: ['gluteus maximus'], region: 'Buttock', modalities: ['EMG'], devices: ['emg', 'force'], joints: ['hip'], actions: 'Hip extension, external rotation', placement: 'Midway between the sacral vertebrae and the greater trochanter (SENIAM).' },
  { key: 'gluteus-medius', label: 'Gluteus medius', group: 'muscles', concepts: ['gluteus medius'], region: 'Lateral hip', modalities: ['EMG'], devices: ['emg', 'force'], joints: ['hip'], actions: 'Hip abduction, pelvic stability in single-leg stance', placement: 'Midway between the iliac crest and the greater trochanter (SENIAM).' },
  { key: 'tibialis-anterior', label: 'Tibialis anterior', group: 'muscles', concepts: ['tibialis anterior'], region: 'Anterior shin', modalities: ['EMG'], devices: ['emg', 'imu'], joints: ['ankle'], actions: 'Ankle dorsiflexion, foot clearance in swing', placement: 'One third along the line from the fibular head to the medial malleolus (SENIAM).' },
  { key: 'gastrocnemius', label: 'Gastrocnemius', group: 'muscles', concepts: ['head of gastrocnemius'], region: 'Calf', modalities: ['EMG'], devices: ['emg', 'force', 'imu'], joints: ['ankle', 'knee'], actions: 'Ankle plantarflexion, push-off', placement: 'Over the most prominent bulge of the medial or lateral head (SENIAM).' },
  { key: 'soleus', label: 'Soleus', group: 'muscles', concepts: ['soleus'], region: 'Deep calf', modalities: ['EMG'], devices: ['emg', 'force'], joints: ['ankle'], actions: 'Ankle plantarflexion, postural control', placement: 'Two thirds along the line from the medial femoral condyle to the medial malleolus (SENIAM).' },
  { key: 'biceps-brachii', label: 'Biceps brachii', group: 'muscles', concepts: ['long head of biceps brachii', 'short head of biceps brachii'], region: 'Upper arm', modalities: ['EMG'], devices: ['emg', 'imu'], joints: [], actions: 'Elbow flexion, forearm supination', placement: 'On the line from the medial acromion to the cubital fossa, one third from the fossa (SENIAM).' },
  { key: 'forearm-flexors', label: 'Flexor digitorum superficialis', group: 'muscles', concepts: ['flexor digitorum superficialis'], region: 'Anterior forearm', modalities: ['EMG'], devices: ['emg'], joints: [], actions: 'Finger flexion, grip', placement: 'Anterior forearm, over the muscle belly during a gentle grip.' },
  // Organs (ECG, PPG, respiration, EEG)
  { key: 'heart', label: 'Heart', group: 'organs', concepts: ['heart'], region: 'Thorax', modalities: ['ECG', 'PPG'], devices: ['ecg', 'wear'], joints: [], actions: 'Cardiac electrical activity (ECG) and the pulse wave it drives (PPG)', placement: 'ECG electrodes on the chest or limbs according to the lead configuration.' },
  { key: 'lungs', label: 'Lungs', group: 'organs', concepts: ['right lung', 'left lung'], region: 'Thorax', modalities: ['RESP'], devices: ['spiro', 'wear'], joints: [], actions: 'Ventilation: breathing rate and depth', placement: 'Respiration belt around the chest or abdomen; spirometer at the mouth.' },
  { key: 'diaphragm', label: 'Diaphragm', group: 'organs', concepts: ['diaphragm'], region: 'Thorax and abdomen', modalities: ['RESP'], devices: ['spiro', 'wear'], joints: [], actions: 'Main muscle of inspiration', placement: 'Abdominal respiration belt follows diaphragmatic breathing.' },
  { key: 'brain', label: 'Brain', group: 'organs', concepts: ['brain'], region: 'Head', modalities: ['EEG'], devices: ['eeg'], joints: [], actions: 'Cortical electrical activity measured at the scalp', placement: 'Scalp electrodes at 10-20 system positions.' },
  { key: 'radial-artery', label: 'Radial artery', group: 'organs', concepts: ['radial artery'], region: 'Wrist', modalities: ['PPG'], devices: ['wear'], joints: [], actions: 'Peripheral pulse at the wrist', placement: 'Optical sensor on the wrist or a finger clip.' },
  // Joints, represented by their bones (biomechanics)
  { key: 'knee', label: 'Knee (femur, tibia, patella)', group: 'joints', concepts: ['femur', 'tibia', 'patella'], region: 'Lower limb', modalities: ['EMG'], devices: ['imu', 'force'], joints: ['knee'], actions: 'Flexion and extension in gait, squats and jumps', placement: 'IMUs on the thigh and shank estimate the knee angle.' },
  { key: 'hip', label: 'Hip (hip bone, femur)', group: 'joints', concepts: ['hip bone', 'femur'], region: 'Pelvis', modalities: ['EMG'], devices: ['imu', 'force'], joints: ['hip'], actions: 'Flexion, extension and abduction', placement: 'IMUs on the pelvis and thigh estimate the hip angle.' },
  { key: 'ankle', label: 'Ankle (tibia, fibula, talus)', group: 'joints', concepts: ['tibia', 'fibula', 'talus'], region: 'Lower limb', modalities: ['EMG'], devices: ['imu', 'force'], joints: ['ankle'], actions: 'Dorsiflexion and plantarflexion, push-off', placement: 'IMUs on the shank and foot; force plate under the foot.' },
  // Skin (EDA)
  { key: 'skin', label: 'Skin', group: 'skin', concepts: ['skin'], region: 'Whole body (palms and fingers for EDA)', modalities: ['EDA'], devices: ['wear'], joints: [], actions: 'Sweat-gland activity changes skin conductance', placement: 'Two electrodes on the fingers or palm; some wristbands measure at the wrist.' },
];

export const structureByKey = (key) => STRUCTURES.find((s) => s.key === key) || null;
export const structuresFor = (modality) => STRUCTURES.filter((s) => s.modalities.includes(modality) && s.group !== 'joints');

// Laboratory and wearable devices. Nothing here is connected to real hardware in this prototype.
export const LAB_DEVICES = [
  { id: 'emg', name: 'Surface EMG system', short: 'EMG', category: 'Electrophysiology', measures: 'Electrical activity of skeletal muscle', signal: 'Biopotential · µV to mV · 1-2 kHz', modalities: ['EMG'], structures: ['rectus-femoris', 'vastus-lateralis', 'semitendinosus', 'tibialis-anterior', 'gastrocnemius', 'gluteus-medius', 'biceps-brachii'], biomech: ['Muscle activation timing in gait', 'Left/right activation symmetry'], setup: 'Bipolar electrodes over the muscle belly, parallel to the fibres, after skin preparation. Reference electrode on a bony landmark.', limits: 'Cross-talk from neighbouring muscles, motion artefact and skin impedance affect amplitude. Amplitudes are compared after normalisation (for example to a maximal contraction).', demo: 'EMG' },
  { id: 'ecg', name: 'ECG chest strap or patch', short: 'ECG', category: 'Electrophysiology', measures: 'Electrical activity of the heart', signal: 'Biopotential · mV · 250-1000 Hz', modalities: ['ECG'], structures: ['heart'], biomech: [], setup: 'Chest electrodes or strap according to the lead configuration of the device.', limits: 'Heart-rate-only straps may not expose a raw ECG waveform. No diagnostic interpretation is made here.', demo: 'ECG' },
  { id: 'eeg', name: 'EEG headset or cap', short: 'EEG', category: 'Electrophysiology', measures: 'Electrical activity of the brain at the scalp', signal: 'Biopotential · µV · 250-1000 Hz', modalities: ['EEG'], structures: ['brain'], biomech: [], setup: 'Electrodes at 10-20 positions; document montage and reference. Full EEG workflows run in Neurobuddy.', limits: 'Consumer headbands and research caps differ in channel count and raw-data access. Eye and muscle artefacts are common.', demo: 'EEG' },
  { id: 'force', name: 'Force plate', short: 'Force plate', category: 'Biomechanics', measures: 'Ground reaction force and centre of pressure', signal: 'Force · N · 500-2000 Hz', modalities: [], structures: ['ankle', 'knee', 'hip', 'gastrocnemius', 'soleus'], biomech: ['Vertical ground reaction force', 'Stance time', 'Left/right loading symmetry'], setup: 'Mounted flush with the floor or walkway; zeroed before each trial.', limits: 'Needs a clean foot strike on the plate; one plate sees one foot contact at a time.', demo: 'biomechanics' },
  { id: 'imu', name: 'Inertial measurement unit (IMU)', short: 'IMU', category: 'Biomechanics', measures: 'Acceleration, angular velocity and orientation', signal: 'Kinematic · g, °/s · 100-1000 Hz', modalities: [], structures: ['knee', 'hip', 'ankle', 'rectus-femoris', 'tibialis-anterior'], biomech: ['Joint angles from segment orientation', 'Cadence and stride timing', 'Range of motion'], setup: 'Strapped to body segments (pelvis, thigh, shank, foot); calibrated in a known posture.', limits: 'Orientation drifts without magnetometer or reset; joint angles depend on sensor-to-segment calibration.', demo: 'biomechanics' },
  { id: 'spiro', name: 'Spirometer', short: 'Spirometer', category: 'Respiratory', measures: 'Airflow and lung volumes', signal: 'Flow and volume · L/s, L · 100 Hz', modalities: ['RESP'], structures: ['lungs', 'diaphragm'], biomech: [], setup: 'Mouthpiece with nose clip; manoeuvres follow the ATS/ERS standard.', limits: 'No spirometer demo data is bundled. The respiration demo is a belt signal, not airflow. VO₂ needs a metabolic cart.', demo: null },
  { id: 'wear', name: 'Wearable biosensors', short: 'Wearables', category: 'Wearable', measures: 'Pulse (PPG), skin conductance (EDA), breathing and skin temperature', signal: 'Optical and electrical · 4-250 Hz', modalities: ['PPG', 'EDA', 'RESP'], structures: ['radial-artery', 'heart', 'skin', 'lungs'], biomech: [], setup: 'Wrist, finger or chest worn; fit and skin contact determine signal quality.', limits: 'Motion and perfusion affect PPG; temperature and movement affect EDA. SpO₂ needs a calibrated pulse oximeter.', demo: 'PPG' },
];
export const deviceById = (id) => LAB_DEVICES.find((d) => d.id === id) || null;

export const JOINTS = { knee: 'Knee', hip: 'Hip', ankle: 'Ankle' };

// Platform pages added to the workspace (#/workspace/<page>/<param>).
export const PLATFORM_PAGES = [
  { id: 'anatomy', label: 'Anatomy explorer', note: 'Interactive 3D anatomy linked to signals and devices' },
  { id: 'analysis', label: 'Analysis workspace', note: 'EMG, ECG, EEG, PPG, EDA and respiration in one place', defaultParam: 'EMG' },
  { id: 'lab-devices', label: 'Biomedical devices', note: 'Instruments, what they measure and where they go on the body' },
  { id: 'biomechanics', label: 'Biomechanics', note: 'Gait, joint kinematics, ROM, symmetry and ground reaction force' },
  { id: 'insights', label: 'Insights & reports', note: 'Session summary across signals, with CSV and JSON export' },
];
export const PLATFORM_PAGE_IDS = PLATFORM_PAGES.map((p) => p.id);
