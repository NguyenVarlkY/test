package com.app.approval.dto.request;

import jakarta.validation.constraints.NotEmpty;

import java.util.List;
import java.util.UUID;

public class BulkApprovalRequest {

    @NotEmpty
    private List<UUID> stepIds;

    public BulkApprovalRequest() {}

    public List<UUID> getStepIds() { return stepIds; }
    public void setStepIds(List<UUID> stepIds) { this.stepIds = stepIds; }
}

