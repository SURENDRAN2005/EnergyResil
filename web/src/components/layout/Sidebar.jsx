import React, { useEffect, useRef } from 'react'
import { NavLink, useNavigate, Link } from 'react-router-dom'
import useAppStore from '../../store/useAppStore'
import {
  HomeIcon,
  MapIcon,
  BeakerIcon,
  ChartBarIcon,
  BellIcon,
  BuildingStorefrontIcon,
  CogIcon,
  TruckIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/react/24/outline'

const NAV = [
  {
    section: 'Monitoring',
    items: [
      { label: 'Live Dashboard',   path: '/',          icon: HomeIcon },
      { label: 'Digital Twin Map', path: '/map',       icon: MapIcon },
      { label: 'Scenario Builder', path: '/scenario', icon: BeakerIcon },
    ],
  },
  {
    section: 'Intelligence',
    items: [
      { label: 'Analytics',      path: '/analytics',    icon: ChartBarIcon },
      { label: 'Alerts',         path: '/alerts',       icon: BellIcon },
      { label: 'Suppliers',      path: '/suppliers',    icon: BuildingStorefrontIcon },
      { label: 'Smart Procurement', path: '/optimization', icon: TruckIcon },
    ],
  },
  {
    section: 'System',
    items: [
      { label: 'Settings', path: '/settings', icon: CogIcon },
    ],
  },
]

export default function Sidebar() {
  const { user, logout, snapshot, sidebarOpen, setSidebarOpen } = useAppStore()
  const navigate  = useNavigate()
  const overlayRef = useRef(null)

  /* ── Set initial state and listen for window resize ── */
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 1024) {
        setSidebarOpen(false)
      } else {
        setSidebarOpen(true)
      }
    }
    
    window.addEventListener('resize', handleResize)
    handleResize() // Initialize
    
    return () => window.removeEventListener('resize', handleResize)
  }, [setSidebarOpen])

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--applied-sidebar-w',
      sidebarOpen ? 'var(--sidebar-w)' : '0px'
    )
  }, [sidebarOpen])

  /* ── Close sidebar on mobile when clicking backdrop ── */
  const closeMobile = () => {
    if (window.innerWidth <= 1024) setSidebarOpen(false)
  }

  const activeAlerts = snapshot?.active_alerts ?? 0

  return (
    <>
      {/* Mobile backdrop overlay */}
      {sidebarOpen && window.innerWidth <= 1024 && (
        <div className="sidebar-backdrop" onClick={closeMobile} />
      )}

      <aside className={`sidebar sidebar-light ${sidebarOpen ? 'open' : 'closed'}`}>

        {/* Logo */}
        <div className="sidebar-logo">
          <Link to="/" className="logo-row" style={{ textDecoration: 'none' }}>
            <div className="logo-icon">🛢️</div>
            <div>
              <div className="logo-text">EnergyResil</div>
              <div className="logo-sub">Supply Chain Intelligence</div>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {NAV.map(({ section, items }) => (
            <div key={section} className="nav-section">
              <div className="nav-section-label">{section}</div>
              {items.map(({ label, path, icon: Icon }) => (
                <NavLink
                  key={path}
                  to={path}
                  end={path === '/'}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => { if (window.innerWidth <= 1024) setSidebarOpen(false) }}
                >
                  <Icon className="nav-icon" />
                  <span className="nav-label">{label}</span>
                  {label === 'Alerts' && activeAlerts > 0 && (
                    <span className="nav-badge">{activeAlerts > 99 ? '99+' : activeAlerts}</span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* User card */}
        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar">
              {(user?.full_name || user?.username || 'S')[0].toUpperCase()}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="user-name truncate">{user?.full_name || user?.username || 'System Administrator'}</div>
              <div className="user-role truncate">{user?.role || 'Admin'} · Ministry Of Petroleum</div>
            </div>
            <button
              onClick={() => { logout(); navigate('/login') }}
              className="logout-btn"
              title="Sign out"
            >
              <ArrowRightOnRectangleIcon style={{ width: 16, height: 16 }} />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
