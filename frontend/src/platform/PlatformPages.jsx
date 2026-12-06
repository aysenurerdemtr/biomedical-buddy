// The platform environments added to the workspace. Loaded on demand by App.jsx, so none of this code
// (and none of the 3D engine, which is split further) is part of the homepage bundle.
import React from 'react';
import { EnsurePlatform } from './PlatformContext';
import AnatomyPage from './pages/AnatomyPage';
import AnalysisPage from './pages/AnalysisPage';
import LabDevicesPage from './pages/LabDevicesPage';
import BiomechanicsPage from './pages/BiomechanicsPage';
import InsightsPage from './pages/InsightsPage';
import './platform.css';

const PAGES = { anatomy: AnatomyPage, analysis: AnalysisPage, 'lab-devices': LabDevicesPage, biomechanics: BiomechanicsPage, insights: InsightsPage };

export default function PlatformPages({ page, param, onParam, onNavigate }) {
  const Page = PAGES[page];
  if (!Page) return null;
  return <EnsurePlatform><Page param={param} onParam={onParam} onNavigate={onNavigate} /></EnsurePlatform>;
}
