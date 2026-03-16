package com.app.approval.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class AssignApproverDTO {

    @NotBlank
    @Email
    private String approverEmail;

    @NotNull
    @Min(1)
    private Integer stepOrder;

    // ── Explicit getters/setters (VS Code IDE compatibility) ──

    public String getApproverEmail() { return approverEmail; }
    public void setApproverEmail(String approverEmail) { this.approverEmail = approverEmail; }

    public Integer getStepOrder() { return stepOrder; }
    public void setStepOrder(Integer stepOrder) { this.stepOrder = stepOrder; }
}
