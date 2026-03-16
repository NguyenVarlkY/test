package com.app.approval.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class AddStepDTO {

    @NotNull
    @Min(1)
    private Integer stepOrder;

    @NotBlank
    @Email
    private String approverEmail;

    private String note;

    // ── Explicit getters/setters (VS Code IDE compatibility) ──

    public Integer getStepOrder() { return stepOrder; }
    public void setStepOrder(Integer stepOrder) { this.stepOrder = stepOrder; }

    public String getApproverEmail() { return approverEmail; }
    public void setApproverEmail(String approverEmail) { this.approverEmail = approverEmail; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
