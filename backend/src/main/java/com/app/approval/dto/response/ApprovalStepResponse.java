// dto/response/ApprovalStepResponse.java
package com.app.approval.dto.response;

import com.app.approval.entity.enums.StepStatus;
import java.time.LocalDateTime;
import java.util.UUID;

public class ApprovalStepResponse {
    private UUID id;
    private UUID requestId;
    private String requestTitle;
    private Integer stepOrder;
    private String approverEmail;
    private String approverName;
    private String approverDepartment;
    private String approverJobTitle;
    private StepStatus status;
    private LocalDateTime actedAt;
    private String note;
    /** Ghi chú khi duyệt/từ chối (gửi cho người tạo request). */
    private String actionComment;

    public ApprovalStepResponse() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public UUID getRequestId() { return requestId; }
    public void setRequestId(UUID requestId) { this.requestId = requestId; }

    public String getRequestTitle() { return requestTitle; }
    public void setRequestTitle(String requestTitle) { this.requestTitle = requestTitle; }

    public Integer getStepOrder() { return stepOrder; }
    public void setStepOrder(Integer stepOrder) { this.stepOrder = stepOrder; }

    public String getApproverEmail() { return approverEmail; }
    public void setApproverEmail(String approverEmail) { this.approverEmail = approverEmail; }

    public String getApproverName() { return approverName; }
    public void setApproverName(String approverName) { this.approverName = approverName; }

    public String getApproverDepartment() { return approverDepartment; }
    public void setApproverDepartment(String approverDepartment) { this.approverDepartment = approverDepartment; }

    public String getApproverJobTitle() { return approverJobTitle; }
    public void setApproverJobTitle(String approverJobTitle) { this.approverJobTitle = approverJobTitle; }

    public StepStatus getStatus() { return status; }
    public void setStatus(StepStatus status) { this.status = status; }

    public LocalDateTime getActedAt() { return actedAt; }
    public void setActedAt(LocalDateTime actedAt) { this.actedAt = actedAt; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public String getActionComment() { return actionComment; }
    public void setActionComment(String actionComment) { this.actionComment = actionComment; }
}