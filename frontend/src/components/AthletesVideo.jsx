import React from "react";
import "./AthletesVideo.css";

export default function AthletesVideo() {
  return (
    <section className="athletes-video-section">
      <div className="athletes-video-content">
        <span className="athletes-video-label">
          BIOMEDICAL BUDDY FOR ATHLETES
        </span>

        <h2>
          Performance <span>Starts Within.</span>
        </h2>

        <p>
          Understand your body through biomedical data.
          Explore how physiological signals connect with
          the systems that drive athletic performance.
        </p>

        <div className="athletes-video-frame">
          <video controls playsInline preload="metadata">
            <source
              src="/videos/biomedical-buddy-for-athletes-v2.mp4"
              type="video/mp4"
            />
            Your browser does not support HTML video.
          </video>
        </div>

        <div className="athletes-video-technologies">
          <div><strong>ECG</strong><span>Heart activity</span></div>
          <div><strong>EEG</strong><span>Brain activity</span></div>
          <div><strong>EMG</strong><span>Muscle activity</span></div>
        </div>
      </div>
    </section>
  );
}
