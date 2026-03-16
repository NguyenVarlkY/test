package com.app.approval.dto.response;

import com.app.approval.entity.enums.ApproverType;

import java.util.UUID;

public class WorkflowTemplateStepResponse {
    private UUID id;
    private Integer stepOrder;
    private ApproverType approverType;
    private UUID departmentId;
    private String approverValue;
    /** Label hiển thị (fullName nếu type=USER, hoặc label enum). */
    private String approverLabel;
    private String note;

    public WorkflowTemplateStepResponse() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public Integer getStepOrder() { return stepOrder; }
    public void setStepOrder(Integer stepOrder) { this.stepOrder = stepOrder; }

    public ApproverType getApproverType() { return approverType; }
    public void setApproverType(ApproverType approverType) { this.approverType = approverType; }

    public UUID getDepartmentId() { return departmentId; }
    public void setDepartmentId(UUID departmentId) { this.departmentId = departmentId; }

    public String getApproverValue() { return approverValue; }
    public void setApproverValue(String approverValue) { this.approverValue = approverValue; }

    public String getApproverLabel() { return approverLabel; }
    public void setApproverLabel(String approverLabel) { this.approverLabel = approverLabel; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
