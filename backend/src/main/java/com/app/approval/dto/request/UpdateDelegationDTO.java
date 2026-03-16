package com.app.approval.dto.request;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;

public class UpdateDelegationDTO {

    @NotNull(message = "Start date/time is required")
    private LocalDateTime startAt;

    @NotNull(message = "End date/time is required")
    private LocalDateTime endAt;

    public LocalDateTime getStartAt() { return startAt; }
    public void setStartAt(LocalDateTime startAt) { this.startAt = startAt; }
    public LocalDateTime getEndAt() { return endAt; }
    public void setEndAt(LocalDateTime endAt) { this.endAt = endAt; }
}
