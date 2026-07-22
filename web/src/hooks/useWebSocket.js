import { useEffect, useRef } from 'react'
import useAppStore from '../store/useAppStore'

export function useWebSocket() {
  const { setSnapshot, setWsConnected, token } = useAppStore()
  const wsRef = useRef(null)
  const reconnectRef = useRef(null)

  useEffect(() => {
    if (!token) return

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/live`)
      wsRef.current = ws

      ws.onopen = () => {
        setWsConnected(true)
        console.log('✅ WebSocket connected')
        // Heartbeat
        const ping = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) ws.send('ping')
        }, 25000)
        ws._pingInterval = ping
      }

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data)
          if (msg.type === 'INITIAL' || msg.type === 'UPDATE') {
            setSnapshot(msg.data)
          }
        } catch (e) {}
      }

      ws.onclose = () => {
        setWsConnected(false)
        clearInterval(ws._pingInterval)
        // Reconnect after 5 seconds
        reconnectRef.current = setTimeout(connect, 5000)
      }

      ws.onerror = () => ws.close()
    }

    connect()

    return () => {
      clearTimeout(reconnectRef.current)
      if (wsRef.current) wsRef.current.close()
    }
  }, [token])
}
