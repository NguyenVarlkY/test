package com.app.approval.controller;

import com.app.approval.dto.request.AdminResetPasswordDTO;
import com.app.approval.dto.request.ChangeRoleDTO;
import com.app.approval.dto.request.CreateUserDTO;
import com.app.approval.dto.request.UpdateUserAdminDTO;
import com.app.approval.dto.response.ApiResponse;
import com.app.approval.dto.response.AuditLogResponse;
import com.app.approval.dto.response.UserResponse;
import com.app.approval.dto.response.UserSuggestionResponse;
import com.app.approval.entity.enums.RoleType;
import com.app.approval.service.AuditLogService;
import com.app.approval.service.UserService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * AdminController - các API chỉ dành cho ADMIN.
 * PUT /api/admin/users/{id}/role với body { "role": "ADMIN|APPROVER|REQUESTER" }
 */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UserService userService;
    private final AuditLogService auditLogService;

    public AdminController(UserService userService, AuditLogService auditLogService) {
        this.userService = userService;
        this.auditLogService = auditLogService;
    }

    /** Audit log có thể lọc theo targetType (WORKFLOW, DOC, USER, DELEGATION). Dùng cho từng khu vực. */
    @GetMapping("/audit-logs")
    public ApiResponse<Page<AuditLogResponse>> getAuditLogs(
            Pageable pageable,
            @RequestParam(required = false) String targetType) {
        return ApiResponse.success(auditLogService.getAuditLogsPage(pageable, targetType));
    }

    /** Tìm kiếm user: q (email/fullName), role, active */
    @GetMapping("/users")
    public ApiResponse<Page<UserResponse>> getUsers(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) RoleType role,
            @RequestParam(required = false) Boolean active,
            Pageable pageable) {
        return ApiResponse.success(userService.searchUsers(q, role, active, pageable));
    }

    /** Xem chi tiết 1 user theo id (chỉ ADMIN) */
    @GetMapping("/users/{id}")
    public ApiResponse<UserResponse> getUserById(@PathVariable UUID id) {
        return ApiResponse.success(userService.getById(id));
    }

    /** Lấy danh sách approvers để suggest */
    @GetMapping("/users/approvers")
    public List<UserSuggestionResponse> getApprovers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) UUID departmentId) {
        return userService.searchApprovers(search, departmentId);
    }

    /**
     * Thay đổi role user.
     * Body: { "role": "ADMIN" | "APPROVER" | "REQUESTER" }
     */
    @PutMapping("/users/{id}/role")
    public ApiResponse<UserResponse> changeRole(
            @PathVariable UUID id,
            @RequestBody @Valid ChangeRoleDTO dto,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ApiResponse.success(
            userService.changeRole(id, dto.getRole(), userDetails.getUsername()));
    }

    /** Bật/tắt active user */
    @PutMapping("/users/{id}/toggle-active")
    public ApiResponse<UserResponse> toggleActive(@PathVariable UUID id) {
        return ApiResponse.success(userService.toggleActive(id));
    }

    /** Admin tạo user mới (random password) */
    @PostMapping("/users")
    public ApiResponse<UserResponse> createUser(@RequestBody @Valid CreateUserDTO dto) {
        return ApiResponse.success(userService.createUser(dto));
    }

    /** Admin cập nhật user (đủ thông tin) */
    @PutMapping("/users/{id}")
    public ApiResponse<UserResponse> updateUser(
            @PathVariable UUID id,
            @RequestBody @Valid UpdateUserAdminDTO dto,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ApiResponse.success(userService.updateUserAdmin(id, dto, userDetails != null ? userDetails.getUsername() : null));
    }

    /** Admin đặt lại mật khẩu cho user. */
    @PutMapping("/users/{id}/password")
    public ApiResponse<Void> resetUserPassword(
            @PathVariable UUID id,
            @RequestBody @Valid AdminResetPasswordDTO dto,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        userService.adminResetPassword(id, dto.getPassword(), userDetails != null ? userDetails.getUsername() : null);
        return ApiResponse.success(null);
    }

    /** Admin vô hiệu hóa user (soft delete) */
    @DeleteMapping("/users/{id}")
    public ApiResponse<Void> deleteUser(@PathVariable UUID id) {
        userService.deleteUser(id);
        return ApiResponse.success(null);
    }
}
