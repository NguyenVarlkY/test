package com.app.approval.entity;

import com.app.approval.entity.enums.StepStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UuidGenerator;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(
    name = "approval_steps",
    uniqueConstraints = {
        @UniqueConstraint(columnNames = {"request_id", "step_order"})
    },
    indexes = {
        @Index(name = "idx_steps_approver_status", columnList = "approver_id, status"),
        @Index(name = "idx_steps_request", columnList = "request_id"),
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApprovalStep {

    @Id
    @GeneratedValue
    @UuidGenerator
    @Column(updatable = false, nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "request_id", nullable = false)
    private Request request;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "approver_id", nullable = false)
    private User approver;

    @Column(name = "step_order", nullable = false)
    private Integer stepOrder;

@Enumerated(EnumType.STRING)
@Column(nullable = false)
    private StepStatus status;

    @Column(name = "is_required")
    @Builder.Default
    private Boolean isRequired = true;

    @Column(name = "note")
    private String note;

    /** Ghi chú của người duyệt/từ chối (khi bấm Duyệt/Từ chối). */
    @Column(name = "action_comment", length = 2000)
    private String actionComment;

    @Column(name = "acted_at")
    private LocalDateTime actedAt;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    // ── Explicit getters/setters (VS Code IDE compatibility) ──

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public Request getRequest() { return request; }
    public void setRequest(Request request) { this.request = request; }

    public User getApprover() { return approver; }
    public void setApprover(User approver) { this.approver = approver; }

    public Integer getStepOrder() { return stepOrder; }
    public void setStepOrder(Integer stepOrder) { this.stepOrder = stepOrder; }

    public StepStatus getStatus() { return status; }
    public void setStatus(StepStatus status) { this.status = status; }

    public Boolean getIsRequired() { return isRequired; }
    public void setIsRequired(Boolean isRequired) { this.isRequired = isRequired; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public String getActionComment() { return actionComment; }
    public void setActionComment(String actionComment) { this.actionComment = actionComment; }

    public LocalDateTime getActedAt() { return actedAt; }
    public void setActedAt(LocalDateTime actedAt) { this.actedAt = actedAt; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
