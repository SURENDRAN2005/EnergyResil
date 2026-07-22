import React, { useState } from 'react'
import Header from '../components/layout/Header'
import Sidebar from '../components/layout/Sidebar'
import toast from 'react-hot-toast'
import { 
  UserCircleIcon, 
  PaintBrushIcon, 
  CpuChipIcon, 
  BellAlertIcon,
  CheckBadgeIcon
} from '@heroicons/react/24/outline'

function SettingToggle({ label, description, defaultChecked }) {
  const [checked, setChecked] = useState(defaultChecked)
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: '1rem', borderBottom: '1px solid var(--clr-border)' }}>
      <div style={{ flex: '1 1 250px' }}>
        <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--ink)' }}>{label}</div>
        <div style={{ fontSize: '0.8rem', color: 'var(--clr-text-3)', marginTop: '0.2rem', lineHeight: 1.4 }}>{description}</div>
      </div>
      <label className="toggle-switch" style={{ flexShrink: 0 }}>
        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
        <span className="slider round"></span>
      </label>
    </div>
  )
}

function SettingSection({ title, icon: Icon, children }) {
  return (
    <div className="card" style={{ marginBottom: '1.5rem', overflow: 'hidden' }}>
      <div className="card-header" style={{ borderBottom: '1px solid var(--clr-border)', background: 'rgba(255,255,255,0.3)', padding: '1.25rem 1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Icon style={{ width: 24, height: 24, color: 'var(--clr-accent)' }} />
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--ink)' }}>{title}</h3>
        </div>
      </div>
      <div style={{ padding: '0 0.5rem' }}>
        {children}
      </div>
    </div>
  )
}

export default function Settings() {
  const saveSettings = () => {
    toast.success('Settings saved successfully!')
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Header title="System Settings" subtitle="Configure application preferences and AI models" />
        
        <div className="page-content" style={{ maxWidth: '800px', margin: '0 auto' }}>
          
          <SettingSection title="Account Profile" icon={UserCircleIcon}>
            <div style={{ padding: '1.5rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1.5rem', borderBottom: '1px solid var(--clr-border)' }}>
              <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'var(--clr-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '2rem', fontWeight: 700, flexShrink: 0 }}>
                SA
              </div>
              <div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--ink)' }}>System Administrator</div>
                <div style={{ fontSize: '0.875rem', color: 'var(--clr-text-3)', marginTop: '0.25rem' }}>admin@energyresil.gov.in</div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: 'var(--clr-safe)', color: '#fff', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 600, marginTop: '0.5rem' }}>
                  <CheckBadgeIcon style={{ width: 14, height: 14 }} /> Verified Level 5 Clearance
                </div>
              </div>
            </div>
          </SettingSection>

          <SettingSection title="Appearance" icon={PaintBrushIcon}>
            <SettingToggle 
              label="Glassmorphism UI" 
              description="Enable frosted glass blur effects on cards and modals"
              defaultChecked={true}
            />
            <SettingToggle 
              label="Dynamic Map Heatmap" 
              description="Show real-time animated wave overlays on the Digital Twin Map"
              defaultChecked={true}
            />
          </SettingSection>

          <SettingSection title="AI Engine Configuration" icon={CpuChipIcon}>
            <SettingToggle 
              label="Real-time News Sentiment Analysis" 
              description="Continuously ingest global news feeds for geopolitical risk scoring"
              defaultChecked={true}
            />
            <SettingToggle 
              label="Aggressive Procurement Optimization" 
              description="AI will prioritize speed of delivery over cost in high-risk scenarios"
              defaultChecked={false}
            />
            <div style={{ padding: '1rem', borderBottom: '1px solid var(--clr-border)' }}>
              <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--ink)', marginBottom: '0.75rem' }}>AI Confidence Threshold</div>
              <input type="range" min="50" max="99" defaultValue="85" style={{ width: '100%', accentColor: 'var(--clr-accent)' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--clr-text-muted)', marginTop: '0.25rem' }}>
                <span>Lenient (50%)</span>
                <span>Strict (99%)</span>
              </div>
            </div>
          </SettingSection>

          <SettingSection title="Notifications & Alerts" icon={BellAlertIcon}>
            <SettingToggle 
              label="Critical Corridor Alerts" 
              description="Send immediate SMS notifications when a key shipping lane is disrupted"
              defaultChecked={true}
            />
            <SettingToggle 
              label="Weekly Resilience Report" 
              description="Email a weekly summary of supply chain health and AI predictions"
              defaultChecked={false}
            />
          </SettingSection>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2rem', marginBottom: '2rem' }}>
            <button className="btn btn-primary" onClick={saveSettings} style={{ padding: '0.75rem 2.5rem', fontSize: '1rem' }}>
              Save Configuration
            </button>
          </div>

        </div>
      </div>
    </div>
  )
}
