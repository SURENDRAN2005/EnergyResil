import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../utils/api'
import useAppStore from '../store/useAppStore'
import toast from 'react-hot-toast'
import { LockClosedIcon, UserIcon, ShieldCheckIcon } from '@heroicons/react/24/outline'

export default function Login() {
  const navigate = useNavigate()
  const { setAuth } = useAppStore()
  const [form, setForm]     = useState({ username: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError]   = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const res = await api.post('/auth/login', form)
      setAuth(res.data.user, res.data.access_token)
      toast.success(`Welcome, ${res.data.user.full_name || res.data.user.username}`)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed. Please check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (username, password) => setForm({ username, password })

  return (
    <div className="login-page">
      {/* Left panel — editorial */}
      <div className="login-left">
        <div>
          {/* Decorative oil barrel SVG */}
          <div style={{ fontSize: '4rem', marginBottom: '1.5rem', lineHeight: 1 }}>🛢️</div>
          <h1 className="login-masthead">
            India's <em>Energy</em><br />
            Supply Chain<br />
            Intelligence
          </h1>
          <p className="login-desc">
            Real-time AI monitoring, geopolitical risk analysis, and procurement optimisation 
            for India's crude oil supply chain — backed by live data from 15 supplier nations.
          </p>

          {/* Stats row */}
          <div style={{ display: 'flex', gap: '2rem' }}>
            {[
              { val: '8', label: 'Corridors' },
              { val: '15', label: 'Suppliers' },
              { val: '24/7', label: 'AI Monitoring' },
            ].map(({ val, label }) => (
              <div key={label}>
                <div style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.75rem', fontWeight: 700, color: '#d4a853', lineHeight: 1 }}>{val}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--sage)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: '0.2rem' }}>{label}</div>
              </div>
            ))}
          </div>

          {/* Attribution */}
          <div style={{ marginTop: '3rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldCheckIcon style={{ width: 15, height: 15, color: 'var(--sage)' }} />
            <span style={{ fontSize: '0.72rem', color: 'var(--sage)', letterSpacing: '0.04em' }}>
              Ministry of Petroleum &amp; Natural Gas — Classified Portal
            </span>
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="login-right">
        <div className="login-card">
          <div style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{
                width: 44, height: 44, background: 'linear-gradient(135deg, #986d30, #9b6d0d)',
                borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem',
              }}>🛢️</div>
              <div>
                <div style={{ fontFamily: 'Playfair Display, serif', fontWeight: 700, fontSize: '1.1rem', color: 'var(--ink)' }}>EnergyResil</div>
                <div style={{ fontSize: '0.65rem', color: 'var(--umber)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Secure Access</div>
              </div>
            </div>
            <div className="login-card-title">Sign in to continue</div>
            <p className="login-card-sub">Access the smart supply chain intelligence dashboard for India</p>
          </div>

          {/* Demo credentials */}
          <div className="demo-creds">
            <div style={{ fontWeight: 700, marginBottom: '0.5rem', color: 'var(--ink)', fontSize: '0.78rem' }}>
              Demo Accounts — click to fill
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              {[
                { label: 'Admin',   user: 'admin',   pass: 'Admin@123' },
                { label: 'Analyst', user: 'analyst', pass: 'Analyst@123' },
                { label: 'Viewer',  user: 'viewer',  pass: 'Viewer@123' },
              ].map(({ label, user, pass }) => (
                <button
                  key={user}
                  type="button"
                  onClick={() => fillDemo(user, pass)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: 'var(--clr-text-2)', fontSize: '0.78rem', padding: '0.1rem 0',
                    textAlign: 'left',
                  }}
                >
                  <span>{label}: <code>{user}</code> / <code>{pass}</code></span>
                  <span style={{ color: 'var(--teal)', fontSize: '0.7rem', fontWeight: 600 }}>Use →</span>
                </button>
              ))}
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Username</label>
              <div style={{ position: 'relative' }}>
                <UserIcon style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, color: 'var(--sage)' }} />
                <input
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: '2.25rem' }}
                  placeholder="Enter your username"
                  value={form.username}
                  onChange={e => setForm({ ...form, username: e.target.value })}
                  required autoFocus
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position: 'relative' }}>
                <LockClosedIcon style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, color: 'var(--sage)' }} />
                <input
                  type="password"
                  className="form-input"
                  style={{ paddingLeft: '2.25rem' }}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  required
                />
              </div>
            </div>

            {error && (
              <div className="notification-banner notification-critical" style={{ marginBottom: 0, padding: '0.6rem 0.875rem', fontSize: '0.8rem' }}>
                ⚠ {error}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-gold"
              style={{ width: '100%', justifyContent: 'center', padding: '0.8rem', fontSize: '0.9rem', marginTop: '0.25rem' }}
              disabled={loading}
            >
              {loading
                ? <><div className="spinner" style={{ width: 16, height: 16, borderTopColor: 'white' }} /> Authenticating…</>
                : <>🔐 Secure Sign In</>}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.68rem', color: 'var(--sage)' }}>
            Protected under Government Security Standards · v1.0.0
          </div>
        </div>
      </div>
    </div>
  )
}
