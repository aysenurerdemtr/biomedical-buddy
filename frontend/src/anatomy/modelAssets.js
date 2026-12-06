// Location of the Human Atlas model files (BodyParts3D 4.0, CC BY 4.0, see public/models/v1/ATTRIBUTION.md).
//
// The files live in the Git repository under public/models/<version>/ and are served by the static host
// (Cloudflare Pages). public/_headers gives that folder long-lived immutable caching, which is only safe
// because the path is versioned: when the model changes, copy it to a new folder (v2), bump MODEL_VERSION,
// and keep the old folder until no deployed page references it.
//
// atlas.json is kept byte-for-byte as published upstream. Its chunk entries use upstream paths such as
// "/models/body-0.bin.gz"; resolveModelUrl() keeps only the file name and points it at the versioned folder.
export const MODEL_VERSION = 'v1';
export const MODEL_BASE = `${import.meta.env.BASE_URL}models/${MODEL_VERSION}/`;
export const ATLAS_URL = `${MODEL_BASE}atlas.json`;
export const MODEL_CHUNK_COUNT = 15;

export function resolveModelUrl(upstreamPath) {
  const name = String(upstreamPath).split('/').pop();
  return `${MODEL_BASE}${name}`;
}

// The manifest is fetched once per page load and shared by every view that needs it.
let atlasPromise = null;
export function loadAtlas() {
  if (!atlasPromise) {
    atlasPromise = fetch(ATLAS_URL)
      .then((r) => { if (!r.ok) throw new Error(`The anatomy manifest could not be loaded (HTTP ${r.status}).`); return r.json(); })
      .catch((e) => { atlasPromise = null; throw e; });
  }
  return atlasPromise;
}

// Total compressed download for the model chunks, from the manifest (bytes).
export const modelDownloadBytes = (atlas) => atlas.chunks.reduce((s, c) => s + (c.gzipBytes || c.bytes), 0);

// Concept name -> part ids, case-insensitive, for the curated structure mappings.
export function conceptIndex(atlas) {
  const byName = new Map();
  for (const c of atlas.concepts) { const k = c.name.toLowerCase(); if (!byName.has(k)) byName.set(k, c); }
  return byName;
}
export function partsForConcepts(atlas, names, index = conceptIndex(atlas)) {
  const ids = new Set();
  for (const n of names) index.get(n.toLowerCase())?.elements.forEach((id) => ids.add(id));
  const known = new Set(atlas.parts.map((p) => p.id));
  return [...ids].filter((id) => known.has(id));
}

// Device conditions where a 33 MB download should wait for an explicit tap.
export function shouldAskBeforeDownload() {
  const c = typeof navigator !== 'undefined' ? navigator.connection : null;
  return !!(c && (c.saveData || /(^|-)2g|3g/.test(c.effectiveType || '')));
}

export function webglAvailable() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
