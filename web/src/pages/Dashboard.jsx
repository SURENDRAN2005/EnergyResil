import React, { useMemo } from 'react'
import Header from '../components/layout/Header'
import Sidebar from '../components/layout/Sidebar'
import useAppStore from '../store/useAppStore'
import RegionalHeatmapMap from '../components/map/RegionalHeatmapMap'
import { getRiskColor, formatPrice, timeAgo } from '../utils/riskColors'
import { ArrowTrendingUpIcon, ArrowTrendingDownIcon } from '@heroicons/react/24/outline'
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell, Legend
} from 'recharts'

function RiskBar({ score }) {
  const color =
    score >= 75 ? '#c1121f' :
    score >= 55 ? '#c45c34' :
    score >= 30 ? '#c07c00' :
    '#2d6a4f'
  return (
    <div className="risk-bar-bg">
      <div className="risk-bar-fill" style={{ width: `${score}%`, background: color }} />
    </div>
  )
}

const CHART_TOOLTIP_STYLE = {
  background: '#f7f9f4',
  border: '1px solid rgba(152,109,48,0.2)',
  borderRadius: 10,
  fontSize: 11,
  color: '#221c16',
  boxShadow: '0 4px 16px rgba(34,28,22,0.08)',
}

export default function Dashboard() {
  const { snapshot, exchangeRate } = useAppStore()

  const prices     = snapshot?.oil_prices || {}
  const brentPrice = prices['BRENT']?.price_usd || 82
  
  const priceHistory = useMemo(() =>
    Array.from({ length: 12 }, (_, i) => ({
      time: `${12 - i}h`,
      BRENT: +(brentPrice + (Math.random() - 0.5) * 4).toFixed(2),
      WTI:   +(brentPrice - 4 + (Math.random() - 0.5) * 3).toFixed(2),
    })).reverse(),
  [brentPrice])

  if (!snapshot) {
    return (
      <div className="app-layout">
        <Sidebar />
        <div className="main-content">
          <Header title="Live Dashboard" subtitle="Connecting to AI engine…" />
          <div className="page-content">
            <div className="loading-overlay">
              <div className="spinner" />
              <span>Connecting to AI Intelligence Engine…</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const corridors  = snapshot.corridors  || []
  const alerts     = (snapshot.alerts || []).slice(0, 8)
  const spr        = snapshot.spr        || {}
  const refineries = snapshot.refineries || []
  const vessels    = snapshot.vessels    || []

  const healthScore = snapshot.health_score || 0
  const healthColor =
    healthScore > 65 ? '#2d6a4f' :
    healthScore > 40 ? '#c07c00' :
    '#c1121f'

  const corridorData = corridors
    .filter(c => c.india_dependency_pct > 0)
    .sort((a, b) => b.india_dependency_pct - a.india_dependency_pct)
    .map(c => ({
      name: c.code,
      fullName: c.name,
      dependency: c.india_dependency_pct,
      risk: c.risk_score || 0,
      color: c.risk_score >= 75 ? '#c1121f' : c.risk_score >= 55 ? '#c45c34' : c.risk_score >= 30 ? '#c07c00' : '#2d6a4f',
    }))

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Header title="Live Dashboard" subtitle="Real-time smart supply chain monitoring for India" />
        <div className="page-content">

          {/* Critical Alert Banner */}
          {snapshot.critical_alerts > 0 && (
            <div className="notification-banner notification-critical">
              <span className="pulse-critical">⚠</span>
              <strong>{snapshot.critical_alerts} Critical Alert{snapshot.critical_alerts > 1 ? 's' : ''} Active</strong>
              — Immediate action may be required. Check the Alerts panel.
            </div>
          )}

          {/* KPI Row */}
          <div className="stat-grid">
            <div className="stat-card" style={{ '--indicator-color': healthColor }}>
              <div className="stat-label">Supply Chain Health</div>
              <div className="stat-value" style={{ color: healthColor }}>{healthScore.toFixed(0)}</div>
              <div className="stat-sub">/100 overall score</div>
              <div className="progress-bar mt-1">
                <div className="progress-fill" style={{ width: `${healthScore}%`, background: healthColor }} />
              </div>
            </div>

            <div className="stat-card" style={{ '--indicator-color': 'var(--amber)' }}>
              <div className="stat-label">BRENT Crude</div>
              <div className="stat-value" style={{ fontFamily: 'DM Mono, monospace', fontSize: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div>{formatPrice(prices['BRENT']?.price_usd)}</div>
                {exchangeRate && (
                  <div style={{ fontSize: '0.85rem', color: 'var(--clr-text-3)', fontWeight: 500, marginTop: '0.15rem', fontFamily: 'Inter, system-ui, sans-serif' }}>
                    ₹{(prices['BRENT']?.price_usd * exchangeRate).toFixed(2)}
                  </div>
                )}
              </div>
              <div className={`stat-change mt-1 ${(prices['BRENT']?.change_pct_24h || 0) >= 0 ? 'change-up' : 'change-down'}`}>
                {(prices['BRENT']?.change_pct_24h || 0) >= 0
                  ? <ArrowTrendingUpIcon style={{ width: 14, height: 14 }} />
                  : <ArrowTrendingDownIcon style={{ width: 14, height: 14 }} />}
                {Math.abs(prices['BRENT']?.change_pct_24h || 0).toFixed(2)}% (24h)
              </div>
            </div>

            <div className="stat-card" style={{ '--indicator-color': 'var(--teal)' }}>
              <div className="stat-label">Active Vessels</div>
              <div className="stat-value">{vessels.filter(v => v.is_india_bound).length}</div>
              <div className="stat-sub">India-bound tankers</div>
            </div>

            <div className="stat-card" style={{ '--indicator-color': '#c1121f' }}>
              <div className="stat-label">Active Alerts</div>
              <div className="stat-value" style={{ color: snapshot.critical_alerts > 0 ? '#c1121f' : 'var(--ink)' }}>
                {snapshot.active_alerts || 0}
              </div>
              <div className="stat-sub">{snapshot.critical_alerts} critical</div>
            </div>

            <div className="stat-card" style={{ '--indicator-color': 'var(--teal)' }}>
              <div className="stat-label">SPR Level</div>
              <div className="stat-value">{spr.current_fill_pct?.toFixed(0)}%</div>
              <div className="stat-sub">{spr.consumption_days} days of reserves</div>
            </div>

            <div className="stat-card" style={{ '--indicator-color': 'var(--gold)' }}>
              <div className="stat-label">High-Risk Corridors</div>
              <div className="stat-value">
                {corridors.filter(c => ['high', 'severe'].includes(c.risk_level) && ['SH', 'BAB', 'SC', 'WAFR', 'AMR', 'CGH'].includes(c.code)).length}
              </div>
              <div className="stat-sub">of 6 monitored</div>
            </div>
          </div>

          {/* Digital Twin Map — now the regional heatmap */}
          <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
            <div className="card-header">
              <span className="card-title">🗺 Digital Twin — Live Regional View</span>
              <span className="badge badge-green">
                <div style={{ width: 5, height: 5, borderRadius: '50%', background: 'currentColor' }} />
                LIVE
              </span>
            </div>
            <RegionalHeatmapMap />
          </div>

          {/* Corridor Risk + Live Alerts row */}
          <div className="dashboard-grid" style={{ marginBottom: '1.5rem' }}>
            {/* Corridor Risk */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">🚢 Corridor Risk Status</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {corridors.filter(c => ['SH', 'BAB', 'SC', 'WAFR', 'AMR', 'CGH'].includes(c.code)).map(c => {
                  const rc = getRiskColor(c.risk_level || 'low')
                  return (
                    <div key={c.code} className="corridor-row">
                      <div style={{
                        width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
                        background: rc.hex, boxShadow: `0 0 5px ${rc.hex}88`,
                      }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="corridor-name truncate">{c.name}</div>
                        <div className="corridor-meta">{c.india_dependency_pct}% India supply</div>
                      </div>
                      <RiskBar score={c.risk_score || 0} />
                      <span className={`risk-badge risk-${c.risk_level || 'low'}`} style={{ flexShrink: 0, fontSize: '0.6rem' }}>
                        {(c.risk_score || 0).toFixed(0)}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Live Alerts */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">⚡ Live Alerts</span>
                <span className="text-xs text-dim">{alerts.length} recent</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: 340, overflowY: 'auto' }}>
                {alerts.length === 0 && (
                  <div className="text-sm text-dim" style={{ textAlign: 'center', padding: '1.5rem' }}>
                    No active alerts
                  </div>
                )}
                {alerts.map((alert, i) => (
                  <div key={i} className="alert-item">
                    <div className={`alert-dot alert-dot-${alert.severity}`} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="alert-title truncate">{alert.title}</div>
                      <div className="alert-meta">
                        <span className={`risk-badge risk-${alert.severity}`} style={{ fontSize: '0.6rem' }}>
                          {alert.severity}
                        </span>
                        <span>{timeAgo(alert.created_at)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="two-col-grid" style={{ marginBottom: '1.5rem' }}>
            {/* Price Chart */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">📈 Oil Price Trends (24h)</span>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={priceHistory}>
                  <defs>
                    <linearGradient id="brentGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#9b6d0d" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#9b6d0d" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="wtiGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#4e797e" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#4e797e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#775323' }} />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#775323' }} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={v => [`$${v}`, '']} />
                  <Area type="monotone" dataKey="BRENT" stroke="#9b6d0d" fill="url(#brentGrad)" strokeWidth={2} dot={false} />
                  <Area type="monotone" dataKey="WTI"   stroke="#4e797e" fill="url(#wtiGrad)"   strokeWidth={2} dot={false} />
                  <Legend formatter={(val) => <span style={{ fontSize: 11, color: 'var(--ink)' }}>{val}</span>} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Corridor Dependency Chart */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">🔗 India Supply Dependency</span>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={corridorData} layout="vertical">
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#775323' }} unit="%" />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: '#775323' }} width={38} />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    formatter={(v, name, props) => [`${v}%`, props.payload.fullName]}
                  />
                  <Bar dataKey="dependency" name="India Supply %" radius={[0, 4, 4, 0]}>
                    {corridorData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Bar>
                  <Legend formatter={(val) => <span style={{ fontSize: 11, color: 'var(--ink)' }}>{val}</span>} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Refinery + SPR */}
          <div className="two-col-grid">
            <div className="card">
              <div className="card-header">
                <span className="card-title">🏭 Refinery Status</span>
              </div>
              <div className="data-table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Refinery</th>
                      <th>Capacity (kbd)</th>
                      <th>Utilization</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {refineries.map(r => (
                      <tr key={r.name}>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--ink)' }}>{r.city}</div>
                          <div className="text-xs text-dim">{r.operator}</div>
                        </td>
                        <td className="font-mono" style={{ fontFamily: 'DM Mono, monospace', fontSize: '0.85rem' }}>{r.capacity_kbd}</td>
                        <td>
                          <div className="flex items-center gap-sm">
                            <div className="progress-bar" style={{ width: 60, height: 5 }}>
                              <div className="progress-fill" style={{
                                width: `${r.utilization_pct}%`,
                                background: r.utilization_pct > 90 ? 'var(--amber)' : 'var(--teal)',
                              }} />
                            </div>
                            <span className="text-xs font-mono">{r.utilization_pct}%</span>
                          </div>
                        </td>
                        <td><span className="badge badge-green">Operating</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <span className="card-title">🛢️ Strategic Petroleum Reserve</span>
              </div>
              <div style={{ marginBottom: '1.25rem' }}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm">Overall Fill Level</span>
                  <span style={{ fontFamily: 'DM Mono, monospace', fontWeight: 700, fontSize: '0.9rem' }}>
                    {spr.current_fill_pct?.toFixed(1)}%
                  </span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{
                    width: `${spr.current_fill_pct}%`,
                    background: spr.current_fill_pct > 50 ? 'var(--teal)' : spr.current_fill_pct > 30 ? 'var(--amber)' : '#c1121f',
                  }} />
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-xs text-dim">0 MMb</span>
                  <span className="text-xs text-dim">{spr.total_capacity_mmb} MMb capacity</span>
                </div>
              </div>

              <div className="two-col-grid" style={{ gap: '0.75rem', marginBottom: '1.25rem' }}>
                {[
                  { val: spr.consumption_days, label: 'Days of Reserves' },
                  { val: spr.daily_release_capacity_kbd, label: 'Max Release (kbd)' },
                ].map(({ val, label }) => (
                  <div key={label} style={{
                    textAlign: 'center', padding: '0.875rem',
                    background: 'var(--clr-surface-2)', borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--clr-border)',
                  }}>
                    <div style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.4rem', fontWeight: 700, color: 'var(--ink)' }}>{val}</div>
                    <div className="text-xs text-dim" style={{ marginTop: '0.2rem' }}>{label}</div>
                  </div>
                ))}
              </div>

              <div>
                {(spr.locations || []).map(loc => (
                  <div key={loc.name} className="flex items-center gap-sm" style={{ marginBottom: '0.5rem' }}>
                    <span className="text-sm" style={{ flex: 1, color: 'var(--ink)' }}>{loc.name}</span>
                    <div className="progress-bar" style={{ width: 80, height: 5 }}>
                      <div className="progress-fill" style={{ width: `${loc.fill_pct}%` }} />
                    </div>
                    <span className="text-xs font-mono">{loc.fill_pct}%</span>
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
