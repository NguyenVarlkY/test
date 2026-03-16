package com.app.approval.dto.response;

import com.app.approval.entity.enums.RoleType;

import java.util.UUID;

public class UserSuggestionResponse  {
    private UUID id;
    private String fullName;
    private String email;
    private RoleType role;
    private Boolean superAdmin;

    public UserSuggestionResponse() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public RoleType getRole() { return role; }
    public void setRole(RoleType role) { this.role = role; }

    public Boolean getSuperAdmin() { return superAdmin; }
    public void setSuperAdmin(Boolean superAdmin) { this.superAdmin = superAdmin; }
}

