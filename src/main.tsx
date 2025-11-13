import React from 'react';
import { createRoot } from 'react-dom/client'
import { ErrorBoundary } from "react-error-boundary";

// Dev-only: lightweight in-memory KV shim when Spark runtime isn't available.
// Load the shim only in DEV and only if `window.spark` is not already present
// to avoid stomping a real runtime. The shim itself also checks before
// attaching, but this avoids the dynamic import when unnecessary.
if (import.meta.env.DEV && typeof window !== 'undefined') {
  if (!(window as any).spark) {
    // dynamically import without top-level await; start the promise so the
    // shim can attach before other client code runs.
    void import('./dev-spark-kv-shim');
  } else {
    console.info('[dev-spark-kv] window.spark detected; skipping shim import');
  }
}

import "@github/spark/spark"

import App from './App.tsx'
import { ErrorFallback } from './ErrorFallback.tsx'

import "./main.css"
import "./styles/theme.css"
import "./index.css"

// Ensure React is available globally for compatibility
(window as any).React = React;

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
)
