package com.app.approval.dto.response;

public class AuthResponse {
    private String token;
    private String email;
    private String fullName;
    private String role;
    private String avatarUrl;
    private String department;
    private Boolean superAdmin;

    public AuthResponse() {}

    public AuthResponse(String token, String email, String fullName, String role, String avatarUrl, String department, Boolean superAdmin) {
        this.token = token;
        this.email = email;
        this.fullName = fullName;
        this.role = role;
        this.avatarUrl = avatarUrl;
        this.department = department;
        this.superAdmin = superAdmin != null ? superAdmin : Boolean.FALSE;
    }

    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }

    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }

    public Boolean getSuperAdmin() { return superAdmin; }
    public void setSuperAdmin(Boolean superAdmin) { this.superAdmin = superAdmin; }
}