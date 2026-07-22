import React, { useState, useRef, useEffect, useCallback } from 'react'
import { MapContainer, TileLayer, useMap, Marker, ZoomControl } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import useAppStore from '../../store/useAppStore'

// Fix Leaflet default icon issue in Vite
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

/* ─── Region Definitions with real geographic bounds ───── */
const REGIONS = [
  {
    id: 'persian_gulf',
    name: 'Persian Gulf',
    shortName: 'Strait of Hormuz',
    icon: '🛢️',
    corridorCode: 'SH',
    sub: 'Strait of Hormuz Corridor',
    defaultDep: 57,
    defaultTankers: 21,
    defaultThroughput: 21.0,
    defaultRisk: 79,
    bounds: [[22.0, 50.0], [30.0, 60.0]],
    center: [27, 54],
    zoom: 5,
    chokepoints: [{ lat: 26.56, lng: 56.27, label: 'Strait of Hormuz' }],
    countries: 'Saudi Arabia · Iraq · Iran · UAE · Kuwait · Qatar · Oman',
  },
  {
    id: 'red_sea',
    name: 'Red Sea & Bab-el-Mandeb',
    shortName: 'Bab-el-Mandeb',
    icon: '⚓',
    corridorCode: 'BAB',
    sub: 'Bab-el-Mandeb Chokepoint',
    defaultDep: 15,
    defaultTankers: 6,
    defaultThroughput: 6.2,
    defaultRisk: 65,
    bounds: [[11, 32], [28, 50]],
    center: [19, 40],
    zoom: 5,
    chokepoints: [{ lat: 12.60, lng: 43.27, label: 'Bab-el-Mandeb' }],
    countries: 'Yemen · Djibouti · Eritrea · Somalia · Ethiopia',
  },
  {
    id: 'suez_med',
    name: 'Suez Canal & Mediterranean',
    shortName: 'Suez Canal',
    icon: '🚢',
    corridorCode: 'SC',
    sub: 'Suez Canal & North Africa',
    defaultDep: 8,
    defaultTankers: 50,
    defaultThroughput: 5.5,
    defaultRisk: 55,
    bounds: [[23, -5], [37, 38]],
    center: [30, 17],
    zoom: 4,
    chokepoints: [{ lat: 31.25, lng: 32.30, label: 'Suez Canal' }],
    countries: 'Egypt · Libya · Algeria',
  },
  {
    id: 'west_africa',
    name: 'West Africa',
    shortName: 'West Africa Route',
    icon: '🌍',
    corridorCode: 'WAFR',
    sub: 'Gulf of Guinea Route',
    defaultDep: 5,
    defaultTankers: 12,
    defaultThroughput: 4.8,
    defaultRisk: 42,
    bounds: [[-18, -10], [15, 12]],
    center: [0, 5],
    zoom: 4,
    chokepoints: [{ lat: 4.5, lng: 8.5, label: 'Gulf of Guinea' }],
    countries: 'Nigeria · Angola · Equatorial Guinea',
  },
  {
    id: 'america',
    name: 'America',
    shortName: 'America (Atlantic)',
    icon: '🌎',
    corridorCode: 'AMR',
    sub: 'Atlantic Route to India',
    defaultDep: 4,
    defaultTankers: 8,
    defaultThroughput: 3.5,
    defaultRisk: 30,
    bounds: [[5, -100], [35, -50]],
    center: [25, -90],
    zoom: 4,
    chokepoints: [{ lat: 29.3, lng: -94.8, label: 'Gulf Coast' }],
    countries: 'United States · Mexico · Venezuela',
  },
  {
    id: 'cape_good_hope',
    name: 'Cape of Good Hope',
    shortName: 'Cape of Good Hope',
    icon: '🌊',
    corridorCode: 'CGH',
    sub: 'Southern Africa Bypass',
    defaultDep: 6,
    defaultTankers: 12,
    defaultRisk: 28,
    bounds: [[-37, 14], [-5, 55]],
    center: [-22, 35],
    zoom: 4,
    chokepoints: [{ lat: -34.36, lng: 18.47, label: 'Cape of Good Hope' }],
    countries: 'South Africa · Mozambique · Tanzania · Madagascar',
  },
]

/* ─── Utilities ─────────────────────────────────────────── */
function riskToRGB(score) {
  if (score >= 75) return { r: 193, g: 18,  b: 31  }
  if (score >= 55) return { r: 220, g: 80,  b: 40  }
  if (score >= 30) return { r: 200, g: 130, b: 0   }
  return             { r: 45,  g: 130, b: 79  }
}

function scoreToLevel(score) {
  if (score >= 75) return 'severe'
  if (score >= 55) return 'high'
  if (score >= 30) return 'moderate'
  return 'low'
}

function scoreToTextColor(score) {
  if (score >= 75) return '#c1121f'
  if (score >= 55) return '#b84020'
  if (score >= 30) return '#a06800'
  return '#236b42'
}

/* ─── Inner Leaflet controller ──────────────────────────── */
function MapController({ region }) {
  const map = useMap()
  useEffect(() => {
    if (!region?.bounds) return
    try {
      map.fitBounds(region.bounds, {
        animate: true,
        duration: 0.85,
        padding: [30, 30],
        maxZoom: 8,
      })
    } catch (_) {}
  }, [region?.id, map])
  return null
}

function DynamicHotspot({ lat, lng, label, baseScore }) {
  const [score, setScore] = useState(baseScore)

  useEffect(() => {
    // Dynamic pulsing number
    const interval = setInterval(() => {
      setScore(prev => {
        const drift = Math.random() > 0.5 ? 1 : -1
        const next = prev + drift
        if (next > Math.min(100, baseScore + 6)) return prev - 1
        if (next < Math.max(0, baseScore - 6)) return prev + 1
        return next
      })
    }, 1500)
    return () => clearInterval(interval)
  }, [baseScore])

  const { r, g, b } = riskToRGB(score)

  const iconHtml = `
    <div style="
      background: rgba(${r},${g},${b},0.9);
      color: white;
      border: 2px solid rgba(255,255,255,0.9);
      border-radius: 50%;
      width: 48px;
      height: 48px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'DM Mono', monospace;
      font-weight: 700;
      font-size: 1.1rem;
      box-shadow: 0 0 20px rgba(${r},${g},${b},0.6), 0 0 0 10px rgba(${r},${g},${b},0.15);
      animation: pulse-hotspot 2s infinite alternate;
      backdrop-filter: blur(4px);
    ">
      ${score}
    </div>
    <div style="
      position: absolute;
      top: 55px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(34,28,22,0.9);
      color: white;
      padding: 4px 10px;
      border-radius: 4px;
      font-family: 'DM Sans', sans-serif;
      font-size: 0.75rem;
      font-weight: 600;
      white-space: nowrap;
      border: 1px solid rgba(255,255,255,0.15);
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    ">
      ${label}
    </div>
  `

  const icon = L.divIcon({
    html: iconHtml,
    className: 'custom-hotspot-icon',
    iconSize: [48, 48],
    iconAnchor: [24, 24],
  })

  return <Marker position={[lat, lng]} icon={icon} />
}

/* ─── Animated wave heatmap canvas ─────────────────────── */
function AnimatedHeatmapCanvas({ riskScore }) {
  const wrapRef  = useRef(null)
  const canvasRef = useRef(null)
  const animRef  = useRef(null)
  const tRef     = useRef(0)
  const scoreRef = useRef(riskScore)

  // Update score without restarting RAF
  useEffect(() => { scoreRef.current = riskScore }, [riskScore])

  useEffect(() => {
    const wrap   = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return

    // Sync canvas size to parent
    const sync = () => {
      canvas.width  = wrap.offsetWidth
      canvas.height = wrap.offsetHeight
    }
    sync()
    const ro = new ResizeObserver(sync)
    ro.observe(wrap)

    // 2 large, slow heat blobs for a clear, non-chaotic theme
    const BLOBS = [
      // Central massive blob, mostly stationary, pulses slowly
      { xF: 0.50, yF: 0.50, xA: 0.05, yA: 0.05, xFq: 0.3, yFq: 0.4, ph: 0.00, radBase: 0.75, radAmp: 0.08 },
      // Secondary large blob, slow orbit to give a gentle wave effect
      { xF: 0.50, yF: 0.50, xA: 0.20, yA: 0.15, xFq: 0.5, yFq: 0.3, ph: 2.00, radBase: 0.55, radAmp: 0.05 },
    ]

    const draw = () => {
      tRef.current += 0.005  // slower animation for calmer feel
      const t     = tRef.current
      const score = scoreRef.current
      const ctx   = canvas.getContext('2d')
      const W     = canvas.width
      const H     = canvas.height

      if (W < 4 || H < 4) { animRef.current = requestAnimationFrame(draw); return }

      ctx.clearRect(0, 0, W, H)

      const base      = score / 100
      const { r, g, b } = riskToRGB(score)

      BLOBS.forEach(bl => {
        const cx  = (bl.xF + Math.sin(t * bl.xFq + bl.ph) * bl.xA) * W
        const cy  = (bl.yF + Math.cos(t * bl.yFq + bl.ph) * bl.yA) * H
        
        // Radius uses the blob's custom base and amplitude
        const rad = Math.min(W, H) * (bl.radBase + Math.sin(t * 0.28 + bl.ph * 0.5) * bl.radAmp)

        const g2 = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad)
        const a  = base * 0.65 // slightly higher opacity since there are fewer blobs

        g2.addColorStop(0.00, `rgba(${r},${g},${b},${a})`)
        g2.addColorStop(0.45, `rgba(${r},${g},${b},${a * 0.5})`)
        g2.addColorStop(0.75, `rgba(${r},${g},${b},${a * 0.15})`)
        g2.addColorStop(1.00, `rgba(${r},${g},${b},0)`)

        ctx.fillStyle = g2
        ctx.fillRect(0, 0, W, H)
      })

      animRef.current = requestAnimationFrame(draw)
    }

    animRef.current = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(animRef.current)
      ro.disconnect()
    }
  }, []) // ← intentionally no deps — score changes via ref

  return (
    <div
      ref={wrapRef}
      style={{
        position: 'absolute', inset: 0,
        pointerEvents: 'none', zIndex: 450,
      }}
    >
      <canvas
        ref={canvasRef}
        style={{ display: 'block', width: '100%', height: '100%' }}
      />
    </div>
  )
}

/* ─── Region Tab Button ─────────────────────────────────── */
function RegionTab({ region, isActive, riskScore, onClick }) {
  const level = scoreToLevel(riskScore)
  const { r, g, b } = riskToRGB(riskScore)
  return (
    <button
      className={`region-tab ${isActive ? 'active' : ''}`}
      onClick={onClick}
      style={isActive ? {} : { '--tab-dot': `rgba(${r},${g},${b},0.8)` }}
    >
      <span style={{ fontSize: '1.3rem', lineHeight: 1 }}>{region.icon}</span>
      <span className="region-tab-name">{region.shortName}</span>
      <span
        className={`risk-badge risk-${level}`}
        style={{ fontSize: '0.55rem', padding: '0.08rem 0.4rem' }}
      >
        {riskScore.toFixed(0)}
      </span>
    </button>
  )
}

/* ─── Route Card ────────────────────────────────────────── */
function RouteCard({ from, via, distance, riskScore }) {
  const { r, g, b } = riskToRGB(riskScore)
  const level = scoreToLevel(riskScore)
  return (
    <div className="route-card">
      <div style={{
        width: 40, height: 40, borderRadius: '50%', flexShrink: 0,
        background: `rgba(${r},${g},${b},0.1)`,
        border: `1.5px solid rgba(${r},${g},${b},0.3)`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '1rem',
      }}>🚢</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="route-from-to">
          <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{from}</span>
          <span className="route-arrow">→</span>
          <span style={{ color: 'var(--teal)', fontWeight: 700 }}>India</span>
        </div>
        <div style={{ fontSize: '0.72rem', color: 'var(--clr-text-3)', marginTop: '0.15rem' }}>
          via {via} · {distance}
        </div>
      </div>
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <div style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.05rem', fontWeight: 700, color: `rgb(${r},${g},${b})`, lineHeight: 1 }}>
          {riskScore}
        </div>
        <div style={{ fontSize: '0.58rem', color: 'var(--sage)', textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: '0.1rem' }}>risk</div>
      </div>
    </div>
  )
}

/* ─── Main Export ───────────────────────────────────────── */
export default function RegionalHeatmapMap() {
  const { snapshot } = useAppStore()
  const corridors = snapshot?.corridors ?? []
  const [activeId, setActiveId] = useState(REGIONS[0].id)

  const region   = REGIONS.find(r => r.id === activeId) || REGIONS[0]
  const corridor = corridors.find(c => c.code === region.corridorCode)
  const riskScore = corridor?.risk_score ?? region.defaultRisk
  const riskLevel  = scoreToLevel(riskScore)
  const textColor  = scoreToTextColor(riskScore)
  const { r: cr, g: cg, b: cb } = riskToRGB(riskScore)

  const ROUTES = [
    { from: 'Saudi Arabia / Iraq', via: 'Strait of Hormuz',  distance: '3,900 km · 12 days',  riskScore: corridors.find(c => c.code === 'SH')?.risk_score  ?? 78 },
    { from: 'Yemen / Horn of Africa', via: 'Bab-el-Mandeb', distance: '4,800 km · 15 days', riskScore: corridors.find(c => c.code === 'BAB')?.risk_score ?? 65 },
    { from: 'Egypt / Libya',     via: 'Suez Canal', distance: '7,200 km · 22 days', riskScore: corridors.find(c => c.code === 'SC')?.risk_score  ?? 50 },
    { from: 'Nigeria / Angola',  via: 'West Africa Route', distance: '12,500 km · 38 days', riskScore: corridors.find(c => c.code === 'WAFR')?.risk_score ?? 42 },
    { from: 'USA / Brazil',      via: 'Atlantic Route', distance: '22,000 km · 66 days', riskScore: corridors.find(c => c.code === 'AMR')?.risk_score ?? 30 },
    { from: 'South Africa / Mozambique', via: 'Cape Route', distance: '9,500 km · 30 days', riskScore: corridors.find(c => c.code === 'CGH')?.risk_score ?? 28 },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      {/* ── Section heading ───────────────────────────── */}
      <div>
        <h2 className="section-heading">Regional Intelligence Map</h2>
        <p style={{ fontSize: '0.875rem', color: 'var(--clr-text-3)', lineHeight: 1.65 }}>
          Select a region to view its live risk heatmap. The animated overlay reflects
          real-time geopolitical risk — darker and redder means higher disruption probability.
        </p>
      </div>

      {/* ── Region Tab Selector ───────────────────────── */}
      <div className="region-tabs-outer">
        <div className="region-tabs">
          {REGIONS.map(r => {
            const c = corridors.find(cc => cc.code === r.corridorCode)
            const s = c?.risk_score ?? r.defaultRisk
            return (
              <RegionTab
                key={r.id}
                region={r}
                isActive={r.id === activeId}
                riskScore={s}
                onClick={() => setActiveId(r.id)}
              />
            )
          })}
        </div>
      </div>

      {/* ── Map Card ──────────────────────────────────── */}
      <div className="region-map-card">
        {/* Card Header */}
        <div className="region-map-card-header">
          <div style={{ minWidth: 0 }}>
            <h3 style={{
              fontFamily: 'Playfair Display, serif',
              fontSize: '1.2rem', fontWeight: 700,
              color: 'var(--ink)', lineHeight: 1.25,
            }}>
              {region.icon} {region.name}
            </h3>
            <p style={{ fontSize: '0.72rem', color: 'var(--clr-text-3)', marginTop: '0.2rem', lineHeight: 1.5 }}>
              {region.countries}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', flexShrink: 0 }}>
            <span className={`risk-badge risk-${riskLevel}`}>
              {riskLevel.toUpperCase()}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <div
                className="live-dot"
                style={{ background: riskScore > 55 ? '#c1121f' : '#2d6a4f' }}
              />
              <span style={{ fontSize: '0.68rem', color: 'var(--clr-text-3)', fontWeight: 600, letterSpacing: '0.06em' }}>
                LIVE
              </span>
            </div>
          </div>
        </div>

        {/* Map + Canvas overlay */}
        <div className="region-leaflet-wrapper">
          <MapContainer
            center={region.center}
            zoom={region.zoom}
            style={{ width: '100%', height: '100%' }}
            className="realistic-map"
            zoomControl={false}
            scrollWheelZoom={false}
            attributionControl={false}
            doubleClickZoom={false}
          >
            {/* Base Satellite Layer */}
            <TileLayer
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              attribution="Esri"
              maxZoom={19}
            />
            
            <ZoomControl position="bottomleft" />
            {/* Labels Overlay */}
            <TileLayer
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
              maxZoom={19}
            />
            <MapController region={region} />

            {/* Chokepoint dynamic markers */}
            {region.chokepoints.map(cp => (
              <DynamicHotspot
                key={cp.label}
                lat={cp.lat}
                lng={cp.lng}
                label={cp.label}
                baseScore={cp.baseRisk || riskScore}
              />
            ))}
          </MapContainer>

          {/* Animated heatmap canvas (wave overlay) */}
          <AnimatedHeatmapCanvas riskScore={riskScore} key={`canvas-${region.id}`} />

          {/* Risk score overlay — top left */}
          <div className="map-risk-overlay">
            <div style={{ fontSize: '0.58rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--clr-text-3)', marginBottom: '0.15rem' }}>
              Region Risk
            </div>
            <div style={{
              fontFamily: 'Playfair Display, serif',
              fontSize: '1.75rem', fontWeight: 700,
              lineHeight: 1, color: textColor,
            }}>
              {riskScore.toFixed(0)}
            </div>
            <div style={{ fontSize: '0.58rem', color: 'var(--sage)', marginTop: '0.1rem' }}>/ 100</div>
          </div>

          {/* Heatmap legend — bottom right */}
          <div className="map-legend-overlay">
            <div style={{ fontSize: '0.55rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--sage)', marginBottom: '0.3rem' }}>
              Heatmap Scale
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span style={{ fontSize: '0.58rem', color: '#2d6a4f', fontWeight: 700 }}>Low</span>
              <div style={{ height: 5, width: 64, borderRadius: 3, background: 'linear-gradient(90deg,#2d6a4f,#c07c00,#c45c34,#c1121f)' }} />
              <span style={{ fontSize: '0.58rem', color: '#c1121f', fontWeight: 700 }}>Severe</span>
            </div>
          </div>

          {/* Sub label */}
          <div className="map-sub-label">
            {region.sub}
          </div>
        </div>

        {/* Stats row */}
        <div className="region-stats-row">
          {[
            { label: 'India Dependency',  val: `${region.defaultDep}%`,                      icon: <span style={{ fontFamily: 'Playfair Display, serif', fontWeight: 700, fontSize: '0.95rem' }}>IND</span> },
            { label: 'Daily Tankers',     val: `${corridor?.daily_tankers ?? region.defaultTankers}`, icon: '🚢' },
            { label: 'Predicted Delay',   val: corridor?.predicted_delay_hours > 0 ? `+${corridor.predicted_delay_hours}h` : 'None', icon: '⏱', color: (corridor?.predicted_delay_hours ?? 0) > 0 ? '#c45c34' : '#2d6a4f' },
            { label: 'Risk Score',        val: `${riskScore.toFixed(0)}/100`,                icon: '📊', color: textColor },
            { label: 'Key Chokepoint',    val: region.chokepoints[0]?.label ?? '—',          icon: '📍' },
          ].map(({ label, val, icon, color }) => (
            <div key={label} className="region-stat-cell">
              <div style={{ fontSize: '0.9rem', marginBottom: '0.2rem' }}>{icon}</div>
              <div style={{
                fontFamily: 'Playfair Display, serif',
                fontSize: '1rem', fontWeight: 700,
                color: color || 'var(--ink)', lineHeight: 1.15,
              }}>
                {val}
              </div>
              <div style={{
                fontSize: '0.58rem', color: 'var(--sage)', fontWeight: 700,
                textTransform: 'uppercase', letterSpacing: '0.07em', marginTop: '0.2rem',
              }}>
                {label}
              </div>
            </div>
          ))}
        </div>

        {/* Risk factors (if available) */}
        {corridor?.risk_factors?.length > 0 && (
          <div style={{
            padding: '0.875rem 1.25rem',
            borderTop: '1px solid var(--clr-border)',
            background: `rgba(${cr},${cg},${cb},0.04)`,
          }}>
            <div style={{
              fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '0.08em', color: textColor, marginBottom: '0.5rem',
              display: 'flex', alignItems: 'center', gap: '0.4rem',
            }}>
              ⚠ Active Risk Factors for this Region
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {corridor.risk_factors.slice(0, 5).map((f, i) => (
                <span key={i} style={{
                  background: `rgba(${cr},${cg},${cb},0.1)`,
                  color: textColor,
                  border: `1px solid rgba(${cr},${cg},${cb},0.25)`,
                  borderRadius: 999, padding: '0.2rem 0.7rem',
                  fontSize: '0.75rem', fontWeight: 500,
                }}>
                  {f}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Supply Routes section ─────────────────────── */}
      <div className="route-section">
        <div className="route-divider">
          <div className="route-divider-line" />
          <div className="route-divider-text">Active Supply Routes to India</div>
          <div className="route-divider-line" />
        </div>
        <p style={{ fontSize: '0.8rem', color: 'var(--clr-text-3)', lineHeight: 1.65, marginBottom: '1rem' }}>
          Current shipping lanes connecting source regions to Indian refineries. Risk scores reflect live corridor disruption probability.
        </p>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: '0.75rem',
        }}>
          {ROUTES.map((rt, i) => <RouteCard key={i} {...rt} />)}
        </div>
      </div>

    </div>
  )
}
