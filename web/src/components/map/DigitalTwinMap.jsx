import React, { useEffect, useRef } from 'react'
import { MapContainer, TileLayer, useMap, Polyline, CircleMarker, Marker, Popup, Tooltip } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import useAppStore from '../../store/useAppStore'
import { getRiskColor } from '../../utils/riskColors'

// Fix Leaflet default icon
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

// Indian refineries
const REFINERIES = [
  { name: 'Jamnagar', lat: 22.47, lng: 70.05 },
  { name: 'Paradip', lat: 20.31, lng: 86.61 },
  { name: 'Mangalore', lat: 12.91, lng: 74.86 },
  { name: 'Kochi', lat: 9.94, lng: 76.27 },
  { name: 'Haldia', lat: 22.03, lng: 88.07 },
]

// Supplier country capitals
const SUPPLIERS = [
  { name: 'Saudi Arabia', lat: 24.69, lng: 46.72, flag: '🇸🇦', primary: true },
  { name: 'Iraq', lat: 33.34, lng: 44.40, flag: '🇮🇶', primary: true },
  { name: 'UAE', lat: 24.47, lng: 54.37, flag: '🇦🇪', primary: true },
  { name: 'Kuwait', lat: 29.37, lng: 47.97, flag: '🇰🇼', primary: true },
  { name: 'Russia', lat: 55.75, lng: 37.62, flag: '🇷🇺', primary: false },
  { name: 'Nigeria', lat: 9.05, lng: 7.49, flag: '🇳🇬', primary: false },
  { name: 'USA', lat: 38.9, lng: -77.0, flag: '🇺🇸', primary: false },
  { name: 'Brazil', lat: -15.8, lng: -47.9, flag: '🇧🇷', primary: false },
]

function createShipIcon(color = '#3b82f6') {
  return L.divIcon({
    html: `<div style="font-size:14px;filter:drop-shadow(0 0 6px ${color});animation:ship-pulse 2s infinite">🚢</div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    className: '',
  })
}

function createSupplierIcon(flag, primary) {
  return L.divIcon({
    html: `<div style="font-size:${primary ? 18 : 14}px;filter:drop-shadow(0 0 4px rgba(255,255,255,0.5))">${flag}</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    className: '',
  })
}

function createRefineryIcon() {
  return L.divIcon({
    html: `<div style="width:10px;height:10px;background:#6366f1;border-radius:50%;border:2px solid rgba(99,102,241,0.5);box-shadow:0 0 8px rgba(99,102,241,0.8)"></div>`,
    iconSize: [10, 10],
    iconAnchor: [5, 5],
    className: '',
  })
}

// Animated corridor line
function CorridorLine({ waypoints, riskLevel, name, riskScore }) {
  const color = getRiskColor(riskLevel).hex
  const weight = riskLevel === 'severe' ? 4 : riskLevel === 'high' ? 3 : 2
  const opacity = riskLevel === 'low' ? 0.6 : 0.9

  return (
    <Polyline
      positions={waypoints.map(([lat, lng]) => [lat, lng])}
      color={color}
      weight={weight}
      opacity={opacity}
      dashArray={riskLevel === 'low' ? '8, 6' : riskLevel === 'moderate' ? '4, 4' : null}
    >
      <Tooltip sticky>
        <div style={{ fontFamily: 'Inter, sans-serif', fontSize: '12px' }}>
          <strong>{name}</strong><br />
          Risk: <span style={{ color }}>{riskLevel?.toUpperCase()}</span><br />
          Score: {riskScore?.toFixed(0)}/100
        </div>
      </Tooltip>
    </Polyline>
  )
}

// Map view controller
function SetView({ center, zoom }) {
  const map = useMap()
  useEffect(() => { map.setView(center, zoom) }, [])
  return null
}

export default function DigitalTwinMap({ scenarioCorridors }) {
  const { snapshot, mode } = useAppStore()
  const corridors = scenarioCorridors || (snapshot?.corridors || [])
  const vessels   = snapshot?.vessels || []

  return (
    <div className="map-container" style={{ height: '520px', position: 'relative' }}>
      {/* Mode badge */}
      <div className={`mode-badge ${mode === 'scenario' ? 'scenario' : ''}`}>
        <div className="live-dot" style={{ background: mode === 'scenario' ? 'var(--clr-moderate)' : 'var(--clr-safe)' }} />
        {mode === 'scenario' ? 'Scenario Mode' : 'Live Monitoring'}
      </div>

      {/* Legend */}
      <div className="map-overlay-badge" style={{ zIndex: 1000 }}>
        <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--clr-text-3)', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Corridor Risk
        </div>
        {[
          { label: 'Safe',     color: '#10b981' },
          { label: 'Moderate', color: '#f59e0b' },
          { label: 'High',     color: '#f97316' },
          { label: 'Severe',   color: '#ef4444' },
        ].map(({ label, color }) => (
          <div key={label} className="flex items-center gap-sm" style={{ marginBottom: '0.2rem' }}>
            <div style={{ width: 20, height: 3, background: color, borderRadius: 2 }} />
            <span style={{ fontSize: '0.68rem', color: 'var(--clr-text-2)' }}>{label}</span>
          </div>
        ))}
      </div>

      <MapContainer
        center={[20, 55]}
        zoom={3}
        style={{ height: '100%', width: '100%', background: '#060912' }}
        zoomControl={false}
        attributionControl={false}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          subdomains="abcd"
          maxZoom={19}
        />

        {/* Shipping Corridors */}
        {corridors.map((corridor) => {
          const waypoints = corridor.waypoints || []
          if (waypoints.length < 2) return null
          return (
            <CorridorLine
              key={corridor.code}
              waypoints={waypoints}
              riskLevel={corridor.risk_level || 'low'}
              name={corridor.name}
              riskScore={corridor.risk_score || 0}
            />
          )
        })}

        {/* Chokepoint circles */}
        {corridors.map((corridor) => {
          if (!corridor.chokepoint_lat) return null
          const color = getRiskColor(corridor.risk_level || 'low').hex
          const riskScore = corridor.risk_score || 0
          return (
            <CircleMarker
              key={`choke-${corridor.code}`}
              center={[corridor.chokepoint_lat, corridor.chokepoint_lng]}
              radius={riskScore > 60 ? 12 : riskScore > 30 ? 8 : 5}
              color={color}
              fillColor={color}
              fillOpacity={0.3}
              weight={2}
            >
              <Popup>
                <div style={{ fontFamily: 'Inter, sans-serif', minWidth: 180, background: 'var(--clr-surface)', color: 'var(--clr-text)', padding: '0.5rem', borderRadius: 8 }}>
                  <div style={{ fontWeight: 700, marginBottom: '0.5rem' }}>{corridor.name}</div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>Risk Score: <strong style={{ color }}>{riskScore.toFixed(0)}/100</strong></div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>India Dependency: {corridor.india_dependency_pct}%</div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>Daily Tankers: {corridor.daily_tankers}</div>
                  {corridor.risk_factors?.length > 0 && (
                    <div style={{ fontSize: 10, color: '#64748b', marginTop: '0.4rem' }}>
                      ⚠ {corridor.risk_factors[0]}
                    </div>
                  )}
                </div>
              </Popup>
            </CircleMarker>
          )
        })}

        {/* Oil tankers */}
        {vessels.slice(0, 12).map((vessel, i) => (
          vessel.latitude && vessel.longitude ? (
            <Marker
              key={vessel.mmsi || i}
              position={[vessel.latitude, vessel.longitude]}
              icon={createShipIcon(vessel.status === 'delayed' ? '#f97316' : '#3b82f6')}
            >
              <Tooltip>
                <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 11 }}>
                  <strong>{vessel.name}</strong><br />
                  {vessel.vessel_type} · {vessel.cargo_kbd} kbd<br />
                  From: {vessel.departure_country}<br />
                  To: {vessel.destination_port}<br />
                  Status: <span style={{ color: vessel.status === 'delayed' ? '#f97316' : '#10b981' }}>
                    {vessel.status}
                  </span>
                </div>
              </Tooltip>
            </Marker>
          ) : null
        ))}

        {/* Supplier countries */}
        {SUPPLIERS.map((s) => (
          <Marker
            key={s.name}
            position={[s.lat, s.lng]}
            icon={createSupplierIcon(s.flag, s.primary)}
          >
            <Tooltip>{s.name}</Tooltip>
          </Marker>
        ))}

        {/* Indian refineries */}
        {REFINERIES.map((r) => (
          <Marker
            key={r.name}
            position={[r.lat, r.lng]}
            icon={createRefineryIcon()}
          >
            <Tooltip>
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11 }}>
                🏭 {r.name} Refinery
              </span>
            </Tooltip>
          </Marker>
        ))}
      </MapContainer>
    </div>
  )
}
