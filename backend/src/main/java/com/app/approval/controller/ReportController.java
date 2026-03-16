package com.app.approval.controller;

import com.app.approval.dto.request.ReportBugDTO;
import com.app.approval.dto.response.ApiResponse;
import com.app.approval.service.ReportBugService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/report")
public class ReportController {

    private static final Logger log = LoggerFactory.getLogger(ReportController.class);
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private final ReportBugService reportBugService;

    public ReportController(ReportBugService reportBugService) {
        this.reportBugService = reportBugService;
    }

    @PostMapping("/bug")
    public ApiResponse<Map<String, Object>> reportBug(
            @RequestBody(required = false) String rawBody,
            @org.springframework.security.core.annotation.AuthenticationPrincipal
            org.springframework.security.core.userdetails.UserDetails userDetails) {
        String email = "anonymous";
        try {
            if (userDetails != null && userDetails.getUsername() != null) {
                email = userDetails.getUsername();
            }
        } catch (Throwable t) {
            log.warn("Report bug: could not get user: {}", t.getMessage());
        }
        try {
            ReportBugDTO dto = null;
            if (rawBody != null && !rawBody.isBlank()) {
                try {
                    dto = OBJECT_MAPPER.readValue(rawBody, ReportBugDTO.class);
                } catch (Exception e) {
                    log.warn("Report bug: invalid JSON from {}, using empty dto", email);
                }
            }
            if (dto == null || dto.getTitle() == null || dto.getTitle().isBlank()) {
                log.warn("Bug report missing title from {}", email);
                return ApiResponse.success(Map.of("sent", false, "message", "Missing title"));
            }
            boolean sent = reportBugService != null && reportBugService.sendReport(email, dto);
            if (sent) {
                return ApiResponse.success(Map.of("sent", true));
            }
            return ApiResponse.success(Map.of(
                "sent", false,
                "message", "Report received and logged. Admin can check server logs. (Email chưa cấu hình hoặc gửi thất bại.)"
            ));
        } catch (Throwable e) {
            log.error("Report bug endpoint error: {}", e.getMessage());
            return ApiResponse.success(Map.of(
                "sent", false,
                "message", "Report could not be processed."
            ));
        }
    }
}
