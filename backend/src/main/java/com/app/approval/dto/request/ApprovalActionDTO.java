// dto/request/ApprovalActionDTO.java
package com.app.approval.dto.request;

import com.app.approval.entity.enums.Action;
import jakarta.validation.constraints.NotNull;

public class ApprovalActionDTO {

    @NotNull
    private Action action; // APPROVE hoặc REJECT

    private String comment;
    
    public ApprovalActionDTO() {}

    public Action getAction() { return action; }
    public void setAction(Action action) { this.action = action; }

    public String getComment() { return comment; }
    public void setComment(String comment) { this.comment = comment; }
}