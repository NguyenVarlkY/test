package com.app.approval.dto.request;

import com.app.approval.entity.enums.RoleType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public class CreateUserDTO {

    @NotBlank
    @Email
    @Size(max = 255)
    private String email;

    @NotBlank
    @Size(max = 255)
    private String fullName;

    @NotNull
    private RoleType role;

    private UUID departmentId;

    private UUID jobTitleId;

    /** Optional admin-provided initial password (if blank → generate random). */
    @Size(min = 6, max = 255)
    private String password;

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public RoleType getRole() { return role; }
    public void setRole(RoleType role) { this.role = role; }

    public UUID getDepartmentId() { return departmentId; }
    public void setDepartmentId(UUID departmentId) { this.departmentId = departmentId; }

    public UUID getJobTitleId() { return jobTitleId; }
    public void setJobTitleId(UUID jobTitleId) { this.jobTitleId = jobTitleId; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}
