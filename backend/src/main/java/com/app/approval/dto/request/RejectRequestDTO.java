package com.app.approval.dto.request;

import jakarta.validation.constraints.NotBlank;

public class RejectRequestDTO {

    @NotBlank(message = "Reason is required")
    private String reason;

    // ── Explicit getters/setters (VS Code IDE compatibility) ──

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
}
