package com.app.approval.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public class WorkflowTemplateUpsertDTO {

    @NotBlank
    @Size(max = 255)
    private String name;

    @Size(max = 2000)
    private String description;

    @NotBlank
    @Size(max = 100)
    private String department;

    @NotBlank
    @Size(max = 100)
    private String requestType;

    /** Áp dụng khi amount >= minAmount (null = không giới hạn dưới). */
    @DecimalMin(value = "0", inclusive = true)
    private BigDecimal minAmount;

    /** Áp dụng khi amount < maxAmount (null = không giới hạn trên). */
    @DecimalMin(value = "0", inclusive = false)
    private BigDecimal maxAmount;

    @Valid
    private List<WorkflowTemplateStepDTO> steps;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }

    public String getRequestType() { return requestType; }
    public void setRequestType(String requestType) { this.requestType = requestType; }

    public BigDecimal getMinAmount() { return minAmount; }
    public void setMinAmount(BigDecimal minAmount) { this.minAmount = minAmount; }

    public BigDecimal getMaxAmount() { return maxAmount; }
    public void setMaxAmount(BigDecimal maxAmount) { this.maxAmount = maxAmount; }

    public List<WorkflowTemplateStepDTO> getSteps() { return steps; }
    public void setSteps(List<WorkflowTemplateStepDTO> steps) { this.steps = steps; }
}
