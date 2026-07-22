import React from 'react'
import { Bars3Icon, WifiIcon, ArrowPathIcon } from '@heroicons/react/24/outline'
import useAppStore from '../../store/useAppStore'
import { formatPrice } from '../../utils/riskColors'

export default function Header({ title, subtitle }) {
  const { toggleSidebar, wsConnected, snapshot, exchangeRate, exchangeRateTimestamp } = useAppStore()

  const prices = snapshot?.oil_prices ?? {}
  const brent  = prices['BRENT']
  const wti    = prices['WTI']

  return (
    <header className="main-header">
      <button className="sidebar-toggle" onClick={toggleSidebar}>
        <Bars3Icon style={{ width: 20, height: 20 }} />
      </button>

      <div className="page-title-block" style={{ flex: 1, minWidth: 0 }}>
        {title    && <h1>{title}</h1>}
        {subtitle && <p style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>{subtitle}</p>}
      </div>

      {/* Price Ticker — pill shaped, dark bg */}
      {brent && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
          <div className="price-ticker">
            <div className="price-item" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <span className="price-name">BRENT</span>
                <span className="price-val" style={{ color: brent.change_pct_24h >= 0 ? '#ff9a9a' : '#80d4a8' }}>
                  {formatPrice(brent.price_usd)}
                </span>
                <span className={`price-chg ${brent.change_pct_24h >= 0 ? 'change-up' : 'change-down'}`}>
                  {brent.change_pct_24h >= 0 ? '▲' : '▼'} {Math.abs(brent.change_pct_24h).toFixed(2)}%
                </span>
              </div>
              <div style={{ fontSize: '0.7rem', color: '#a0aec0', fontFamily: 'DM Mono, monospace', paddingLeft: '3.4rem', marginTop: '-3px' }}>
                ₹{(brent.price_usd * exchangeRate).toFixed(2)}
              </div>
            </div>
            {wti && (
              <div className="price-item" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span className="price-name">WTI</span>
                  <span className="price-val">{formatPrice(wti.price_usd)}</span>
                  <span className={`price-chg ${wti.change_pct_24h >= 0 ? 'change-up' : 'change-down'}`}>
                    {wti.change_pct_24h >= 0 ? '▲' : '▼'} {Math.abs(wti.change_pct_24h).toFixed(2)}%
                  </span>
                </div>
                <div style={{ fontSize: '0.7rem', color: '#a0aec0', fontFamily: 'DM Mono, monospace', paddingLeft: '2.5rem', marginTop: '-3px' }}>
                  ₹{(wti.price_usd * exchangeRate).toFixed(2)}
                </div>
              </div>
            )}
          </div>
          <div style={{ fontSize: '0.65rem', color: 'var(--clr-text-3)', fontWeight: 600 }}>
            {exchangeRateTimestamp ? `Global Price Updated: ${new Date(exchangeRateTimestamp).toLocaleString()}` : 'Loading timestamps...'}
          </div>
        </div>
      )}

      {/* WS status */}
      <div className="ws-status" style={{ color: wsConnected ? 'var(--clr-safe)' : 'var(--sage)' }}>
        {wsConnected
          ? <WifiIcon style={{ width: 14, height: 14 }} />
          : <ArrowPathIcon style={{ width: 14, height: 14, animation: 'spin 1s linear infinite' }} />}
        <span style={{ fontSize: '0.7rem', fontWeight: 600 }}>
          {wsConnected ? 'Live' : 'Connecting'}
        </span>
      </div>
    </header>
  )
}
