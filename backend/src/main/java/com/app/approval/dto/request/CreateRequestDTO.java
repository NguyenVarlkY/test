package com.app.approval.dto.request;

import com.app.approval.entity.enums.LeaveType;
import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.UUID;

public class CreateRequestDTO {

    @NotBlank
    @Size(max = 255, message = "Title must be at most 255 characters")
    @Pattern(
        regexp = "^[a-zA-Z0-9\\s\\-_àáâãèéêìíòóôõùúăđĩũơưạ-ỹ]+$",
        message = "Title must not contain special characters"
    )
    private String title;

    @Size(max = 5000, message = "Description must be at most 5000 characters")
    private String description;

    @NotBlank(message = "Request type is required")
    @Size(max = 100)
    private String requestType;

    private LocalDateTime deadline;

    /** Từ ngày (nghỉ phép) - bắt buộc khi requestType=LEAVE */
    private LocalDateTime fromDate;

    /** Đến ngày (nghỉ phép) - bắt buộc khi requestType=LEAVE */
    private LocalDateTime toDate;

    /** Trọn ngày hay nửa ngày - chỉ dùng khi requestType=LEAVE */
    private LeaveType leaveType;

    /** Giờ bắt đầu tăng ca - chỉ dùng khi requestType=OVERTIME */
    @JsonFormat(pattern = "HH:mm")
    private LocalTime overtimeStart;

    /** Giờ kết thúc tăng ca - chỉ dùng khi requestType=OVERTIME */
    @JsonFormat(pattern = "HH:mm")
    private LocalTime overtimeEnd;

    /** Phòng ban (tên hoặc code) gắn với request. */
    @Size(max = 255)
    private String department;

    /** Số tiền tối thiểu (nếu request type yêu cầu). */
    private BigDecimal minAmount;

    /** Số tiền tối đa (nếu request type yêu cầu). */
    private BigDecimal maxAmount;

    /** Khi requestType=OTHER: chọn workflow cụ thể (nhiều OTHER workflow cùng department). */
    private UUID workflowTemplateId;

    // ── Explicit getters/setters (VS Code IDE compatibility) ──

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getRequestType() { return requestType; }
    public void setRequestType(String requestType) { this.requestType = requestType; }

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

    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }

    public BigDecimal getMinAmount() { return minAmount; }
    public void setMinAmount(BigDecimal minAmount) { this.minAmount = minAmount; }

    public BigDecimal getMaxAmount() { return maxAmount; }
    public void setMaxAmount(BigDecimal maxAmount) { this.maxAmount = maxAmount; }

    public UUID getWorkflowTemplateId() { return workflowTemplateId; }
    public void setWorkflowTemplateId(UUID workflowTemplateId) { this.workflowTemplateId = workflowTemplateId; }
}
