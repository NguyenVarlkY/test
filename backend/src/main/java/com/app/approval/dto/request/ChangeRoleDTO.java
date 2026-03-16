package com.app.approval.dto.request;

import com.app.approval.entity.enums.RoleType;
import jakarta.validation.constraints.NotNull;

/**
 * DTO để thay đổi role của user.
 * Admin gửi thẳng enum RoleType (ADMIN, APPROVER, REQUESTER),
 * không cần bảng roles riêng.
 */
public class ChangeRoleDTO {

    @NotNull(message = "Role is required")
    private RoleType role;

    public RoleType getRole() {
        return role;
    }

    public void setRole(RoleType role) {
        this.role = role;
    }
}
