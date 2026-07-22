export const RISK_COLORS = {
  low:      { hex: '#2d6a4f', css: 'var(--clr-safe)',     cls: 'risk-low',      label: 'Low' },
  moderate: { hex: '#c07c00', css: 'var(--clr-moderate)', cls: 'risk-moderate', label: 'Moderate' },
  high:     { hex: '#c45c34', css: 'var(--clr-high)',     cls: 'risk-high',     label: 'High' },
  severe:   { hex: '#c1121f', css: 'var(--clr-severe)',   cls: 'risk-severe',   label: 'Severe' },
  critical: { hex: '#c1121f', css: 'var(--clr-severe)',   cls: 'risk-critical', label: 'Critical' },
}


export function getRiskColor(level) {
  return RISK_COLORS[level] || RISK_COLORS.low
}

export function getRiskFromScore(score) {
  if (score >= 75) return 'severe'
  if (score >= 55) return 'high'
  if (score >= 30) return 'moderate'
  return 'low'
}

export function formatChange(val, suffix = '') {
  if (val === undefined || val === null) return '—'
  const sign = val > 0 ? '+' : ''
  return `${sign}${val.toFixed(2)}${suffix}`
}

export function formatPrice(val) {
  if (val === undefined) return '—'
  return `$${val.toFixed(2)}`
}

export function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr)) / 1000
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

export function formatScore(score) {
  return typeof score === 'number' ? score.toFixed(0) : '—'
}
