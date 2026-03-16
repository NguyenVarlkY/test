package com.app.approval.entity;

import com.app.approval.entity.converter.RequestStatusConverter;
import com.app.approval.entity.enums.LeaveType;
import com.app.approval.entity.enums.RequestStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UuidGenerator;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "requests", indexes = {
    @Index(name = "idx_requests_deleted_at", columnList = "deleted_at"),
    @Index(name = "idx_requests_status_deleted", columnList = "status, deleted_at"),
    @Index(name = "idx_requests_created_at", columnList = "created_at"),
    @Index(name = "idx_requests_created_by", columnList = "created_by"),
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Request {

    @Id
    @GeneratedValue
    @UuidGenerator
    @Column(updatable = false, nullable = false)
    private UUID id;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    /**
     * BUG FIX: Default là DRAFT, không phải PENDING.
     * Request mới tạo cần được submit mới chuyển sang PENDING.
     */
@Enumerated(EnumType.STRING)
@Column(nullable = false)
private RequestStatus status;

    @Column(name = "request_type", nullable = false, length = 100)
    private String requestType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    @OneToMany(
        mappedBy = "request",
        cascade = CascadeType.ALL,
        orphanRemoval = true
    )
    @OrderBy("stepOrder ASC")
    @Builder.Default
    private List<ApprovalStep> steps = new ArrayList<>();

    @Column(name = "deadline")
    private LocalDateTime deadline;

    @Column(name = "from_date")
    private LocalDateTime fromDate;

    @Column(name = "to_date")
    private LocalDateTime toDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "leave_type")
    private LeaveType leaveType;

    @Column(name = "overtime_start")
    private LocalTime overtimeStart;

    @Column(name = "overtime_end")
    private LocalTime overtimeEnd;

    @Column(name = "memo", columnDefinition = "TEXT")
    private String memo;

    /** Phòng ban gắn với request (có thể khác creator.department). */
    @Column(name = "department", length = 255)
    private String department;

    /** Số tiền tối thiểu (yêu cầu chi phí) - optional. */
    @Column(name = "min_amount", precision = 18, scale = 2)
    private BigDecimal minAmount;

    /** Số tiền tối đa (yêu cầu chi phí) - optional. */
    @Column(name = "max_amount", precision = 18, scale = 2)
    private BigDecimal maxAmount;

    /** Workflow template đã áp dụng (để khi ngưng workflow thì chuyển request sang admin phòng/tổng). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "workflow_template_id")
    private WorkflowTemplate workflowTemplate;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    /** Set when request status becomes APPROVED (full approval). */
    @Column(name = "approved_at")
    private LocalDateTime approvedAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    // ── Explicit getters/setters (VS Code IDE compatibility khi chưa cài Lombok extension) ──

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public RequestStatus getStatus() { return status; }
    public void setStatus(RequestStatus status) { this.status = status; }

    public String getRequestType() { return requestType; }
    public void setRequestType(String requestType) { this.requestType = requestType; }

    public User getCreatedBy() { return createdBy; }
    public void setCreatedBy(User createdBy) { this.createdBy = createdBy; }

    public List<ApprovalStep> getSteps() { return steps; }
    public void setSteps(List<ApprovalStep> steps) { this.steps = steps; }

    public LocalDateTime getDeadline() { return deadline; }
    public void setDeadline(LocalDateTime deadline) { this.deadline = deadline; }

    public LocalDateTime getFromDate() { return fromDate; }
    public void setFromDate(LocalDateTime fromDate) { this.fromDate = fromDate; }

    public LocalDateTime getToDate() { return toDate; }
    public void setToDate(LocalDateTime toDate) { this.toDate = toDate; }

    public LeaveType getLeaveType() { return leaveType; }
    public void setLeaveType(LeaveType leaveType) { this.leaveType = leaveType; }

    public LocalTime getOvertimeStart() { return overtimeStart; }
    public void setOvertimeStart(LocalTime overtimeStart) { this.overtimeStart = overtimeStart; }

    public LocalTime getOvertimeEnd() { return overtimeEnd; }
    public void setOvertimeEnd(LocalTime overtimeEnd) { this.overtimeEnd = overtimeEnd; }

    public String getMemo() { return memo; }
    public void setMemo(String memo) { this.memo = memo; }

    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }

    public BigDecimal getMinAmount() { return minAmount; }
    public void setMinAmount(BigDecimal minAmount) { this.minAmount = minAmount; }

    public BigDecimal getMaxAmount() { return maxAmount; }
    public void setMaxAmount(BigDecimal maxAmount) { this.maxAmount = maxAmount; }

    public WorkflowTemplate getWorkflowTemplate() { return workflowTemplate; }
    public void setWorkflowTemplate(WorkflowTemplate workflowTemplate) { this.workflowTemplate = workflowTemplate; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getApprovedAt() { return approvedAt; }
    public void setApprovedAt(LocalDateTime approvedAt) { this.approvedAt = approvedAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    public LocalDateTime getDeletedAt() { return deletedAt; }
    public void setDeletedAt(LocalDateTime deletedAt) { this.deletedAt = deletedAt; }
}
