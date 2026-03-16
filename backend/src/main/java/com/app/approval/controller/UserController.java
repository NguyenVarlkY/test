package com.app.approval.controller;

import com.app.approval.dto.request.ChangePasswordDTO;
import com.app.approval.dto.request.UpdateProfileDTO;
import com.app.approval.dto.response.ApiResponse;
import com.app.approval.dto.response.UserSuggestionResponse;
import com.app.approval.dto.response.UserResponse;
import com.app.approval.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * API cho user đăng nhập: xem/sửa profile, đổi mật khẩu, avatar, gợi ý người duyệt.
 * Tất cả endpoint cần xác thực (JWT).
 */
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    /** Lấy thông tin user hiện đăng nhập */
    @GetMapping("/me")
    public ApiResponse<UserResponse> getMe(
            @AuthenticationPrincipal UserDetails userDetails) {
        return ApiResponse.success(userService.getCurrent(userDetails.getUsername()));
    }

    @PutMapping("/me")
    public ApiResponse<UserResponse> updateMe(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestBody @Valid UpdateProfileDTO dto) {
        return ApiResponse.success(userService.updateCurrent(userDetails.getUsername(), dto));
    }

    /** Đổi mật khẩu (cần gửi mật khẩu hiện tại + mật khẩu mới) */
    @PutMapping("/me/password")
    public ApiResponse<Void> changePassword(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestBody @Valid ChangePasswordDTO dto) {
        userService.changePassword(userDetails.getUsername(), dto);
        return ApiResponse.success(null);
    }

    /** Gợi ý danh sách người duyệt (theo tìm kiếm và/hoặc phòng ban) */
    @GetMapping("/approvers")
    public ApiResponse<List<UserSuggestionResponse>> suggestApprovers(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(name = "q", required = false) String q,
            @RequestParam(name = "departmentId", required = false) java.util.UUID departmentId) {
        List<UserSuggestionResponse> suggestions =
            userService.searchApprovers(q, departmentId);
        return ApiResponse.success(suggestions);
    }

    /** Gợi ý người được ủy quyền: cùng phòng gồm REQUESTER + APPROVER + ADMIN. */
    @GetMapping("/delegation-suggestions")
    public ApiResponse<List<UserSuggestionResponse>> delegationSuggestions(
            @RequestParam(name = "departmentId", required = false) java.util.UUID departmentId,
            @RequestParam(name = "q", required = false) String q) {
        return ApiResponse.success(userService.searchDelegationDelegates(departmentId, q));
    }
}

