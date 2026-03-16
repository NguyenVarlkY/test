package com.app.approval.dto.request;

import jakarta.validation.constraints.NotBlank;

public class ReportBugDTO {
    @NotBlank(message = "Title is required")
    private String title;
    private String description;
    private String steps;
    private String browser;

    public ReportBugDTO() {}

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getSteps() { return steps; }
    public void setSteps(String steps) { this.steps = steps; }

    public String getBrowser() { return browser; }
    public void setBrowser(String browser) { this.browser = browser; }
}
