import { create } from 'zustand'

const useAppStore = create((set, get) => ({
  // Auth
  user: null,
  token: localStorage.getItem('token'),
  isAuthenticated: !!localStorage.getItem('token'),

  setAuth: (user, token) => {
    localStorage.setItem('token', token)
    set({ user, token, isAuthenticated: true })
  },

  logout: () => {
    localStorage.removeItem('token')
    set({ user: null, token: null, isAuthenticated: false })
  },

  // Digital Twin state
  snapshot: null,
  lastUpdated: null,
  wsConnected: false,

  setSnapshot: (snapshot) => set({ snapshot, lastUpdated: new Date() }),
  setWsConnected: (val) => set({ wsConnected: val }),

  // UI state
  exchangeRate: 83.5,
  exchangeRateTimestamp: null,
  fetchExchangeRate: async () => {
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD')
      const data = await res.json()
      if (data && data.rates && data.rates.INR) {
        set({
          exchangeRate: data.rates.INR,
          exchangeRateTimestamp: data.time_last_update_utc
        })
      }
    } catch (e) {
      console.error('Failed to fetch exchange rate', e)
    }
  },

  activePage: 'dashboard',
  sidebarOpen: false,
  mode: 'live', // 'live' | 'scenario'

  setActivePage: (page) => set({ activePage: page }),
  setSidebarOpen: (val) => set({ sidebarOpen: val }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setMode: (mode) => set({ mode }),

  // Scenario state
  scenarioResult: null,
  isSimulating: false,
  setScenarioResult: (result) => set({ scenarioResult: result }),
  setSimulating: (val) => set({ isSimulating: val }),
}))

export default useAppStore
