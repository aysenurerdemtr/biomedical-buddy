import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

// Shared state that links the platform environments: the structure selected in the anatomy explorer,
// the latest result of each modality, the biomechanics session, and processing settings.
// It lives in the browser session only; nothing is stored or uploaded.
const PlatformContext = createContext(null);

export function PlatformProvider({ children }) {
  const [structure, setStructure] = useState(null);       // STRUCTURES key
  const [results, setResults] = useState({});             // { [modality]: summary }
  const [biomech, setBiomech] = useState(null);           // biomechanics summary
  const [notch, setNotch] = useState(50);                 // 50 | 60 | 0 (off)

  const recordResult = useCallback((modality, summary) => {
    setResults((prev) => ({ ...prev, [modality]: { ...summary, at: new Date().toISOString() } }));
  }, []);
  const clearResults = useCallback(() => { setResults({}); setBiomech(null); }, []);

  const value = useMemo(() => ({ structure, setStructure, results, recordResult, clearResults, biomech, setBiomech, notch, setNotch }),
    [structure, results, recordResult, clearResults, biomech, notch]);
  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
}

export const usePlatform = () => useContext(PlatformContext);

// Wraps children in a provider only when none exists above (App.jsx can also be rendered on its own).
export function EnsurePlatform({ children }) {
  return useContext(PlatformContext) ? children : <PlatformProvider>{children}</PlatformProvider>;
}
