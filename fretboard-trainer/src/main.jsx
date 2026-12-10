import React from 'react';
import { createRoot } from 'react-dom/client';
import { Fretboard } from './Fretboard.jsx';
import './style.css';

createRoot(document.getElementById('root')).render(
  <main>
    <h1>Guitar fretboard</h1>
    <Fretboard />
  </main>,
);
