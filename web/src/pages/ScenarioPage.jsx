import React, { useState } from 'react'
import Header from '../components/layout/Header'
import Sidebar from '../components/layout/Sidebar'
import RegionalHeatmapMap from '../components/map/RegionalHeatmapMap'
import useAppStore from '../store/useAppStore'
import api from '../utils/api'
import toast from 'react-hot-toast'
import { PlayIcon, ArrowPathIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import { getRiskColor } from '../utils/riskColors'

const DEFAULT_PARAMS = {
  hormuz_closure_pct: 0,
  bab_el_mandeb_closure_pct: 0,
  red_sea_closure_pct: 0,
  suez_closure_pct: 0,
  cape_closure_pct: 0,
  brent_price_delta_pct: 0,
  demand_increase_pct: 0,
  spr_release_kbd: 0,
  sanctioned_countries: ['Iran'],
}

function SliderParam({ label, param, value, min, max, step = 1, unit = '%', color, onChange }) {
  return (
    <div className="scenario-param" style={{
      background: 'rgba(255,255,255,0.4)',
      border: '1px solid var(--clr-border)',
      borderRadius: 'var(--radius-sm)',
      padding: '0.8rem 1rem',
      backdropFilter: 'blur(8px)',
    }}>
      <div className="scenario-param-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
        <span style={{ fontSize: '0.825rem', fontWeight: 600, color: 'var(--clr-text-2)' }}>{label}</span>
        <span className="scenario-param-val" style={{ 
          background: color || 'var(--clr-accent)', color: '#fff', 
          padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 700 
        }}>
          {value}{unit}
        </span>
      </div>
      <input
        type="range"
        className="slider"
        min={min} max={max} step={step}
        value={value}
        onChange={(e) => onChange(param, Number(e.target.value))}
        style={{ accentColor: color || 'var(--clr-accent)', width: '100%', marginBottom: '0.2rem' }}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.2rem' }}>
        <span style={{ fontSize: '0.65rem', color: 'var(--clr-text-muted)', fontWeight: 500 }}>{min}{unit}</span>
        <span style={{ fontSize: '0.65rem', color: 'var(--clr-text-muted)', fontWeight: 500 }}>{max}{unit}</span>
      </div>
    </div>
  )
}

function ImpactCard({ label, value, unit = '', color, icon }) {
  return (
    <div style={{ 
      background: 'rgba(255, 255, 255, 0.45)', 
      border: '1px solid rgba(255,255,255,0.6)', 
      borderRadius: 'var(--radius)', 
      padding: '1.25rem 1rem', 
      textAlign: 'center',
      boxShadow: '0 8px 32px rgba(34, 28, 22, 0.04)',
      backdropFilter: 'blur(10px)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      transition: 'transform 0.2s ease',
    }}>
      <div style={{ fontSize: '1.75rem', marginBottom: '0.4rem', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))' }}>{icon}</div>
      <div style={{ color: color || 'var(--ink)', fontSize: '1.65rem', fontFamily: 'Playfair Display, serif', fontWeight: 800, lineHeight: 1, marginBottom: '0.3rem' }}>
        {typeof value === 'number' ? value.toFixed(1) : value}
        <span style={{ fontSize: '1rem', fontWeight: 600, marginLeft: '2px', opacity: 0.8 }}>{unit}</span>
      </div>
      <div className="impact-label" style={{ fontSize: '0.75rem', color: 'var(--clr-text-3)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
    </div>
  )
}

export default function ScenarioPage() {
  const { setMode, setScenarioResult, scenarioResult, isSimulating, setSimulating } = useAppStore()
  const [params, setParams] = useState(DEFAULT_PARAMS)
  const [name, setName] = useState('')
  const [activeTab, setActiveTab] = useState('builder')

  const updateParam = (key, val) => setParams(prev => ({ ...prev, [key]: val }))

  const runSimulation = async () => {
    if (!name.trim()) {
      toast.error('Please enter a scenario name')
      return
    }
    setSimulating(true)
    setMode('scenario')
    try {
      const res = await api.post('/scenarios/simulate', {
        name,
        description: `Scenario simulated on ${new Date().toLocaleString()}`,
        parameters: params,
      })
      setScenarioResult(res.data)
      setActiveTab('results')
      toast.success('Scenario simulation complete!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Simulation failed')
    } finally {
      setSimulating(false)
    }
  }

  const resetScenario = () => {
    setParams(DEFAULT_PARAMS)
    setScenarioResult(null)
    setMode('live')
    setActiveTab('builder')
    setName('')
  }

  const impact = scenarioResult?.impact
  const aiRec  = scenarioResult?.ai_recommendation
  const procurement = scenarioResult?.procurement

  // Build scenario corridors for map
  const scenarioCorridors = impact?.scenario_corridors
    ? Object.values(impact.scenario_corridors)
    : null

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Header title="Scenario Builder" subtitle="Simulate supply chain disruptions and analyze impact" />
        <div className="page-content">

          {/* Warning banner */}
          <div className="notification-banner" style={{
            background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.25)',
            color: '#000000', marginBottom: '1rem',
          }}>
            <ExclamationTriangleIcon style={{ width: 16, height: 16, flexShrink: 0 }} />
            <span>Scenario Mode: Changes here are <strong>simulated only</strong> and do not affect real operations.</span>
          </div>

          <div className="scenario-builder-grid">
            {/* Left: Builder Panel */}
            <div>
              <div className="tabs mb-2" style={{ marginBottom: '1rem' }}>
                <button className={`tab ${activeTab === 'builder' ? 'active' : ''}`} onClick={() => setActiveTab('builder')}>
                  ⚙️ Parameters
                </button>
                <button className={`tab ${activeTab === 'results' ? 'active' : ''}`} onClick={() => setActiveTab('results')} disabled={!scenarioResult}>
                  📊 Results
                </button>
              </div>

              {activeTab === 'builder' && (
                <div className="card">
                  <div className="card-header">
                    <span className="card-title">Scenario Configuration</span>
                  </div>

                  {/* Name */}
                  <div className="form-group mb-2" style={{ marginBottom: '1rem' }}>
                    <label className="form-label">Scenario Name *</label>
                    <input
                      className="form-input"
                      placeholder="e.g. Hormuz Crisis 2024"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>

                  {/* Corridor Closures */}
                  <div style={{ marginBottom: '1.25rem' }}>
                    <div className="text-xs text-dim font-bold mb-1" style={{ marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      🚧 Corridor Disruptions
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <SliderParam label="Strait of Hormuz Closure"      param="hormuz_closure_pct"           value={params.hormuz_closure_pct} min={0} max={100} color="#ef4444" onChange={updateParam} />
                      <SliderParam label="Bab-el-Mandeb Closure"         param="bab_el_mandeb_closure_pct"   value={params.bab_el_mandeb_closure_pct} min={0} max={100} color="#ef4444" onChange={updateParam} />
                      <SliderParam label="Red Sea Disruption"            param="red_sea_closure_pct"         value={params.red_sea_closure_pct} min={0} max={100} color="#f97316" onChange={updateParam} />
                      <SliderParam label="Suez Canal Blockage"           param="suez_closure_pct"            value={params.suez_closure_pct} min={0} max={100} color="#f59e0b" onChange={updateParam} />
                    </div>
                  </div>

                  {/* Market Parameters */}
                  <div style={{ marginBottom: '1.25rem' }}>
                    <div className="text-xs text-dim font-bold mb-1" style={{ marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      💰 Market Parameters
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <SliderParam label="Brent Price Change"     param="brent_price_delta_pct" value={params.brent_price_delta_pct} min={-30} max={150} unit="%" color="#f59e0b" onChange={updateParam} />
                      <SliderParam label="Demand Increase"        param="demand_increase_pct"   value={params.demand_increase_pct} min={-20} max={50} unit="%" color="#6366f1" onChange={updateParam} />
                      <SliderParam label="SPR Release"            param="spr_release_kbd"        value={params.spr_release_kbd} min={0} max={500} unit=" kbd" color="#10b981" onChange={updateParam} />
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button
                      className="btn btn-primary"
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={runSimulation}
                      disabled={isSimulating}
                    >
                      {isSimulating ? (
                        <><div className="spinner" style={{ width: 14, height: 14 }} /> Simulating...</>
                      ) : (
                        <><PlayIcon style={{ width: 16, height: 16 }} /> Run Simulation</>
                      )}
                    </button>
                    <button className="btn btn-ghost" onClick={resetScenario}>
                      <ArrowPathIcon style={{ width: 16, height: 16 }} />
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'results' && impact && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {/* Impact Cards */}
                  <div className="card">
                    <div className="card-header">
                      <span className="card-title">📊 Impact Analysis</span>
                    </div>
                    <div className="impact-grid">
                      <ImpactCard icon="⬇️" label="Supply Reduction"    value={impact.supply_reduction_pct}          unit="%" color="var(--clr-severe)" />
                      <ImpactCard icon="🏭" label="Refinery Utilization" value={impact.refinery_utilization_pct}      unit="%" color="var(--clr-moderate)" />
                      <ImpactCard icon="🛢️" label="SPR Days Left"        value={impact.spr_days_remaining === 999 ? '∞' : impact.spr_days_remaining} color="var(--clr-accent)" />
                      <ImpactCard icon="💵" label="Price Increase"        value={impact.price_increase_pct}           unit="%" color="var(--clr-high)" />
                      <ImpactCard icon="💸" label="Daily Impact ($B)"    value={impact.economic_impact_bn_usd_daily}  color="var(--clr-severe)" />
                      <ImpactCard icon="🔴" label="Corridors Affected"   value={impact.affected_corridor_count}       color="var(--clr-text)" />
                    </div>
                  </div>

                  {/* Recommended Actions */}
                  {impact.recommended_actions?.length > 0 && (
                    <div className="card">
                      <div className="card-header">
                        <span className="card-title">🎯 Recommended Actions</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                        {impact.recommended_actions.map((action, i) => (
                          <div key={i} style={{ padding: '0.6rem', background: 'var(--clr-surface-2)', borderRadius: 8, fontSize: '0.8rem', border: '1px solid var(--clr-border)' }}>
                            {action}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* AI Recommendation */}
                  {aiRec?.recommendation && (
                    <div className="card" style={{ border: '1px solid rgba(59,130,246,0.3)', background: 'rgba(59,130,246,0.05)' }}>
                      <div className="card-header">
                        <span className="card-title">🤖 AI Recommendation</span>
                        <span className="badge badge-blue">Confidence: {((aiRec.confidence || 0.8) * 100).toFixed(0)}%</span>
                      </div>
                      <p style={{ fontSize: '0.825rem', color: 'var(--clr-text-2)', lineHeight: 1.6, marginBottom: '0.75rem' }}>
                        {aiRec.recommendation}
                      </p>
                      {aiRec.immediate_actions?.length > 0 && (
                        <div>
                          <div className="text-xs text-dim mb-1" style={{ marginBottom: '0.4rem' }}>Immediate Actions:</div>
                          {aiRec.immediate_actions.map((a, i) => (
                            <div key={i} style={{ fontSize: '0.78rem', color: '#1e40af', marginBottom: '0.25rem' }}>• {a}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right: Map */}
            <div style={{ minWidth: 0 }}>
              <div className="card-header mb-1" style={{ marginBottom: '0.75rem' }}>
                <span className="card-title">🗺 Scenario Impact Map</span>
                {scenarioResult && (
                  <span className="badge badge-gold">Scenario Active</span>
                )}
              </div>
              <RegionalHeatmapMap />

              {/* Procurement Recommendations */}
              {procurement?.optimized_suppliers?.length > 0 && (
                <div className="card" style={{ marginTop: '1rem' }}>
                  <div className="card-header">
                    <span className="card-title">🏆 Alternative Supplier Ranking</span>
                    <span className="text-xs text-dim">Coverage: {procurement.supply_coverage_pct}%</span>
                  </div>
                  <div className="data-table-wrapper">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Rank</th>
                          <th>Country</th>
                          <th>Grade</th>
                          <th>Score</th>
                          <th>Alloc (kbd)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {procurement.optimized_suppliers.slice(0, 6).map((s, i) => (
                          <tr key={s.country}>
                            <td style={{ color: i === 0 ? 'gold' : i === 1 ? '#94a3b8' : '#9ca3af' }}>
                              {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                            </td>
                            <td>
                              <div style={{ fontWeight: 600 }}>{s.country}</div>
                              <div className="text-xs text-dim">{s.region}</div>
                            </td>
                            <td className="text-xs">{s.crude_grade}</td>
                            <td>
                              <div className="flex items-center gap-sm">
                                <div className="risk-bar-bg" style={{ width: 50 }}>
                                  <div className="risk-bar-fill" style={{ width: `${s.composite_score}%`, background: 'var(--clr-accent)' }} />
                                </div>
                                <span className="text-xs font-mono">{s.composite_score}</span>
                              </div>
                            </td>
                            <td className="font-mono text-xs">{s.allocated_kbd}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
