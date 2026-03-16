// dto/response/RequestResponse.java
package com.app.approval.dto.response;

import com.app.approval.entity.enums.LeaveType;
import com.app.approval.entity.enums.RequestStatus;
import com.fasterxml.jackson.annotation.JsonFormat;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.UUID;

public class RequestResponse {
    private UUID id;
    private String title;
    private String description;
    private RequestStatus status;
    private String requestType;
    private String createdByName;
    private String createdByEmail;
    private LocalDateTime createdAt;
    private LocalDateTime approvedAt;
    private LocalDateTime updatedAt;
    private LocalDateTime deadline;
    private LocalDateTime fromDate;
    private LocalDateTime toDate;
    private LeaveType leaveType;

    private String department;

    /** Giờ bắt đầu/kết thúc tăng ca - chỉ dùng khi requestType=OVERTIME */
    @JsonFormat(pattern = "HH:mm")
    private LocalTime overtimeStart;
    @JsonFormat(pattern = "HH:mm")
    private LocalTime overtimeEnd;

    private BigDecimal minAmount;
    private BigDecimal maxAmount;

    /** Khi requestType=OTHER: id workflow đã áp (để edit form pre-select). */
    private UUID workflowTemplateId;

    public RequestResponse() {}

    public UUID getId() { return id; }
    public void setId(UUID value) { this.id = value; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public RequestStatus getStatus() { return status; }
    public void setStatus(RequestStatus status) { this.status = status; }

    public String getRequestType() { return requestType; }
    public void setRequestType(String requestType) { this.requestType = requestType; }

    public String getCreatedByName() { return createdByName; }
    public void setCreatedByName(String createdByName) { this.createdByName = createdByName; }

    public String getCreatedByEmail() { return createdByEmail; }
    public void setCreatedByEmail(String createdByEmail) { this.createdByEmail = createdByEmail; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getApprovedAt() { return approvedAt; }
    public void setApprovedAt(LocalDateTime approvedAt) { this.approvedAt = approvedAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    public LocalDateTime getDeadline() { return deadline; }
    public void setDeadline(LocalDateTime deadline) { this.deadline = deadline; }

    public LocalDateTime getFromDate() { return fromDate; }
    public void setFromDate(LocalDateTime fromDate) { this.fromDate = fromDate; }

    public LocalDateTime getToDate() { return toDate; }
    public void setToDate(LocalDateTime toDate) { this.toDate = toDate; }

    public LeaveType getLeaveType() { return leaveType; }
    public void setLeaveType(LeaveType leaveType) { this.leaveType = leaveType; }

    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }

    public LocalTime getOvertimeStart() { return overtimeStart; }
    public void setOvertimeStart(LocalTime overtimeStart) { this.overtimeStart = overtimeStart; }

    public LocalTime getOvertimeEnd() { return overtimeEnd; }
    public void setOvertimeEnd(LocalTime overtimeEnd) { this.overtimeEnd = overtimeEnd; }

    public BigDecimal getMinAmount() { return minAmount; }
    public void setMinAmount(BigDecimal minAmount) { this.minAmount = minAmount; }

    public BigDecimal getMaxAmount() { return maxAmount; }
    public void setMaxAmount(BigDecimal maxAmount) { this.maxAmount = maxAmount; }

    public UUID getWorkflowTemplateId() { return workflowTemplateId; }
    public void setWorkflowTemplateId(UUID workflowTemplateId) { this.workflowTemplateId = workflowTemplateId; }
}