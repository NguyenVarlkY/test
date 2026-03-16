package com.app.approval.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;

public class CreateDelegationDTO {

    @NotBlank
    @Email
    private String delegateEmail;

    @NotNull
    @FutureOrPresent(message = "Start date/time cannot be in the past")
    private LocalDateTime startAt;

    @NotNull
    @FutureOrPresent(message = "End date/time cannot be in the past")
    private LocalDateTime endAt;

    public CreateDelegationDTO() {}

    public String getDelegateEmail() { return delegateEmail; }
    public void setDelegateEmail(String delegateEmail) { this.delegateEmail = delegateEmail; }

    public LocalDateTime getStartAt() { return startAt; }
    public void setStartAt(LocalDateTime startAt) { this.startAt = startAt; }

    public LocalDateTime getEndAt() { return endAt; }
    public void setEndAt(LocalDateTime endAt) { this.endAt = endAt; }
}

