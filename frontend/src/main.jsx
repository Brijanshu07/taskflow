import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#1e1e3a',
              color: '#e0e0eb',
              border: '1px solid #3d3d66',
              borderRadius: '10px',
              fontSize: '14px',
              fontFamily: 'Sora, sans-serif',
            },
            success: {
              iconTheme: { primary: '#22c55e', secondary: '#0f0f1f' },
            },
            error: {
              iconTheme: { primary: '#f43f5e', secondary: '#0f0f1f' },
            },
            duration: 3500,
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
)
