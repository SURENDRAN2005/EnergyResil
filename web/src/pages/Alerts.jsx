import React, { useState, useEffect } from 'react'
import Header from '../components/layout/Header'
import Sidebar from '../components/layout/Sidebar'
import useAppStore from '../store/useAppStore'
import api from '../utils/api'
import { getRiskColor, formatPrice, timeAgo } from '../utils/riskColors'
import { CheckCircleIcon, XMarkIcon } from '@heroicons/react/24/outline'

export default function Alerts() {
  const { snapshot } = useAppStore()
  const [alerts, setAlerts] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAlerts()
  }, [filter])

  // Also update from snapshot
  useEffect(() => {
    if (snapshot?.alerts) {
      setAlerts(snapshot.alerts)
      setLoading(false)
    }
  }, [snapshot])

  const fetchAlerts = async () => {
    try {
      const params = filter !== 'all' ? { severity: filter } : {}
      const res = await api.get('/alerts/', { params })
      setAlerts(res.data.alerts || [])
    } catch {}
    setLoading(false)
  }

  const acknowledge = async (id) => {
    try {
      await api.post(`/alerts/${id}/acknowledge`)
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, is_acknowledged: true } : a))
    } catch {}
  }

  const filtered = filter === 'all' ? alerts : alerts.filter(a => a.severity === filter)
  const counts = {
    critical: alerts.filter(a => a.severity === 'critical').length,
    high:     alerts.filter(a => a.severity === 'high').length,
    moderate: alerts.filter(a => a.severity === 'moderate').length,
    low:      alerts.filter(a => a.severity === 'low').length,
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Header title="Geopolitical Alerts" subtitle="Automatically-extracted intelligence from global news sources" />
        <div className="page-content">

          {/* Summary Counts */}
          <div className="stat-grid">
            {[
              { key: 'all',      label: 'All Alerts',  count: alerts.length,  color: 'var(--clr-accent)' },
              { key: 'critical', label: 'Critical',    count: counts.critical, color: 'var(--clr-severe)' },
              { key: 'high',     label: 'High',        count: counts.high,     color: 'var(--clr-high)' },
              { key: 'moderate', label: 'Moderate',    count: counts.moderate, color: 'var(--clr-moderate)' },
            ].map(({ key, label, count, color }) => (
              <button
                key={key}
                className="stat-card"
                style={{ '--indicator-color': color, cursor: 'pointer', border: filter === key ? `1px solid ${color}` : undefined, textAlign: 'left' }}
                onClick={() => setFilter(key)}
              >
                <div className="stat-label">{label}</div>
                <div className="stat-value" style={{ color }}>{count}</div>
              </button>
            ))}
          </div>

          {/* Alert List */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">
                {filter === 'all' ? '🔔 All Alerts' : `🔔 ${filter.charAt(0).toUpperCase() + filter.slice(1)} Alerts`}
              </span>
              <span className="text-xs text-dim">{filtered.length} alerts</span>
            </div>

            {loading && <div className="loading-overlay"><div className="spinner" /> Loading alerts...</div>}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {filtered.length === 0 && !loading && (
                <div className="text-sm text-dim" style={{ textAlign: 'center', padding: '2rem' }}>
                  No {filter !== 'all' ? filter : ''} alerts found
                </div>
              )}
              {filtered.map((alert, i) => {
                const rc = getRiskColor(alert.severity === 'critical' ? 'severe' : alert.severity === 'high' ? 'high' : alert.severity === 'moderate' ? 'moderate' : 'low')
                return (
                  <div key={i} className="alert-item" style={{ opacity: alert.is_acknowledged ? 0.5 : 1 }}>
                    <div className={`alert-dot alert-dot-${alert.severity}`} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="flex items-center gap-sm mb-1">
                        <span className={`risk-badge risk-${alert.severity === 'critical' ? 'severe' : alert.severity}`}>
                          {alert.severity?.toUpperCase()}
                        </span>
                        {alert.event_type && (
                          <span className="badge badge-purple">{alert.event_type.replace('_', ' ')}</span>
                        )}
                        {alert.is_acknowledged && (
                          <span className="badge badge-green">Acknowledged</span>
                        )}
                      </div>
                      <div className="alert-title">{alert.title}</div>
                      {alert.summary && (
                        <div className="alert-summary">{alert.summary}</div>
                      )}
                      <div className="alert-meta">
                        {alert.source_name && <span>📰 {alert.source_name}</span>}
                        {alert.affected_corridors?.length > 0 && (
                          <span>🚢 {alert.affected_corridors.join(', ')}</span>
                        )}
                        {alert.confidence && (
                          <span>AI Confidence: {(alert.confidence * 100).toFixed(0)}%</span>
                        )}
                        <span>{timeAgo(alert.created_at)}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
                      {!alert.is_acknowledged && (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => acknowledge(alert.id)}
                          data-tooltip="Acknowledge"
                        >
                          <CheckCircleIcon style={{ width: 14, height: 14 }} />
                        </button>
                      )}
                      {alert.source_url && alert.source_url.startsWith('http') && !alert.source_url.includes('simulated') && (
                        <a
                          href={alert.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-ghost btn-sm"
                          data-tooltip="Open source"
                        >
                          ↗
                        </a>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
