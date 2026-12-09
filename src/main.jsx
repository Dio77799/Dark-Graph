import React from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { installDevTools, startWatchdog } from './lib/watchdog/watchdog'

// Start monitoring before anything renders so early errors are captured too.
startWatchdog()
if (import.meta.env.DEV) installDevTools()

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary fullPage label="Dark Graph">
      <App />
    </ErrorBoundary>
  </React.StrictMode>
)
