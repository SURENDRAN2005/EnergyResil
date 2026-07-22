import React, { useEffect, useState } from 'react'
import Header from '../components/layout/Header'
import Sidebar from '../components/layout/Sidebar'
import api from '../utils/api'
import { getRiskColor } from '../utils/riskColors'

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([])
  const [search, setSearch] = useState('')
  const [regionFilter, setRegionFilter] = useState('all')

  useEffect(() => {
    api.get('/suppliers/').then(r => setSuppliers(r.data.suppliers || [])).catch(() => {})
  }, [])

  const regions = [...new Set(suppliers.map(s => s.region))].filter(Boolean)
  const filtered = suppliers.filter(s => {
    const matchSearch = s.country.toLowerCase().includes(search.toLowerCase())
    const matchRegion = regionFilter === 'all' || s.region === regionFilter
    return matchSearch && matchRegion
  })

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Header title="Supplier Intelligence" subtitle="Global crude oil supplier profiles and risk assessment" />
        <div className="page-content">

          {/* Filters */}
          <div className="flex items-center gap-md mb-2" style={{ marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
            <input
              className="form-input"
              placeholder="Search countries..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ maxWidth: 240 }}
            />
            <div className="tabs" style={{ width: 'auto' }}>
              {['all', ...regions].map(r => (
                <button key={r} className={`tab ${regionFilter === r ? 'active' : ''}`}
                  onClick={() => setRegionFilter(r)}>
                  {r === 'all' ? 'All Regions' : r}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          <div className="card" style={{ overflowX: 'auto' }}>
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Country</th>
                    <th>Region</th>
                    <th>Crude Grade</th>
                    <th>India Rel.</th>
                    <th>Stability</th>
                    <th>Sanction Risk</th>
                    <th>Cost/bbl</th>
                    <th>Capacity (kbd)</th>
                    <th>Ship Days</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s) => {
                    const stabColor = s.stability_score > 65 ? 'var(--clr-safe)' : s.stability_score > 40 ? 'var(--clr-moderate)' : 'var(--clr-severe)'
                    const sanctRC = getRiskColor(s.sanction_risk > 60 ? 'severe' : s.sanction_risk > 30 ? 'high' : s.sanction_risk > 10 ? 'moderate' : 'low')
                    return (
                      <tr key={s.country}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{s.country}</div>
                          <div className="text-xs text-dim">{s.country_code}</div>
                        </td>
                        <td className="text-xs">{s.region}</td>
                        <td className="text-xs">{s.crude_grade}</td>
                        <td>
                          <span className={`badge ${
                            s.india_relationship === 'primary' ? 'badge-green' :
                            s.india_relationship === 'sanctioned' ? 'badge-red' :
                            s.india_relationship === 'discounted' ? 'badge-yellow' :
                            'badge-blue'
                          }`}>
                            {s.india_relationship}
                          </span>
                        </td>
                        <td>
                          <div className="flex items-center gap-sm">
                            <div className="risk-bar-bg" style={{ width: 50 }}>
                              <div className="risk-bar-fill" style={{ width: `${s.stability_score}%`, background: stabColor }} />
                            </div>
                            <span className="text-xs font-mono">{s.stability_score}</span>
                          </div>
                      </td>
                      <td>
                        <span className={`risk-badge ${sanctRC.cls}`}>{s.sanction_risk}%</span>
                      </td>
                      <td className="font-mono">${s.cost_usd_bbl}</td>
                      <td className="font-mono">{s.daily_capacity_kbd}</td>
                      <td className="font-mono">{s.shipping_days_to_india}d</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
