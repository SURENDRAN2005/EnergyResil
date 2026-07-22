import React from 'react'
import Sidebar from '../components/layout/Sidebar'
import Header from '../components/layout/Header'
import RegionalHeatmapMap from '../components/map/RegionalHeatmapMap'

export default function MapPage() {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Header
          title="Digital Twin Map"
          subtitle="Live olive-pastel heatmap of India's crude oil supply chain"
        />
        <div className="page-content">
          <RegionalHeatmapMap />
        </div>
      </div>
    </div>
  )
}
