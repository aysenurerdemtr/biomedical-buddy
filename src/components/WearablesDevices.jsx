import React, { useState } from "react";
import "./WearablesDevices.css";

const categories = [
  {
    name: "Wearables & Devices",
    items: [
      ["Smartwatches", "⌚", "Heart rate, HRV, activity and sleep", "Monitor cardiovascular trends and recovery.", "Heart and cardiovascular system", "Device export"],
      ["ECG Chest Straps", "❤️", "Heart electrical activity and beat intervals", "Monitor cardiac activity during exercise.", "Heart", "CSV, TXT"],
      ["EMG Wearables", "💪", "Muscle electrical activity", "Evaluate muscle activation and fatigue-related signal changes.", "Muscles", "CSV, TXT"],
      ["EEG Headsets / NeuroBody", "🧠", "Brain electrical activity", "Explore brain activity and neurological patterns.", "Brain and nervous system", "EDF, BDF, CSV"],
      ["Sweat Biosensors", "💧", "Sweat rate, sodium, potassium, chloride, lactate and pH", "Understand sweat loss and electrolyte-related changes during exercise.", "Skin and sweat glands", "Supported sensor export"],
      ["IMU Motion Sensors", "🏃", "Acceleration, angular velocity and orientation", "Analyze movement, coordination and biomechanics.", "Joints and musculoskeletal system", "CSV"],
      ["Smart Insoles", "👟", "Foot pressure and pressure distribution", "Evaluate gait, foot loading and movement asymmetry.", "Feet and lower limbs", "Device export"],
      ["Skin Temperature Sensors", "🌡️", "Skin temperature", "Monitor thermal changes during physical activity.", "Skin", "CSV"],
      ["Sleep & HRV Trackers", "🌙", "Sleep patterns and heart rate variability", "Monitor recovery and sleep trends.", "Cardiovascular and nervous systems", "Device export"]
    ]
  },
  {
    name: "Laboratory Equipment",
    items: [
      ["Force Plates", "⚖️", "Ground reaction force and force distribution", "Evaluate strength, jumping performance and asymmetry.", "Lower limbs and musculoskeletal system", "CSV, test report"],
      ["VO₂ Max Systems", "🫁", "Oxygen consumption and carbon dioxide production", "Assess aerobic capacity and exercise physiology.", "Cardiovascular and respiratory systems", "Test report"],
      ["NIRS Sensors", "🔬", "Local tissue oxygenation", "Monitor muscle oxygenation during exercise.", "Muscles and local circulation", "Measurement file"],
      ["Dynamometers", "🏋️", "Muscle force and strength", "Evaluate muscle strength and left-right differences.", "Muscles and joints", "Test report"],
      ["Motion Capture Systems", "🎥", "Body movement and joint kinematics", "Analyze movement technique and biomechanics.", "Skeleton and joints", "Motion data"],
      ["Blood Lactate Analyzers", "🧪", "Blood lactate concentration", "Evaluate metabolic responses and lactate thresholds.", "Muscular and metabolic systems", "Test result"]
    ]
  },
  {
    name: "Biomedical Tests",
    items: [
      ["Blood Biomarkers", "🩸", "CK, CRP and other selected biomarkers", "Monitor indicators associated with muscle damage and inflammation.", "Blood and multiple body systems", "PDF report"],
      ["Hormone Tests", "🧬", "Selected hormone concentrations", "Understand hormonal patterns in clinical context.", "Endocrine system", "PDF report"],
      ["Vitamin & Mineral Tests", "💊", "Vitamin and mineral levels", "Assess nutritional biomarkers.", "Blood and metabolic systems", "PDF report"],
      ["Metabolic Panels", "📊", "Selected metabolic biomarkers", "Evaluate metabolic health indicators.", "Metabolic system", "PDF report"]
    ]
  }
];

export default function WearablesDevices() {
  const [active, setActive] = useState(0);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  const items = categories[active].items.filter(item =>
    item.join(" ").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="wb-page">
      <section className="wb-hero">
        <span className="wb-label">BIOMEDICAL BUDDY</span>
        <h1>Wearables & Devices</h1>
        <p>
          Connecting wearable technologies, biomedical measurements
          and sports science data to understand the human body.
        </p>
        <div className="wb-stats">
          <div><strong>19</strong><span>Technologies</span></div>
          <div><strong>03</strong><span>Main categories</span></div>
          <div><strong>01</strong><span>Integrated platform</span></div>
        </div>
      </section>

      <section className="wb-content">
        <span className="wb-label">EXPLORE</span>
        <h2>Biomedical Technologies</h2>
        <p className="wb-intro">
          Discover measurement technologies and their physiological relevance.
        </p>

        <div className="wb-tabs">
          {categories.map((category, index) => (
            <button
              key={category.name}
              className={active === index ? "active" : ""}
              onClick={() => {
                setActive(index);
                setSearch("");
                setSelected(null);
              }}
            >
              {category.name}
            </button>
          ))}
        </div>

        <h3>{categories[active].name}</h3>

        <input
          className="wb-search"
          placeholder="Search technologies..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <div className="wb-grid">
          {items.map(item => (
            <article className="wb-card" key={item[0]}>
              <div className="wb-card-top">
                <span className="wb-icon">{item[1]}</span>
                <span className="wb-tag">{categories[active].name}</span>
              </div>
              <h3>{item[0]}</h3>
              <p>{item[2]}</p>

              <button
                className="wb-details-btn"
                onClick={() => setSelected(selected === item[0] ? null : item[0])}
              >
                {selected === item[0] ? "Close details" : "Explore technology"} →
              </button>

              {selected === item[0] && (
                <div className="wb-details">
                  <strong>Why is it important?</strong>
                  <p>{item[3]}</p>
                  <strong>Related body structures</strong>
                  <p>{item[4]}</p>
                  <strong>Data acquisition</strong>
                  <p>{item[5]}</p>
                </div>
              )}
            </article>
          ))}
        </div>

        {items.length === 0 && <p>No matching technologies found.</p>}
      </section>

      <section className="wb-integration">
        <span className="wb-label">DATA INTEGRATION</span>
        <h2>From Measurements to Understanding</h2>
        <p>
          Biomedical Buddy aims to organize biomedical measurements
          within a unified user profile.
        </p>
        <div className="wb-flow">
          <span>01 · Upload Data</span>
          <span>02 · Validate</span>
          <span>03 · Analyze</span>
          <span>04 · 3D Body Mapping</span>
        </div>
        <small>
          Initial data acquisition uses supported file uploads.
          Direct device integrations depend on hardware compatibility
          and future development.
        </small>
      </section>
    </main>
  );
}
