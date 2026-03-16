package com.app.approval.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.UUID;

public class UpdateProfileDTO {

    @NotBlank
    @Size(max = 255)
    private String fullName;

    @Size(max = 512)
    private String avatarUrl;

    @Size(max = 20)
    private String phone;

    private UUID departmentId;

    @Email
    @Size(max = 255)
    private String email; // optional: nếu null/blank thì không đổi

    private LocalDate dateOfBirth;

    @Size(max = 20)
    private String gender;

    @Size(max = 20)
    private String language;

    private UUID jobTitleId;

    @Size(max = 500)
    private String address;

    @Size(max = 10)
    private String country;

    // ── Explicit getters/setters (VS Code IDE compatibility) ──

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public UUID getDepartmentId() { return departmentId; }
    public void setDepartmentId(UUID departmentId) { this.departmentId = departmentId; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }

    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }

    public UUID getJobTitleId() { return jobTitleId; }
    public void setJobTitleId(UUID jobTitleId) { this.jobTitleId = jobTitleId; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }
}
