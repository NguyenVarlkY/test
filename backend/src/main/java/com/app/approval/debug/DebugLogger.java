package com.app.approval.debug;

import java.io.FileWriter;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Map;
import java.util.UUID;

public final class DebugLogger {

    private static final String SESSION_ID = "4e37d3";
    private static final String LOG_FILE_NAME = "debug-4e37d3.log";

    private DebugLogger() {
    }

    public static void log(String runId, String hypothesisId, String location, String message, Map<String, Object> data) {
        long ts = System.currentTimeMillis();
        String id = "log_" + ts + "_" + UUID.randomUUID();

        StringBuilder sb = new StringBuilder();
        sb.append('{');
        sb.append("\"sessionId\":\"").append(SESSION_ID).append('"');
        sb.append(",\"id\":\"").append(id).append('"');
        sb.append(",\"timestamp\":").append(ts);
        sb.append(",\"runId\":\"").append(escape(runId)).append('"');
        sb.append(",\"hypothesisId\":\"").append(escape(hypothesisId)).append('"');
        sb.append(",\"location\":\"").append(escape(location)).append('"');
        sb.append(",\"message\":\"").append(escape(message)).append('"');
        sb.append(",\"data\":{");

        if (data != null && !data.isEmpty()) {
            boolean first = true;
            for (Map.Entry<String, Object> e : data.entrySet()) {
                if (!first) {
                    sb.append(',');
                }
                first = false;
                sb.append('"').append(escape(e.getKey())).append("\":");
                Object v = e.getValue();
                if (v == null) {
                    sb.append("null");
                } else if (v instanceof Number || v instanceof Boolean) {
                    sb.append(v.toString());
                } else {
                    sb.append('"').append(escape(String.valueOf(v))).append('"');
                }
            }
        }

        sb.append("}}");

        try {
            // write to workspace root: ../debug-4e37d3.log from backend module
            Path path = Paths.get("..", LOG_FILE_NAME).normalize();
            Files.createDirectories(path.getParent());
            try (FileWriter fw = new FileWriter(path.toFile(), true)) {
                fw.write(sb.toString());
                fw.write(System.lineSeparator());
            }
        } catch (IOException ignored) {
            // never break business logic because of debug logging
        }
    }

    private static String escape(String s) {
        return s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "\\r");
    }
}

