import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <Toaster
      position="bottom-right"
      toastOptions={{
        style: {
          background: '#0a0f1e',
          color: '#e2e8f0',
          border: '1px solid rgba(0,212,255,0.3)',
          borderRadius: '12px',
          fontFamily: 'Inter, sans-serif',
          fontSize: '13px',
        },
        success: {
          iconTheme: { primary: '#00d4ff', secondary: '#050811' },
        },
        error: {
          iconTheme: { primary: '#f87171', secondary: '#050811' },
        },
      }}
    />
  </StrictMode>,
)
