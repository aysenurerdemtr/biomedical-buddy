"""Athletic Performance Intelligence pipeline registry.

Pipeline names and scope are transcribed from the supplied Pipeline Directory.
Signal-to-pipeline relationships are implementation mappings, not claims that one
biosignal alone can complete a pipeline.
"""

PIPELINES = [
    {"id": "physiological", "name": "Physiological Analysis", "focus": "HRV, resting heart rate, cardiovascular response, VO2 max, lactate threshold, blood biomarkers and physiological stress.", "signals": ["ECG", "PPG", "RESP", "EDA"], "additional_inputs": ["blood biomarkers", "metabolic cart", "wearable heart-rate data"]},
    {"id": "neural-cognitive", "name": "Neural and Cognitive Analysis", "focus": "EEG processing, brainwave activity, attention, concentration, mental fatigue research, reaction time and neurofeedback.", "signals": ["EEG"], "additional_inputs": ["reaction-time tasks", "cognitive task markers"]},
    {"id": "biomechanical", "name": "Biomechanical Analysis", "focus": "Gait, running mechanics, movement patterns, joint kinematics, posture, force production, muscular symmetry and range of motion.", "signals": ["EMG"], "additional_inputs": ["IMU / motion capture", "force plates", "video", "joint kinematics"]},
    {"id": "performance-endurance", "name": "Athletic Performance and Endurance", "focus": "Strength, explosive power, sprint speed, acceleration, maximum velocity, aerobic and anaerobic performance, VO2 max and workload.", "signals": ["ECG", "EMG", "RESP", "PPG"], "additional_inputs": ["GPS", "timing gates", "force plates", "metabolic cart", "training logs"]},
    {"id": "recovery-readiness", "name": "Recovery and Readiness", "focus": "Sleep quality and consistency, recovery patterns, fatigue, training adaptation, overreaching indicators and readiness scoring.", "signals": ["ECG", "PPG", "EDA", "EEG"], "additional_inputs": ["sleep data", "training load", "subjective recovery questionnaires"]},
    {"id": "psychological-behavioral", "name": "Psychological and Behavioral Analysis", "focus": "Mood, motivation, perceived exertion, psychological stress, mental resilience and behavioral consistency.", "signals": ["EDA", "EEG"], "additional_inputs": ["validated questionnaires", "athlete self-report", "task context"]},
    {"id": "nutrition-metabolic", "name": "Nutrition and Metabolic Analysis", "focus": "Macronutrients, micronutrients, hydration, energy availability, energy expenditure and metabolic biomarkers.", "signals": [], "additional_inputs": ["nutrition logs", "body composition", "blood biomarkers", "metabolic measurements"]},
    {"id": "environmental-contextual", "name": "Environmental and Contextual Analysis", "focus": "Temperature, altitude adaptation, humidity, surface conditions, training environment, daily routine, travel and jet lag.", "signals": [], "additional_inputs": ["weather and altitude data", "training location", "travel schedule", "surface metadata"]},
    {"id": "injury-risk", "name": "Injury Prevention and Risk Assessment", "focus": "Training load, acute and chronic workload, historical injury context, movement deviations, asymmetry and return-to-performance monitoring.", "signals": ["EMG", "ECG"], "additional_inputs": ["training load", "injury history", "IMU / motion capture", "force and movement data"]},
    {"id": "personalized-intelligence", "name": "Personalized Performance Intelligence", "focus": "Athlete profiling, cross-pipeline integration, anomaly detection, longitudinal analysis, physiological and performance correlations, and personalized recommendations.", "signals": ["ECG", "EMG", "EEG", "RESP", "PPG", "EDA"], "additional_inputs": ["all relevant pipeline outputs and contextual data"]},
    {"id": "competition", "name": "Competition and Competitive Performance", "focus": "Pre-competition readiness, in-competition monitoring, post-competition analysis, pressure response, consistency and competitive trends.", "signals": ["ECG", "EMG", "EEG", "RESP", "PPG", "EDA"], "additional_inputs": ["competition results", "sport-specific metrics", "training and event context"]},
]

BASELINE_COMPONENTS = [
    {"id": "initialization", "name": "Baseline Initialization", "description": "Establish initial individual reference measurements."},
    {"id": "validation", "name": "Data Validation", "description": "Check measurement quality, consistency and suitability for comparison."},
    {"id": "modeling", "name": "Baseline Modeling", "description": "Calculate individual averages, ranges and variability."},
    {"id": "updating", "name": "Dynamic Updating", "description": "Incorporate new measurements without allowing short-term noise to distort the reference."},
    {"id": "history", "name": "Historical Tracking", "description": "Preserve previous baselines and performance trends."},
    {"id": "deviation", "name": "Deviation Detection", "description": "Identify meaningful changes relative to the athlete's own profile."},
    {"id": "context", "name": "Contextual Analysis", "description": "Account for relevant environmental, training and situational factors."},
    {"id": "insights", "name": "Insight Generation", "description": "Translate findings into useful, appropriately qualified information."},
]
