"""WebSocket connection manager for live dashboard updates."""
import asyncio
import json
import logging
from typing import Set
from fastapi import WebSocket

logger = logging.getLogger(__name__)


class WebSocketManager:
    def __init__(self):
        self.active_connections: Set[WebSocket] = set()

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.add(websocket)
        logger.info(f"WebSocket connected. Total: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        self.active_connections.discard(websocket)
        logger.info(f"WebSocket disconnected. Total: {len(self.active_connections)}")

    async def broadcast(self, data: dict):
        """Broadcast JSON data to all connected clients."""
        if not self.active_connections:
            return
        message = json.dumps(data)
        dead = set()
        for ws in self.active_connections:
            try:
                await ws.send_text(message)
            except Exception:
                dead.add(ws)
        for ws in dead:
            self.disconnect(ws)

    async def send_to(self, websocket: WebSocket, data: dict):
        """Send data to a specific client."""
        try:
            await websocket.send_text(json.dumps(data))
        except Exception as e:
            logger.error(f"WebSocket send error: {e}")
            self.disconnect(websocket)


ws_manager = WebSocketManager()
