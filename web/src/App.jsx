import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import useAppStore from './store/useAppStore'
import { useWebSocket } from './hooks/useWebSocket'

// Pages
import Login        from './pages/Login'
import Dashboard    from './pages/Dashboard'
import MapPage      from './pages/MapPage'
import ScenarioPage from './pages/ScenarioPage'
import Analytics    from './pages/Analytics'
import Alerts       from './pages/Alerts'
import Suppliers    from './pages/Suppliers'
import Optimization from './pages/Optimization'

import Settings     from './pages/Settings'

// Auth guard
function ProtectedRoute({ children }) {
  const isAuthenticated = useAppStore(s => s.isAuthenticated)
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return children
}

function AppWithWS() {
  useWebSocket() // Connect WebSocket when authenticated
  return null
}

export default function App() {
  const isAuthenticated = useAppStore(s => s.isAuthenticated)
  const fetchExchangeRate = useAppStore(s => s.fetchExchangeRate)

  React.useEffect(() => {
    fetchExchangeRate()
  }, [fetchExchangeRate])

  return (
    <BrowserRouter>
      {isAuthenticated && <AppWithWS />}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#f7f9f4',
            color: '#221c16',
            border: '1px solid rgba(152,109,48,0.2)',
            borderRadius: '10px',
            fontSize: '0.825rem',
            boxShadow: '0 8px 24px rgba(34,28,22,0.12)',
            fontFamily: 'DM Sans, sans-serif',
          },
          success: { iconTheme: { primary: '#2d6a4f', secondary: '#f7f9f4' } },
          error:   { iconTheme: { primary: '#c1121f', secondary: '#f7f9f4' } },
        }}
      />
      <Routes>
        <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <Login />} />
        <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/map" element={<ProtectedRoute><MapPage /></ProtectedRoute>} />
        <Route path="/scenario" element={<ProtectedRoute><ScenarioPage /></ProtectedRoute>} />
        <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
        <Route path="/alerts" element={<ProtectedRoute><Alerts /></ProtectedRoute>} />
        <Route path="/suppliers" element={<ProtectedRoute><Suppliers /></ProtectedRoute>} />
        <Route path="/optimization" element={<ProtectedRoute><Optimization /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
