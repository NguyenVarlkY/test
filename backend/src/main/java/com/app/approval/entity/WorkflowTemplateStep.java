package com.app.approval.entity;

import com.app.approval.entity.enums.ApproverType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UuidGenerator;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "workflow_template_steps", indexes = {
    @Index(name = "idx_wf_step_template_order", columnList = "template_id, step_order"),
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WorkflowTemplateStep {

    @Id
    @GeneratedValue
    @UuidGenerator
    @Column(updatable = false, nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "template_id", nullable = false)
    private WorkflowTemplate template;

    @Column(name = "step_order", nullable = false)
    private Integer stepOrder;

    /**
     * Optional department routing for this step.
     * If set, the request workflow will auto-pick an APPROVER in this department for the step.
     * If null, resolve approver as usual (USER/ROLE/MANAGER/DEPARTMENT_HEAD).
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id")
    private Department department;

    /**
     * Cách xác định người duyệt.
     * USER → approverValue là email cụ thể.
     * ROLE → approverValue là tên RoleType (APPROVER/ADMIN).
     * MANAGER / DEPARTMENT_HEAD → approverValue bỏ trống, resolve lúc submit request.
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "approver_type", nullable = false, length = 30)
    @Builder.Default
    private ApproverType approverType = ApproverType.USER;

    /**
     * Giá trị approver tương ứng với approverType.
     * - USER: email người duyệt
     * - ROLE: tên role (APPROVER, ADMIN)
     * - MANAGER / DEPARTMENT_HEAD: null
     *
     * Dùng tên cột approver_email để tương thích dữ liệu cũ.
     */
    @Column(name = "approver_email", length = 255)
    private String approverValue;

    @Column(name = "note", columnDefinition = "TEXT")
    private String note;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    // ── Explicit getters/setters (VS Code IDE compatibility) ──

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public WorkflowTemplate getTemplate() { return template; }
    public void setTemplate(WorkflowTemplate template) { this.template = template; }

    public Integer getStepOrder() { return stepOrder; }
    public void setStepOrder(Integer stepOrder) { this.stepOrder = stepOrder; }

    public Department getDepartment() { return department; }
    public void setDepartment(Department department) { this.department = department; }

    public ApproverType getApproverType() { return approverType; }
    public void setApproverType(ApproverType approverType) { this.approverType = approverType; }

    public String getApproverValue() { return approverValue; }
    public void setApproverValue(String approverValue) { this.approverValue = approverValue; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
