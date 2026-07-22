import React, { useState, useEffect } from 'react'
import Header from '../components/layout/Header'
import Sidebar from '../components/layout/Sidebar'
import api from '../utils/api'
import { getRiskColor } from '../utils/riskColors'
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts'

export default function Optimization() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/optimization/recommend').then(r => { setData(r.data); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  const suppliers = data?.optimization?.optimized_suppliers || []
  const aiRec     = data?.ai_recommendation || {}
  const opt       = data?.optimization || {}

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Header title="Smart Procurement Engine" subtitle="Multi-criteria supplier optimization for Indian refineries" />
        <div className="page-content">

          {loading && <div className="loading-overlay"><div className="spinner" /> Running optimization engine...</div>}

          {!loading && (
            <>
              {/* Summary */}
              <div className="stat-grid mb-2" style={{ marginBottom: '1.5rem' }}>
                <div className="stat-card" style={{ '--indicator-color': 'var(--clr-safe)' }}>
                  <div className="stat-label">Supply Coverage</div>
                  <div className="stat-value">{opt.supply_coverage_pct}%</div>
                  <div className="stat-sub">of {opt.demand_kbd} kbd demand</div>
                </div>
                <div className="stat-card" style={{ '--indicator-color': opt.supply_gap_kbd > 0 ? 'var(--clr-severe)' : 'var(--clr-safe)' }}>
                  <div className="stat-label">Supply Gap</div>
                  <div className="stat-value" style={{ color: opt.supply_gap_kbd > 0 ? 'var(--clr-severe)' : 'var(--clr-safe)' }}>
                    {opt.supply_gap_kbd?.toFixed(0)} kbd
                  </div>
                  <div className="stat-sub">{opt.supply_gap_kbd > 0 ? 'Gap detected' : 'No gap'}</div>
                </div>
                <div className="stat-card" style={{ '--indicator-color': 'var(--clr-accent)' }}>
                  <div className="stat-label">Top Supplier</div>
                  <div className="stat-value" style={{ fontSize: '1.2rem' }}>{opt.top_recommendation?.country || '—'}</div>
                  <div className="stat-sub">Score: {opt.top_recommendation?.composite_score}</div>
                </div>
                <div className="stat-card" style={{ '--indicator-color': 'var(--clr-accent-2)' }}>
                  <div className="stat-label">Method</div>
                  <div className="stat-value" style={{ fontSize: '1rem', lineHeight: 1.3 }}>{opt.optimization_method || '—'}</div>
                </div>
              </div>

              {/* AI Recommendation */}
              {aiRec.recommendation && (
                <div className="card mb-2" style={{
                  marginBottom: '1.5rem',
                  border: '1px solid rgba(59,130,246,0.3)',
                  background: 'rgba(59,130,246,0.05)',
                }}>
                  <div className="card-header">
                    <span className="card-title" style={{ textTransform: 'uppercase' }}>🤖 Smart Procurement Recommendation</span>
                    <span className="badge badge-blue">Confidence: {((aiRec.confidence || 0.8) * 100).toFixed(0)}%</span>
                  </div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--clr-text-2)', lineHeight: 1.7, marginBottom: '1rem' }}>
                    {aiRec.recommendation}
                  </p>
                  {aiRec.immediate_actions?.length > 0 && (
                    <div>
                      <div className="text-xs font-bold text-dim mb-1" style={{ marginBottom: '0.5rem' }}>IMMEDIATE ACTIONS</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                        {aiRec.immediate_actions.map((a, i) => (
                          <div key={i} style={{ fontSize: '0.825rem', color: '#1e40af', display: 'flex', gap: '0.5rem' }}>
                            <span>→</span><span>{a}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="two-col-grid">
                {/* Supplier Rankings */}
                <div className="card">
                  <div className="card-header">
                    <span className="card-title">🏆 Optimized Supplier Ranking</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {suppliers.map((s, i) => {
                      const stabColor = s.stability_score > 65 ? 'var(--clr-safe)' : s.stability_score > 40 ? 'var(--clr-moderate)' : 'var(--clr-severe)'
                      return (
                        <div key={s.country} style={{
                          display: 'flex', alignItems: 'center', gap: '0.75rem',
                          padding: '0.75rem', borderRadius: 8,
                          background: i === 0 ? 'rgba(59,130,246,0.1)' : 'var(--clr-surface-2)',
                          border: `1px solid ${i === 0 ? 'rgba(59,130,246,0.3)' : 'var(--clr-border)'}`,
                        }}>
                          <div style={{ width: 28, textAlign: 'center', fontSize: '0.85rem', flexShrink: 0 }}>
                            {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i+1}`}
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.875rem' }}>{s.country}</div>
                            <div className="text-xs text-dim">{s.crude_grade} · {s.shipping_days_to_india}d transit</div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div className="font-mono text-xs" style={{ fontWeight: 700 }}>{s.composite_score}/100</div>
                            <div className="text-xs text-dim">{s.allocated_kbd} kbd</div>
                          </div>
                          <div className="risk-bar-bg" style={{ width: 50 }}>
                            <div className="risk-bar-fill" style={{ width: `${s.composite_score}%`, background: 'var(--clr-accent)' }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* Optimization notes */}
                  {opt.notes?.length > 0 && (
                    <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      {opt.notes.map((note, i) => (
                        <div key={i} style={{
                          padding: '0.5rem 0.75rem',
                          background: 'var(--clr-surface-3)',
                          borderRadius: 6,
                          fontSize: '0.78rem',
                          border: '1px solid var(--clr-border)',
                        }}>
                          {note}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Radar Chart for top supplier */}
                {suppliers[0] && (
                  <div className="card">
                    <div className="card-header">
                      <span className="card-title">📊 Top Supplier Score Breakdown</span>
                      <span className="text-xs text-dim">{suppliers[0].country}</span>
                    </div>
                    <ResponsiveContainer width="100%" height={280}>
                      <RadarChart data={[
                        { metric: 'Cost',      score: Math.round(100 - (suppliers[0].cost_usd_bbl - 60) * 2) },
                        { metric: 'Stability', score: suppliers[0].stability_score },
                        { metric: 'Grade Fit', score: Math.round((1 - suppliers[0].corridor_risk / 100) * 85) },
                        { metric: 'Speed',     score: Math.round(100 - suppliers[0].shipping_days_to_india * 1.5) },
                        { metric: 'Risk',      score: Math.round(100 - (suppliers[0].corridor_risk || 30)) },
                      ]}>
                        <PolarGrid stroke="rgba(255,255,255,0.08)" />
                        <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                        <Radar name={suppliers[0].country} dataKey="score" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
                        <Tooltip contentStyle={{ background: '#1a2233', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 11 }} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
