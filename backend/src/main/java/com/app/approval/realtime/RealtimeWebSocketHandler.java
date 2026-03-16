package com.app.approval.realtime;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * WebSocket handler for /ws. Keeps connected sessions and broadcasts JSON events
 * (e.g. request_submitted, step_processed) so frontend can refetch lists in realtime.
 */
@Component
public class RealtimeWebSocketHandler extends TextWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(RealtimeWebSocketHandler.class);

    private final Map<String, WebSocketSession> sessions = new ConcurrentHashMap<>();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        sessions.put(session.getId(), session);
        log.debug("WebSocket connected: {} (total {})", session.getId(), sessions.size());
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        sessions.remove(session.getId());
        log.debug("WebSocket closed: {} (total {})", session.getId(), sessions.size());
    }

    /**
     * Broadcast a JSON object to all connected clients. Fire-and-forget; failures are logged.
     */
    public void broadcast(Object payload) {
        if (payload == null || sessions.isEmpty()) return;
        String json;
        try {
            json = payload instanceof String ? (String) payload : objectMapper.writeValueAsString(payload);
        } catch (JsonProcessingException e) {
            log.warn("Realtime broadcast serialize failed: {}", e.getMessage());
            return;
        }
        TextMessage message = new TextMessage(json);
        for (WebSocketSession session : sessions.values()) {
            if (!session.isOpen()) continue;
            try {
                session.sendMessage(message);
            } catch (IOException e) {
                log.debug("Realtime send failed for {}: {}", session.getId(), e.getMessage());
            }
        }
    }
}
