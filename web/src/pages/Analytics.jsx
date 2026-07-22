import React from 'react'
import Header from '../components/layout/Header'
import Sidebar from '../components/layout/Sidebar'
import useAppStore from '../store/useAppStore'
import { getRiskColor } from '../utils/riskColors'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid
} from 'recharts'

export default function Analytics() {
  const { snapshot } = useAppStore()
  const corridors  = snapshot?.corridors || []
  const prices     = snapshot?.oil_prices || {}
  const vessels    = snapshot?.vessels || []
  const alerts     = snapshot?.alerts || []

  // Alert severity distribution
  const alertDist = ['critical', 'high', 'moderate', 'low'].map(s => ({
    name: s,
    value: alerts.filter(a => a.severity === s).length,
    color: getRiskColor(s === 'critical' ? 'severe' : s === 'high' ? 'high' : s === 'moderate' ? 'moderate' : 'low').hex,
  })).filter(d => d.value > 0)

  // Corridor risk comparison
  const corridorChart = corridors.filter(c => ['SH', 'BAB', 'SC', 'WAFR', 'AMR', 'CGH'].includes(c.code)).map(c => ({
    name: c.code,
    risk: c.risk_score || 0,
    dependency: c.india_dependency_pct || 0,
  }))

  // Price history simulation
  const brentBase = prices['BRENT']?.price_usd || 82
  const priceHist = Array.from({ length: 30 }, (_, i) => ({
    day: `Day ${i + 1}`,
    BRENT: +(brentBase + (Math.random() - 0.48) * 8 - (i * 0.05)).toFixed(2),
    WTI:   +(brentBase - 4 + (Math.random() - 0.48) * 6 - (i * 0.04)).toFixed(2),
  }))

  // Vessel status
  const vesselStatus = [
    { name: 'Underway', value: vessels.filter(v => v.status === 'underway').length, color: '#10b981' },
    { name: 'Anchored',  value: vessels.filter(v => v.status === 'anchored').length, color: '#3b82f6' },
    { name: 'Delayed',   value: vessels.filter(v => v.status === 'delayed').length, color: '#f97316' },
    { name: 'At Port',   value: vessels.filter(v => v.status === 'at_port').length, color: '#6366f1' },
  ].filter(d => d.value > 0)

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Header title="Analytics" subtitle="Supply chain performance metrics and trend analysis" />
        <div className="page-content">

          <div className="two-col-grid mb-2" style={{ marginBottom: '1.5rem' }}>
            {/* Price 30-day trend */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">📈 Oil Price Trend (30 days)</span>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={priceHist}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="day" tick={{ fontSize: 9, fill: '#64748b' }} interval={4} />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ background: '#1a2233', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 11 }} formatter={v => [`$${v}`, '']} />
                  <Line type="monotone" dataKey="BRENT" stroke="#f59e0b" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="WTI"   stroke="#3b82f6" strokeWidth={2} dot={false} />
                  <Legend formatter={(val) => <span style={{ fontSize: 11, color: 'var(--ink)' }}>{val}</span>} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Corridor Risk vs Dependency */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">🎯 Risk vs Supply Dependency</span>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={corridorChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ background: '#1a2233', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 11 }} />
                  <Bar dataKey="risk"       name="Risk Score"    fill="#ef4444" opacity={0.8} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="dependency" name="India Supply %" fill="#3b82f6" opacity={0.8} radius={[4, 4, 0, 0]} />
                  <Legend formatter={(val) => <span style={{ fontSize: 11, color: 'var(--ink)' }}>{val}</span>} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="three-col-grid">
            {/* Alert distribution */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">🔔 Alert Distribution</span>
              </div>
              {alertDist.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={alertDist} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={4}>
                      {alertDist.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: '#1a2233', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 11 }} />
                    <Legend formatter={(val) => <span style={{ fontSize: 10, color: 'var(--ink)', textTransform: 'capitalize' }}>{val}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="loading-overlay" style={{ height: 200 }}>No alerts data</div>
              )}
            </div>

            {/* Vessel Status */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">🚢 Fleet Status</span>
              </div>
              {vesselStatus.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={vesselStatus} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={4}>
                      {vesselStatus.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: '#1a2233', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 11 }} />
                    <Legend formatter={(val) => <span style={{ fontSize: 10, color: 'var(--ink)' }}>{val}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="loading-overlay" style={{ height: 200 }}>No vessel data</div>
              )}
            </div>

            {/* Key Metrics */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">📋 Key Metrics</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                {[
                  { label: 'Avg Corridor Risk', value: corridors.length > 0 ? (corridors.reduce((a, c) => a + (c.risk_score || 0), 0) / corridors.length).toFixed(1) : '—', unit: '/100', color: 'var(--clr-high)' },
                  { label: 'High-Risk Corridors', value: corridors.filter(c => ['high', 'severe'].includes(c.risk_level)).length, unit: ` / ${corridors.length}`, color: 'var(--clr-severe)' },
                  { label: 'Total Fleet', value: vessels.length, unit: ' tankers', color: 'var(--clr-accent)' },
                  { label: 'Delayed Vessels', value: vessels.filter(v => v.status === 'delayed').length, unit: '', color: 'var(--clr-moderate)' },
                  { label: 'BRENT Price', value: `$${prices['BRENT']?.price_usd?.toFixed(2) || '—'}`, unit: '', color: 'var(--clr-text)' },
                  { label: 'WTI Price', value: `$${prices['WTI']?.price_usd?.toFixed(2) || '—'}`, unit: '', color: 'var(--clr-text)' },
                ].map(({ label, value, unit, color }) => (
                  <div key={label} className="flex items-center justify-between">
                    <span className="text-xs text-dim">{label}</span>
                    <span style={{ fontWeight: 700, fontSize: '0.875rem', color, fontFamily: 'JetBrains Mono, monospace' }}>
                      {value}{unit}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
