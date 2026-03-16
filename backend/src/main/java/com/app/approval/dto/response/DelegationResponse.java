package com.app.approval.dto.response;

import java.time.LocalDateTime;
import java.util.UUID;

public class DelegationResponse {

    private UUID id;
    private String delegatorEmail;
    private String delegatorName;
    private String delegateEmail;
    private String delegateName;
    private LocalDateTime startAt;
    private LocalDateTime endAt;
    private LocalDateTime createdAt;

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getDelegatorEmail() { return delegatorEmail; }
    public void setDelegatorEmail(String delegatorEmail) { this.delegatorEmail = delegatorEmail; }
    public String getDelegatorName() { return delegatorName; }
    public void setDelegatorName(String delegatorName) { this.delegatorName = delegatorName; }
    public String getDelegateEmail() { return delegateEmail; }
    public void setDelegateEmail(String delegateEmail) { this.delegateEmail = delegateEmail; }
    public String getDelegateName() { return delegateName; }
    public void setDelegateName(String delegateName) { this.delegateName = delegateName; }
    public LocalDateTime getStartAt() { return startAt; }
    public void setStartAt(LocalDateTime startAt) { this.startAt = startAt; }
    public LocalDateTime getEndAt() { return endAt; }
    public void setEndAt(LocalDateTime endAt) { this.endAt = endAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
