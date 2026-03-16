package com.app.approval.dto.request;

import com.app.approval.entity.enums.ApproverType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public class WorkflowTemplateStepDTO {

    @NotNull
    private Integer stepOrder;

    /** Bắt buộc: loại approver (USER / ROLE / MANAGER / DEPARTMENT_HEAD). */
    @NotNull
    private ApproverType approverType;

    /** Optional: phòng ban cho step (auto-pick approver theo phòng ban). */
    private UUID departmentId;

    /**
     * Giá trị tương ứng approverType:
     * - USER  → email người duyệt
     * - ROLE  → tên role (APPROVER, ADMIN)
     * - MANAGER / DEPARTMENT_HEAD → null (resolve lúc runtime)
     */
    @Size(max = 255)
    private String approverValue;

    @Size(max = 2000)
    private String note;

    public Integer getStepOrder() { return stepOrder; }
    public void setStepOrder(Integer stepOrder) { this.stepOrder = stepOrder; }

    public ApproverType getApproverType() { return approverType; }
    public void setApproverType(ApproverType approverType) { this.approverType = approverType; }

    public UUID getDepartmentId() { return departmentId; }
    public void setDepartmentId(UUID departmentId) { this.departmentId = departmentId; }

    public String getApproverValue() { return approverValue; }
    public void setApproverValue(String approverValue) { this.approverValue = approverValue; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
