package com.app.approval.entity.enums;

/**
 * Cách xác định người duyệt trong một bước workflow.
 *
 * USER           - người dụng cụ thể (approverValue = email)
 * ROLE           - bất kỳ người dùng có RoleType tương ứng (approverValue = APPROVER | ADMIN)
 * MANAGER        - trưởng phòng trực tiếp: APPROVER đầu tiên trong cùng phòng ban với requester
 * DEPARTMENT_HEAD- trưởng bộ phận: ADMIN, hoặc APPROVER nếu không có ADMIN trong phòng
 */
public enum ApproverType {
    USER,
    ROLE,
    MANAGER,
    DEPARTMENT_HEAD
}
