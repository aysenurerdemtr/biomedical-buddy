import React from 'react';
import { createRoot } from 'react-dom/client';
import MainExperience from './experience/MainExperience.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(<React.StrictMode><MainExperience /></React.StrictMode>);
