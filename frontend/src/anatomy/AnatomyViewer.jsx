// Lazy-loaded entry for the 3D anatomy. Importing this module pulls in three.js and the Human Atlas engine,
// so it is only requested when an anatomy view is opened (never on the homepage).
import React from 'react';
import AnatomyScene from './engine/scene';

export default function AnatomyViewer({ atlas, state, onSelect, onProgress, onError, onReady }) {
  return <AnatomyScene atlas={atlas} state={state} onSelect={onSelect} onProgress={onProgress} onError={onError} onReady={onReady} />;
}
